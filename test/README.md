# Basepaths test copy

A safe place to try the simplified design. Copied from the live app on Dec 17, 2026.

- Runs on sample players. The team database is off, and `assets/test-mode.js` also blocks any call to it.
- Everything saved here is kept apart from the real app on the same phone (keys start with `test:`).
- When a change is approved, bring the changed files to the live repo, but never `assets/test-mode.js`, the script tag that loads it, or the `DZ_NET=null` line.

## Simpler layout (Dec 17, 2026)

- `assets/simple.js` + `assets/simple.css`: one bottom bar on every page, new opening screens, shorter pages. A layer on top; the old design is still underneath (`localStorage 'bp-simple' = '0'`).
- `assets/rules.js`: the coach's throwing lock and parents' screen-time limit on the Bullpen, Arcade, Museum and Film Room.
- `app/index.html`: parents see homework by its due date, not the day it was sent (`hwStat`, `hwRow` text), and `window.ZHASH`.
- Test only, never copy to live: `assets/test-mode.js`, `assets/test-seed.js`, `DZ_NET=null`, the blanked database address.
- Not tried yet: real sign-in, team chat and live team data.

## New chat, notifications and joining (Dec 31, 2026)

- `parents-chat/` (`chat.js`, `chat.css`): a Messages list, then one chat. Replies, reactions, polls, photos, "Seen by".
- `assets/bell.js`, `assets/bell.css`: "Needs you" first, clear one or all, quiet hours for chat.
- `assets/join.js`: families type their player's name when they ask to join; one Approve lets them in and connects them. Load it before `push.js`.
- Phone alerts: `supabase/functions/push` writes the banner wording, `app/sw.js` keeps one alert per chat and the number on the app icon. Reading a chat, or opening the bell, clears them off the lock screen.
- Database: run `supabase/basepaths-chat-joining.sql` after `basepaths-announcements.sql`. Until then the app falls back to the older chat calls, and clearing works on one phone only.
- Chats people start (rooms named `g...`), PDFs/GIFs/videos, editing and search are in the same `chat.js` and the same SQL file. Files also need the `supabase/functions/chat-files` Edge Function, deployed like `push`. Limits: PDF 20 MB, GIF 10 MB, video 50 MB, 900 MB in all.
- Mute, pins, sign-up lists, @mentions, send later, voice messages, translate and a photos and files page are in the same files. A chat for each game (coaches and parents) shows up the day before and leaves the list two days after.
- Send later uses the database's own timer (pg_cron) and needs the updated `supabase/functions/push`. Without the timer, messages go out when someone next opens the chat.
- Translate runs on the phone where Chrome can do it. Elsewhere it is a link to Google Translate, which gets the words of that one message.
- Safety rule, kept by the database: a player is only in a started chat while one of their parents is in it. Coaches can't read chats they aren't in; a reported message still goes to them.
