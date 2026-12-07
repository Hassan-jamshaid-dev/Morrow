# Morrow UI & motion

Locked palette lives in `src/theme/colors.ts`. Spacing, radii, shadows, and timing tokens live in `src/theme/tokens.ts`.

## Reduced motion

`useReducedMotion()` (`src/theme/motion.ts`) listens to the system Reduce Motion setting.

When enabled:

- `PressableScale` skips press scale
- `ProgressBar` snaps without easing
- `AnimatedOwl` holds a static pose (no blink/bob loops)
- `RewardBurst` and `AmbientSky` drift are suppressed

Prefer transform + opacity only. Never animate layout width/height for motion that should stay 60fps-friendly.

## Owl states

Single component: `src/features/companion/components/AnimatedOwl.tsx`.

| State | Use |
| --- | --- |
| `idle` | Default presence |
| `welcoming` / `greeting` | Home return |
| `happy` / `excited` / `celebrating` | Rewards, equip, level-up moments |
| `curious` | Shop |
| `thinking` / `speaking` / `listening` | Companion chat |
| `sleepy` / `resting` | Calm / focus rest |

Drawn owl (cloak + gold star) is used for the default owl companion; fox/moth keep emoji until custom art exists. No Lottie/Rive assets yet.

## Preview on Android

```bash
npx expo start --android
# or development build:
npx expo run:android
```
