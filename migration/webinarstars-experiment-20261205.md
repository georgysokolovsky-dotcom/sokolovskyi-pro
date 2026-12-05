# Эксперимент WebinarStars / обычный плеер, 05.12.2026

## Scope and release gate
Keep existing /go/webinar and /go/free-review routes, Tilda watch pages, current advertising and budgets unchanged. The separate /go/webinar-stars/ route is an opt-in redirect only; it is not linked from the public funnel. It preserves the same allowlisted attribution parameters as /go/webinar. Do not merge or send visitors to the test route until the room, disclosure, schedule and application workflow have been verified. The historical room URL may need replacement with the copied room's URL. No phone, email, ssId or other personal identifier is forwarded by this route.

## Verified configuration
- WebinarStars webinar 31195 and Tilda page 434456003 use the same video xCBURZSRB3M. Old scenario duration 90:52.
- Old sales buttons appear at 55:45 and 87:42 and lead to https://gipnogeorge.com/creator/diagnostica/?webinar=31195. Replace in the test copy with the current application path https://gipnogeorge.com/web/neuromagic/devaluation_man_apply after verifying contact attribution and lead delivery.
- Control Tilda page https://gipnogeorge.com/web/neuromagic/devaluation_man_watch_v2 uses YouTube controls=1.
- The man-design page links to SmartSender deep link 350546, which subscribes visitors to the separate funnel named “нев Вебинар 3 шага как стать мужчиной, с которым считаются, ценят и боятся потерять (копия)”. Verify that specific funnel and its actual room link before switching; do not assume it is funnel 1435802.
- The SmartSender funnel 1435802 uses MEN_REC_20261120_* tags and timed messages. OPENED is not evidence that a visitor watched the offer; do not treat a timer or button click as a completed viewing.
- The old room has scripted comments and reaction inflation enabled. Use only authentic archived comments, with appropriate disclosure and privacy, disable artificial reaction counts and do not claim a prerecorded event is a live broadcast.
- The man-design page currently says one live broadcast/no replay and displays remaining seats. For scheduled replay, use accurate disclosure and actual capacity only.

## Implementation and verification
1. Copy the old room rather than editing the historical scenario. Verify the media source, date/time, access rules, absence of pause/seek controls on mobile, and behavior after closing/reopening. Proposed schedule: daily 18:00 Madrid / 19:00 Kyiv, only if configured and verified; display local time and next actual showing.
2. Disable artificial reaction inflation, label the archived chat, preserve only authentic relevant comments. No invented questions, viewers or purchases. Verify the two CTA links with the application form and end-to-end handoff to the assistant. The offer is a free preliminary conversation with the assistant, then an optional personal session with Georgiy.
3. Duplicate the existing landing/bot flow for the scheduled variant. Keep the control intact. Use a separate variant tag (MEN_WS_20261205_REGISTERED) and scheduled reminders (60 and 15 minutes before, at start, then next session if missed). Use confirmed attendance/offer visibility from WebinarStars for subsequent messaging, not an arbitrary time delay. Keep existing opt-in and attribution behavior.
4. Test entry, mobile playback, both CTA times, application delivery, deduplication and consent. Do not submit a real lead without a clearly marked authorized test.
5. Update the test route to the verified room URL, verify allowed attribution parameters round-trip without personal data, run npm run check:release and review the PR. Only after these checks assign a comparable traffic cohort to each arm; do not change the control or start a paid campaign in this PR.
6. Measure unique landing visitors, room entries, actual offer reach, qualified applications, paid personal sessions and cost per qualified application/payment separately by arm. Preserve source/campaign tags and a distinct test arm marker in reports; reconcile by cohort, not anonymous click count. Compare the same video and comparable traffic over at least one full weekly cycle; extend if sample is insufficient.
