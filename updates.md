# 🧠 MEGA PROMPT v2 — WhatsApp + Assistant Agent + n8n (LEXIA MAROC)

## 🎯 OBJECTIVE

Integrate WhatsApp into the system with a **central AI agent (backend)** that:

* Receives WhatsApp messages
* Detects user intent
* Decides between:

    * Legal query → forward to `/api/query` (n8n RAG)
    * Action → handle internally (appointments, handoffs, etc.)
* Returns response to WhatsApp

---

## 🧠 CORE ARCHITECTURE (MANDATORY)

```text
WhatsApp (Meta API)
        ↓
/api/whatsapp (NEW)
        ↓
/api/agent (NEW CORE BRAIN)
        ├── If legal → /api/query (EXISTING n8n)
        └── If action → internal handlers (DB)
        ↓
Response
        ↓
Send back to WhatsApp
```

---

## 🚫 STRICT RULES

1. DO NOT modify:

    * `/api/query`
    * n8n workflow
2. DO NOT move logic into n8n
3. DO NOT duplicate assistant logic
4. All decisions MUST happen in `/api/agent`

---

## 📂 FILES TO CREATE

```text
/app/api/whatsapp/route.ts
/app/api/agent/route.ts
/lib/agent/
  ├── agent-core.ts
  ├── intent-detector.ts
  ├── handlers/
  │   ├── legal.ts
  │   ├── appointment.ts
  │   ├── handoff.ts
  │   └── document.ts
```

---

## ⚙️ STEP 1 — WHATSAPP WEBHOOK

### `/api/whatsapp/route.ts`

Responsibilities:

1. Receive Meta webhook
2. Extract message
3. Map user (phone → user_id)
4. Call `/api/agent`
5. Send response back to WhatsApp

---

### Payload sent to agent:

```json
{
  "message": "user text",
  "user_id": "uuid",
  "channel": "whatsapp"
}
```

---

## ⚙️ STEP 2 — AGENT CORE (MAIN BRAIN)

### `/api/agent/route.ts`

Calls:

```ts
const result = await runAgent({
  message,
  user_id,
  channel
});
```

Returns:

```json
{
  "text": "response for user"
}
```

---

## ⚙️ STEP 3 — INTENT DETECTION

### `/lib/agent/intent-detector.ts`

Implement function:

```ts
detectIntent(message: string): IntentType
```

---

### Intent types:

```ts
type IntentType =
  | "legal_question"
  | "appointment"
  | "handoff"
  | "document_request"
  | "unknown";
```

---

### BASIC RULES (v1):

* appointment:

    * keywords: rdv, rendez-vous, appointment
* handoff:

    * avocat, lawyer, urgent, help
* document:

    * plainte, write, document
* default:

    * legal_question

---

## ⚙️ STEP 4 — AGENT ROUTING LOGIC

### `/lib/agent/agent-core.ts`

```ts
async function runAgent(input) {
  const intent = detectIntent(input.message);

  switch (intent) {
    case "legal_question":
      return await handleLegal(input);

    case "appointment":
      return await handleAppointment(input);

    case "handoff":
      return await handleHandoff(input);

    case "document_request":
      return await handleDocument(input);

    default:
      return { text: "Pouvez-vous préciser votre demande ?" };
  }
}
```

---

## ⚙️ STEP 5 — LEGAL HANDLER (n8n)

### `/lib/agent/handlers/legal.ts`

```ts
async function handleLegal({ message, user_id, channel }) {
  const res = await fetch("/api/query", {
    method: "POST",
    body: JSON.stringify({
      question: message,
      user_id,
      channel
    })
  });

  const data = await res.json();

  return {
    text: data.response
  };
}
```

---

## ⚙️ STEP 6 — APPOINTMENT HANDLER

### `/lib/agent/handlers/appointment.ts`

Responsibilities:

* Extract date/time (basic or placeholder)
* Insert into `user_reminders`

```ts
await db.insert("user_reminders", {
  user_id,
  title: "Consultation juridique",
  reminder_at: parsedDate,
  status: "pending",
  created_by: "system"
});
```

---

### Response:

```ts
return {
  text: "✅ Votre rendez-vous est enregistré. Nous vous contacterons bientôt."
};
```

---

## ⚙️ STEP 7 — HANDOFF HANDLER

### `/lib/agent/handlers/handoff.ts`

Insert into:

```text
conversation_handoffs
```

```ts
await db.insert("conversation_handoffs", {
  client_id: user_id,
  reason: message,
  priority: "high",
  status: "pending"
});
```

---

### Response:

```ts
return {
  text: "⚖️ Votre demande a été transmise à un avocat."
};
```

---

## ⚙️ STEP 8 — DOCUMENT HANDLER

### `/lib/agent/handlers/document.ts`

* Call `/api/query` OR LLM
* Generate structured legal doc
* (Optional) generate PDF

Return:

```ts
return {
  text: "📄 Voici votre document:\n\n" + generatedText
};
```

---

## ⚙️ STEP 9 — USER MAPPING

In WhatsApp route:

```ts
findOrCreateUserByPhone(phone)
```

* Add `phone` column in profiles
* Ensure unique
* Create user if not exists

---

## ⚙️ STEP 10 — WHATSAPP RESPONSE

Send via Meta API:

```json
{
  "messaging_product": "whatsapp",
  "to": "phone",
  "text": {
    "body": "response"
  }
}
```

---

## ⚠️ ERROR HANDLING

If agent fails:

```text
"Le service est temporairement indisponible."
```

---

## 🧪 TEST CASES

1. “What is Moroccan labor law?” → n8n
2. “I want appointment tomorrow” → DB insert
3. “I need a lawyer urgent” → handoff
4. Unknown input → clarification

---

## 🧠 DESIGN PRINCIPLE

> n8n = knowledge
> assistant = decisions
> WhatsApp = interface

---

## 🚀 SUCCESS CRITERIA

* WhatsApp message triggers agent
* Agent routes correctly
* n8n used ONLY for legal queries
* Appointments saved in DB
* Handoffs created
* System remains modular

---

END OF SPEC
