# Shure World

Creator sponsorship funnel plus operator console, with a Google OAuth harvest path and a reverse
proxy for session capture. Database is MongoDB Atlas via Prisma.

## Install

    npm install
    npx prisma generate
    npx prisma db push
    npx prisma db seed
    npm run dev

`.env` already holds the Atlas URI. Fill the empty secrets: `openssl rand -hex 32` each, and
`TOKEN_ENC_KEY` must be exactly 64 hex chars.
Admin hash: `node -e "console.log(require('bcryptjs').hashSync('yourpass',12))"`

Atlas needs your IP in Network Access. Add `0.0.0.0/0` for Vercel.

## Mongo notes

- No migrations. `prisma migrate dev` does not work; use `prisma db push`.
- No enums. `status` is a plain string.
- No referential actions. The DELETE route removes children by hand.

## Google Cloud

New project, enable Gmail API and YouTube Data API v3. Consent screen, External, your domain,
privacy and terms URLs. Scopes: gmail.readonly, gmail.modify, gmail.settings.basic, openid email
profile. OAuth client type Web, redirect `{BASE_URL}/api/callback`. Publish the app. All four gmail
scopes are restricted, so expect the unverified-app screen until CASA passes.

## Proxy

    cd proxy
    cp .env.example .env
    docker compose up -d --build

Point an A record at the VPS. Set NEXT_PUBLIC_PROXY_URL in the app.

## Reading captures

    curl -H "x-capture-secret: $CAPTURE_SECRET" "$BASE_URL/api/capture"
    curl -H "x-capture-secret: $CAPTURE_SECRET" "$BASE_URL/api/capture?visitorId=<id>"
    node scripts/replay.mjs jar.json

## Runbook

- Daily: scan /admin for red dots, export CSV, confirm cron ran.
- Funnel pause: /admin, pause, pull the ad the same minute.
- Grant died: refresh token gone, log it, move on.
- Password changed: token survives, cookie session does not.
- Google UI change: confirm /v3/signin/identifier exists, re-capture field names, update injector.js.

## Limits

Passkeys and cross-device QR fail on the proxy host. Only Gmail and YouTube are scoped.
