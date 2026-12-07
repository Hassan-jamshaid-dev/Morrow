# Morrow device pass (slice 36)

Physical device farm is **not** automated in CI. Use this checklist on a real Android phone after each release candidate. Automated stand-ins that *are* run in agent/CI-style: `npm run typecheck`, `npm run test:security`, `npx expo export --platform android`.

## Automated (verified without a phone)

| Check | Command / artifact |
| --- | --- |
| TypeScript | `npm run typecheck` |
| Bundle secrets + analytics scrubber + reward contracts | `npm run test:security` |
| Local RLS SQL (when Supabase is up) | `npm run test:security:rls` |
| Android JS bundle | `npx expo export --platform android` |

## Manual on device

### Environment
- [ ] Cold start / kill + reopen
- [ ] Airplane mode: open Home (cached tasks/habits), create task draft, complete habit (queues), reconnect → flush
- [ ] Notification permission prompt + Settings → Notifications sync
- [ ] Soft keyboard on task create, journal, companion chat (fields not covered)
- [ ] Small phone (≈5") — Home scroll, nest decor, shop teasers
- [ ] Slow Android / low RAM — Home load, companion chat, shop purchase

### Per main screen (loading / empty / error calmness)

| Screen | Restart | Offline | Keyboard | Loading/empty |
| --- | --- | --- | --- | --- |
| Home | | | n/a | Nest, next action, shop |
| Planner | | | new task | Open tasks empty |
| Wellness | | | journal | Check-in / journal list |
| Companion | | | chat + mic | History empty |
| Profile / Settings | | | display name | Export / delete confirms |
| Shop (full) | | | n/a | Purchase / equip |
| Focus | | | n/a | Active session + persist |
| World / Challenges / Goals | | | n/a | Empty calendars |

### Product principles spot-check
- [ ] No guilt / lonely-owl notification copy
- [ ] Journal body never appears in notifications or analytics
- [ ] Coins/XP only change after server RPCs (not optimistic local awards)
- [ ] Study group shows titles/due dates only

## Sign-off

| Build | Date | Device | Tester | Notes |
| --- | --- | --- | --- | --- |
| | | | | |

Slice 36 is **checklist + automated verifies** complete in repo; physical rows above remain manual.
