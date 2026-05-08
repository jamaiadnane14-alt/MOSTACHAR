# Telegram Agent Integration

This document describes the Telegram integration flow introduced in updates v2.

## Flow

```
Telegram webhook -> /api/telegram -> /api/agent -> handlers -> response
```

## Endpoints

- `POST /api/telegram`
  - Extracts the message and Telegram user id.
  - Maps Telegram id to a Supabase user.
  - Calls `/api/agent`.
  - Sends the response back to Telegram.

- `POST /api/agent`
  - Runs intent detection.
  - Routes the request to one of the handlers.

## Environment Variables

```
TELEGRAM_TOKEN=
BASE_URL=
```

## Local Test (requires dev server running)

```
node scripts/test-agent.mjs
```

