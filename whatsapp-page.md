## 🎯 OBJECTIVE Build WhatsApp-Style Client Messaging Page

Create a **modern real-time messaging interface** inspired by WhatsApp Web for the LEXIA MAROC admin/lawyer dashboard.

The page must:

* Match the existing LEXIA MAROC design system and color palette
* Allow lawyers/admins to chat directly with clients
* Support real-time messaging
* Integrate with the existing database structure
* Feel similar to WhatsApp Web UX while remaining legally/professionally branded

IMPORTANT:
This is NOT a WhatsApp clone.
It is an internal professional communication dashboard inspired by WhatsApp Web layout and usability.

---

# 🧠 DESIGN REQUIREMENTS

## 🎨 Visual Style

Use the EXISTING app:

* colors
* spacing
* typography
* glassmorphism / card styles
* shadows
* border radius
* dark/light mode support

DO NOT introduce unrelated colors.

The UI must feel:

* professional
* modern
* minimal
* legal-tech oriented

---

# 🧩 PAGE STRUCTURE

Create a full-page layout with:

```text id="n95zvg"
┌────────────────────────────────────────────┐
│ Sidebar (clients/conversations list)      │
├────────────────────────────────────────────┤
│ Main Chat Area                            │
│ ┌──────────────────────────────────────┐   │
│ │ Header (client info)                │   │
│ ├──────────────────────────────────────┤   │
│ │                                      │   │
│ │ Chat Messages                        │   │
│ │                                      │   │
│ ├──────────────────────────────────────┤   │
│ │ Message Input + Actions              │   │
│ └──────────────────────────────────────┘   │
└────────────────────────────────────────────┘
```

---

# 📂 FILES TO CREATE

```text id="u4jxmx"
app/dashboard/messages/page.tsx

components/messages/
├── conversations-sidebar.tsx
├── chat-window.tsx
├── message-bubble.tsx
├── message-input.tsx
├── chat-header.tsx
├── empty-state.tsx
├── typing-indicator.tsx
└── conversation-card.tsx
```

---

# ⚙️ TECH STACK

Use:

* Next.js App Router
* TypeScript
* TailwindCSS
* shadcn/ui
* Lucide icons
* Framer Motion (subtle animations)

---

# 🧠 RESPONSIVE BEHAVIOR

## Desktop:

* Sidebar fixed left
* Chat area right

## Mobile:

* Sidebar collapses
* Full-screen chat mode

---

# 🎨 UI/UX REQUIREMENTS

## Sidebar

Must include:

* Search bar
* Conversation list
* Unread badge
* Last message preview
* Timestamp
* Active conversation highlight

---

## Conversation Card

Each card shows:

* Client avatar
* Client name
* Last message
* Relative time
* Unread count

Hover effects:

* subtle background glow
* smooth transitions

---

# 💬 CHAT AREA

## Header

Show:

* Client avatar
* Client name
* Status:

  * online
  * typing
  * last seen

Actions:

* search
* call button (placeholder)
* more menu

---

## Messages Area

Messages must support:

* sent messages
* received messages
* timestamps
* message grouping
* scroll behavior
* auto-scroll to latest

---

# 💬 MESSAGE BUBBLE STYLING

## Incoming messages

* aligned left
* softer neutral background

## Outgoing messages

* aligned right
* use primary app color palette

Must include:

* rounded bubbles
* subtle shadows
* readable typography

---

# ✨ ANIMATIONS

Use Framer Motion for:

* message appearance
* sidebar hover
* typing indicator
* transitions

Animations must remain subtle and professional.

---

# ⚙️ MESSAGE INPUT AREA

Include:

* textarea auto-expand
* send button
* emoji button (placeholder)
* attachment button (placeholder)

Keyboard shortcuts:

* Enter → send
* Shift+Enter → newline

---

# 🧠 EMPTY STATE

When no conversation selected:

* centered illustration/icon
* welcome message
* app branding

Professional legal-tech feel.

---

# ⚙️ DATABASE INTEGRATION

Use EXISTING database tables if available:

```text id="f3eqsd"
conversation_threads
conversation_messages
profiles
```

---

## EXPECTED DATA STRUCTURE

Conversation:

```ts id="xys4iv"
{
  id: string;
  client_id: string;
  last_message: string;
  updated_at: string;
}
```

Message:

```ts id="d7f2gx"
{
  id: string;
  thread_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}
```

---

# ⚙️ REAL-TIME REQUIREMENTS

Use Supabase realtime subscriptions OR websocket layer.

Features:

* live incoming messages
* typing updates
* instant UI updates

---

# ⚙️ PERFORMANCE REQUIREMENTS

* Virtualized message list if needed
* Lazy load conversations
* Avoid unnecessary rerenders
* Smooth scrolling

---

# 🔐 SECURITY

* Only authenticated lawyers/admins can access
* Validate thread permissions
* Sanitize rendered content

---

# 🎨 THEMING

Must automatically support:

* dark mode
* light mode

Using existing app theme provider.

---

# 📱 MOBILE UX

On mobile:

* conversation list overlays
* swipe-back behavior optional
* sticky input bar

---

# ⚙️ OPTIONAL FEATURES (IF EASY)

Add support placeholders for:

* voice notes
* PDF sharing
* AI assistant quick actions
* canned legal responses

---

# 🧠 DESIGN INSPIRATION

Inspired by:

* WhatsApp Web
* Linear
* modern SaaS dashboards

BUT:

* maintain unique LEXIA MAROC branding
* legal-tech professionalism

---

# 🚀 SUCCESS CRITERIA

The final result must:

* feel premium
* feel fast
* look production-ready
* integrate naturally into current dashboard
* provide excellent lawyer-client chat UX

---

# ⚠️ IMPORTANT

DO NOT:

* copy WhatsApp branding/assets
* use WhatsApp logos
* make exact clone

Instead:

* create a similar communication experience
* adapted to legal SaaS workflows

---

END OF SPECIFICATION
