# WhatsApp Agent Integration

This document describes the WhatsApp integration flow introduced in updates v2.

## Flow

```
WhatsApp webhook -> /api/whatsapp -> /api/agent -> handlers -> response
```

## Endpoints

- `POST /api/whatsapp`
  - Extracts the message and user phone.
  - Maps phone to a Supabase user.
  - Calls `/api/agent`.
  - Sends the response back to WhatsApp.

- `POST /api/agent`
  - Runs intent detection.
  - Routes the request to one of the handlers.

## Environment Variables

```
WHATSAPP_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
BASE_URL=
```

## Local Test (requires dev server running)

```
node scripts/test-agent.mjs
```

