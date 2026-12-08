# Security & privacy

This document describes **behavior that exists in the repository**. It is not a compliance certification, penetration-test report, or guarantee.

## Threat posture (honest)

| Area | Implemented | Not claimed |
| --- | --- | --- |
| Password storage | bcrypt via passlib (`backend/app/core/security.py`) | Hardware security module |
| Session tokens | JWT access + refresh (HS256 by default) | Short-lived refresh rotation / reuse detection |
| Transport | Expect HTTPS on deployed APIs | Certificate pinning in the app |
| Secrets in mobile | Only `EXPO_PUBLIC_API_URL` is public | — |
| AI keys | Server-only `OPENAI_API_KEY` | Client-side model calls |
| Analytics | Local scrubber; no production provider wired | End-to-end privacy audit |

## Authentication

- Register / login hash passwords with bcrypt; plaintext passwords are not stored.
- Access tokens carry `sub` (user id), `email`, `type=access`; refresh tokens use `type=refresh`.
- Defaults (`backend/app/core/config.py`): access **60 minutes**, refresh **30 days**, algorithm **HS256**.
- `JWT_SECRET` must be replaced in production (`change-me-dev-only` / example placeholders are unsafe).
- Account deletion: `DELETE /api/auth/account` issues a bulk SQL delete on `users` and relies on `ON DELETE CASCADE`.

Password-reset and email-verify **screens** exist in Expo; corresponding FastAPI routes are **not mounted**, so those flows are not production-ready.

## Mobile session storage

`src/lib/api/client.ts`:

- Native: Expo SecureStore
- Web: `localStorage`
- On HTTP 401, the client tries `POST /api/auth/refresh`; failure clears the session

## Secrets hygiene

| Secret | Where it belongs |
| --- | --- |
| `DATABASE_URL` | `backend/.env` / host env |
| `JWT_SECRET` | `backend/.env` / host env |
| `OPENAI_API_KEY` | `backend/.env` / host env |
| `EXPO_PUBLIC_API_URL` | root `.env` / CI vars (public by design) |

`.env` files are gitignored. Templates: [`.env.example`](../.env.example), [`backend/.env.example`](../backend/.env.example).

Automated check:

```bash
npm run test:security
```

Runs `tests/bundle-secrets.test.mjs`, `tests/analytics-privacy.test.mjs`, and `tests/reward-contracts.test.mjs`.

## Economy integrity

- Awards go through `award_activity_reward` with required idempotency keys and a unique constraint on `transactions.idempotency_key`.
- Habit/goal completions also enforce per-day / per-period uniqueness.
- Shop purchases debit server balances under row locks; inventory is server-owned.
- The Expo client must not mint XP/coins locally (reward contract tests reinforce this).

### `/api/rewards/award` trust note

`POST /api/rewards/award` is authenticated but accepts **caller-supplied** `xp` and `coins` values. Domain routers (habits, goals, focus, tasks, shop) apply fixed formulas. Treat the generic award endpoint as a privileged surface: do not expose it to untrusted clients without additional authorization if you harden the API further.

## AI safety (implemented)

In `backend/app/routers/ai.py`:

- Per-user in-memory rate limit: **20 requests / 60 seconds**
- Prompt length capped (`MAX_PROMPT_LENGTH = 2000`)
- Companion chat: keyword checks for distress / harmful asks return fixed safe replies (no model call)
- System prompts instruct: no medical advice, no claiming rewards, drafts require approval
- AI routes return `xp_awarded: 0` / `coins_awarded: 0` on chat

This is basic content routing, not a clinical crisis system.

## Privacy-conscious analytics

`src/lib/analytics.ts` drops payload keys matching journal/mood/message-like patterns and truncates long strings. In development it logs scrubbed events; no third-party analytics SDK is configured in `package.json`.

## Wellness data stance

Product rule: mood and journal content are **not** reward surfaces. Persistence APIs for wellness are not mounted on FastAPI yet; drafts may live in AsyncStorage. Do not add XP payouts for mood check-ins.

## CORS

`CORS_ORIGINS` may be `*` (default) or a comma-separated allow list. Production deployments should tighten origins when the client origin set is known.

## Reporting

If you discover a vulnerability in this repository, open a private report with the maintainer via GitHub security advisories (if enabled) or a direct maintainer contact — do not file exploit-only public issues with live credentials.

Related: [API.md](API.md) · [DEPLOYMENT.md](DEPLOYMENT.md) · [DEVELOPMENT.md](DEVELOPMENT.md)
