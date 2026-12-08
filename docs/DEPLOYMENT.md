# Deployment

How Morrow ships today: containerized FastAPI API + GitHub Actions debug APK. This is not a full Play Store release pipeline.

## API — Docker image

[`backend/Dockerfile`](../backend/Dockerfile):

- Base: `python:3.12-slim`
- Installs `requirements.txt`
- `CMD`: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}`

Build locally:

```bash
docker build -t morrow-api ./backend
docker run --rm -p 8000:8000 \
  -e DATABASE_URL=postgresql+asyncpg://... \
  -e JWT_SECRET=replace-me \
  -e OPENAI_API_KEY= \
  morrow-api
```

## API — Render Blueprint

[`render.yaml`](../render.yaml) defines service `morrow-api`:

| Field | Value |
| --- | --- |
| Type | `web` |
| Runtime | `docker` |
| Context / Dockerfile | `backend` / `backend/Dockerfile` |
| Health check | `/health` |
| Env | `DATABASE_URL` (manual), `JWT_SECRET` (generateValue), `OPENAI_API_KEY` (manual), `CORS_ORIGINS=*` |

Steps:

1. Connect the GitHub repo to Render and apply the Blueprint.  
2. Provide a Postgres URL (Neon or other). Neon `postgresql://` strings are rewritten to `postgresql+asyncpg://` in settings.  
3. Set `OPENAI_API_KEY` if companion AI should be live.  
4. After the service is healthy, point mobile CI `EXPO_PUBLIC_API_URL` at the HTTPS origin.

Render plan/billing details are account-specific; this repo only declares the Blueprint shape above.

## Mobile — GitHub Actions APK

Workflow: [`.github/workflows/android-apk.yml`](../.github/workflows/android-apk.yml)

| Detail | Value |
| --- | --- |
| Triggers | `workflow_dispatch`; push to `main` / `development` |
| Node | 20 |
| Java | Temurin 17 |
| Install | `npm ci --legacy-peer-deps` when lockfile present |
| Native | `npx expo prebuild --platform android` |
| Build | `./gradlew assembleRelease` (embeds JS bundle; no Metro required) |
| Artifact | **`morrow-android-apk`** → `morrow-android.apk` |
| Retention | 14 days |

### `EXPO_PUBLIC_API_URL` in CI

Injected from repository **variable** `EXPO_PUBLIC_API_URL`, with secret fallback of the same name. If neither is set, CI embeds `https://api.example.invalid` so a misconfigured build fails loudly instead of shipping localhost.

```bash
gh workflow run android-apk.yml --ref development
gh run watch
```

Download: GitHub → Actions → **Android APK** → artifact **morrow-android-apk**.

### Signing honesty

CI runs **`assembleRelease`** so the JS bundle is packaged into the APK (standalone install — no Metro). Expo’s generated Gradle project signs that release with the **debug keystore** by default. That is fine for public sideload / QA, **not** for Play Store. Documented honestly as a **sideload release**, not Play-signed. Production upload-key signing is **not** automated in this repository yet.

Older tag **`v0.1.0-debug`** was `assembleDebug` (Metro-only) and is superseded by the sideload release tags.

`android/` is generated (Continuous Native Generation) and gitignored; CI prebuilds it every run.

## Optional EAS profiles

[`eas.json`](../eas.json) defines `development`, `preview`, and `production` profiles (APK / AAB). The **documented** CI path uses Gradle on GitHub Actions, not Expo cloud builds. Use EAS only if you intentionally adopt that pipeline.

## Local Gradle (optional)

```bash
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleRelease    # Windows — standalone APK
# ./gradlew assembleRelease      # macOS/Linux
```

Built APKs and `/dist-apk/` are gitignored.

## Post-deploy checklist

1. `GET https://<api>/health` → `{"status":"ok"}`  
2. Open `https://<api>/docs` and exercise auth register/login  
3. Set GitHub `EXPO_PUBLIC_API_URL` and rebuild the APK  
4. Confirm the app can register and complete a habit against the deployed API  

Related: [DEVELOPMENT.md](DEVELOPMENT.md) · [SECURITY.md](SECURITY.md) · root [README.md](../README.md)
