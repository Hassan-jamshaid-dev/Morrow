# UI & motion

Motion should feel soft and purposeful: celebrate effort, then settle. Prefer transform + opacity. Never animate layout width/height for 60fps-sensitive feedback.

## Tokens

| Area | Source |
| --- | --- |
| Palette | `src/theme/colors.ts` |
| Spacing, radii, shadows, timing | `src/theme/tokens.ts` |
| Typography | `src/theme/typography.ts` (Fraunces + Nunito via Expo Google Fonts) |
| System + in-app reduce motion | `src/theme/motion.ts`, `src/theme/motionPreference.ts` |

## Reduced motion

`useReducedMotion()` listens to the system Reduce Motion setting **or** the in-app preference toggle.

When enabled (verified call sites in shared UI):

- `PressableScale` skips press scale
- `ProgressBar` snaps without easing
- `AnimatedOwl` holds a static pose (no blink/bob loops)
- `RewardBurst` and `AmbientSky` drift are suppressed

## Owl states

Single component: `src/features/companion/components/AnimatedOwl.tsx` (Reanimated).

| State | Use |
| --- | --- |
| `idle` | Default presence |
| `welcoming` / `greeting` | Home return |
| `happy` / `excited` / `celebrating` | Rewards, equip, level-up moments |
| `curious` | Shop |
| `thinking` / `speaking` / `listening` | Companion chat |
| `sleepy` / `resting` | Calm / focus rest |

Drawn owl (cloak + gold star) is used for the default owl companion; fox/moth keep emoji until custom art exists. No Lottie/Rive assets are in the repo yet.

Progression maps celebration tiers → owl moods in `parseReward.ts` (`pickOwl`).

## Reward feedback

| Piece | Role |
| --- | --- |
| `celebrationBus` | Publishes progression events |
| `ProgressionHost` | Hosts burst + headlines |
| `RewardBurst` | Particle/scale celebration |
| `HomeProgressStrip` | Animated XP / level strip on Home |

Pipeline detail: [GAME_LOOP.md](GAME_LOOP.md).

## Preview on Android

```bash
npx expo start --android
# or development build:
npx expo run:android
```

Related: [GAME_LOOP.md](GAME_LOOP.md) · [ARCHITECTURE.md](ARCHITECTURE.md)
