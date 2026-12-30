import { createHash } from 'node:crypto';
import { readFile, appendFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const origin = 'https://sokolovskyi.pro';
const key = 'e407392682cb14f2419c61ceb3683701'; // Public IndexNow domain verification token
const keyLocation = origin + '/' + key + '.txt';

function check(url) {
  const { pathname } = new URL(url);
  if (origin + pathname !== url || !/^\/(?:[a-z0-9-]+\/)*$/.test(pathname) ||
      /^\/(?:go|razbor|404|cases|__drafts)(?:\/|$)/.test(pathname)) {
    throw Error('Unexpected public URL: ' + url);
  }
  return url;
}

export function urls(xml) {
  const list = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => check(m[1]));
  if (!xml.includes('</urlset>') || !list.includes(origin + '/') ||
      list.length !== new Set(list).size || list.length !== (xml.match(/<url>/g) ?? []).length) {
    throw Error('Incomplete or duplicate sitemap');
  }
  return list;
}

export function fingerprint(html, url) {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  if (!main || !html.includes('<link rel="canonical" href="' + url + '"') ||
      !html.includes('name="robots" content="index, follow"') || /<meta [^>]*noindex/i.test(html)) {
    throw Error('Unexpected page at ' + url);
  }
  // Ignore cache-busted bundles, formatting, navigation, and tracking parameters.
  const text = main.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const links = [...main.matchAll(/<a\b[^>]*href="([^"?#]*)/gi)].map(m => m[1]);
  const meta = html.match(/<title>[^<]+<\/title>|<meta name="description"[^>]+>/gi);
  return createHash('sha256').update(JSON.stringify([meta,text,links])).digest('hex');
}

async function live(url, get) {
  const res = await get(url, {redirect:'manual', signal:AbortSignal.timeout(12000),
    headers:{'Cache-Control':'no-cache'}});
  if (res.status !== 200 || /noindex/i.test(res.headers.get('x-robots-tag') || '')) {
    throw Error(url + ' returned HTTP ' + res.status + ' or noindex');
  }
  return res.text();
}

export async function plan(get = fetch, read = readFile) {
  const previous = urls(await live(origin + '/sitemap.xml', get));
  const next = urls(await read('dist/sitemap.xml', 'utf8'));
  const changes = previous.filter(u => !next.includes(u)).map(url => ({url, hash:null}));
  for (let i=0; i<next.length; i+=4) {
    const batch = await Promise.all(next.slice(i,i+4).map(async url => {
      const file = 'dist' + new URL(url).pathname + 'index.html';
      const hash = fingerprint(await read(file, 'utf8'), url);
      if (previous.includes(url) && fingerprint(await live(url, get), url) === hash) return null;
      return {url,hash};
    }));
    changes.push(...batch.filter(Boolean));
  }
  return changes;
}

export async function send(changes, get = fetch, wait = sleep) {
  if (!Array.isArray(changes) || changes.length > 10000) throw Error('Invalid batch');
  const urlList = changes.map(({url}) => check(url));
  if (urlList.length !== new Set(urlList).size) throw Error('Duplicate URL');
  for (let attempt=0; ; attempt++) {
    try {
      if ((await live(keyLocation, get)).trim() !== key) throw Error('Wrong IndexNow key');
      const current = urls(await live(origin + '/sitemap.xml', get));
      for (const {url, hash} of changes) {
        if (hash === null) {
          const res = await get(url, {redirect:'manual', signal:AbortSignal.timeout(12000)});
          if (current.includes(url) || ![404,410,301,308].includes(res.status)) throw Error('Unconfirmed removal: ' + url);
        } else if (!current.includes(url) || fingerprint(await live(url, get),url) !== hash) {
          throw Error('Waiting for live version of ' + url);
        }
      }
      break;
    } catch (e) {
      if (attempt === 5) throw e;
      console.log(e.message);
      await wait(15000);
    }
  }
  if (!changes.length) return console.log('Verified domain key. No changes to submit.');
  const res = await get('https://api.indexnow.org/indexnow', {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(30000),
    headers:{'Content-Type':'application/json; charset=utf-8'},
    body:JSON.stringify({host:new URL(origin).hostname, key, keyLocation, urlList})
  });
  if (![200,202].includes(res.status)) throw Error('IndexNow HTTP ' + res.status);
  console.log('IndexNow HTTP ' + res.status + (res.status === 202 ? ' (key verification pending)' : ' (received)'), urlList);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'plan') {
    const changes = await plan();
    console.log('Content changes:', changes.map(item => item.url));
    if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'changes=' + JSON.stringify(changes) + '\n');
  } else if (process.argv[2] === 'send' && process.env.GITHUB_REF === 'refs/heads/main') {
    await send(JSON.parse(process.env.INDEXNOW_CHANGES));
  } else throw Error('Use plan, or send on main with a verified release plan');
}
