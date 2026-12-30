import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, send, urls, fingerprint } from '../indexnow.mjs';

const root = 'https://sokolovskyi.pro/';
const article = root + 'articles/new/';
const old = root + 'articles/old/';
const html = (url, text) => '<link rel="canonical" href="' + url + '"><meta name="robots" content="index, follow"><main>' + text + '</main>';
const map = list => '<urlset>' + list.map(url => '<url><loc>' + url + '</loc></url>').join('') + '</urlset>';
const page = url => html(url,'test');

test('only clean site URLs and self-canonical indexable pages', () => {
  for (const bad of [root, root+'go/webinar/',root+'razbor/',root+'?utm_source=x','https://example.org/',root+'a/../b/']) {
    assert.throws(() => urls(map([root,bad])));
  }
  assert.throws(() => fingerprint(page(root),article));
  assert.throws(() => fingerprint(page(root).replace('index,','noindex,'),root));
});

test('plan detects edits, additions and removals, skips unchanged URLs', async () => {
  const local = async path => path.endsWith('.xml') ? map([root,article]) : page(path.includes('articles/') ? article : root);
  const remote = async url => new Response(url.endsWith('.xml') ? map([root,old]) : page(root));
  const result = await plan(remote,local);
  assert.deepEqual(result.map(c => c.url), [old,article]);
  assert.equal(result[0].hash,null);
  assert.equal((await plan(async url => new Response(url.endsWith('.xml') ? map([root,article]) : html(url,'changed')),local)).length,2);
});

test('verify live key and content before any submission, handle pending, rate limit and empty deployment', async () => {
  const sent = [];
  let status = 202;
  const remote = async (url,opts) => {
    if (opts.method === 'POST') {
      assert.equal(url,'https://api.indexnow.org/indexnow');
      sent.push(JSON.parse(opts.body).urlList);
      return new Response('',{status});
    }
    if (url.endsWith('.txt')) return new Response(url.slice(root.length,-4));
    if (url.endsWith('.xml')) return new Response(map([root,article]));
    if (url === old) return new Response('',{status:404});
    return new Response(page(url));
  };
  const batch = [{url:old,hash:null},{url:article,hash:fingerprint(page(article),article)}];
  await send([],remote);
  await assert.rejects(send([{url:article,hash:'stale'}],remote,async()=>{}));
  await assert.rejects(send(batch,async()=>new Response('wrong key'),async()=>{}));
  assert.equal(sent.length,0);
  await send(batch,remote);
  assert.deepEqual(sent,[[old,article]]);
  status = 429;
  await assert.rejects(send(batch,remote),/429/);
  assert.equal(sent.length,2);
});
