# AL MOUSTACHAAR — UI REDESIGN PROMPT FOR CLAUDE CODE
## Next.js + Tailwind CSS Implementation

---

## PROJECT CONTEXT

I'm building "Al Moustachaar" (المستشار — "The Counselor"), an AI-powered legal consultation chat application for Moroccan law. I need you to redesign my app's chat interface to match the design spec below exactly. The app uses **Next.js (App Router)** and **Tailwind CSS**.

---

## 1. DESIGN SYSTEM — COLORS, FONTS, TOKENS

### Color Palette (add these to `tailwind.config.js` under `extend.colors`)

```
navy:       { DEFAULT: '#1a2744', deep: '#0f1a30', mid: '#253a5e' }
gold:       { DEFAULT: '#c9a84c', light: '#e4cf8e', pale: '#f5ecce', dark: '#a88632' }
marble:     { white: '#f4f0ea', grey: '#e8e2d8', vein: '#d4ccc0' }
text:       { dark: '#1a1a1a', mid: '#5a5a5a' }
```

### Glass / Semi-transparent tokens (use arbitrary Tailwind values)
- Glass white: `rgba(255,255,255,0.72)` — used for chat bubbles and input background
- Glass border: `rgba(201,168,76,0.25)` — gold tint borders
- Shadow gold: `rgba(201,168,76,0.15)` — box-shadow accent

### Fonts (load via `next/font/google` or `<link>` in layout)
- **Display / Headings**: `Playfair Display` (serif) — weights 400–700
- **Accent / Subtitles**: `Cormorant Garamond` (serif) — weights 400–600
- **Body / UI**: `DM Sans` (sans-serif) — weights 300–600

---

## 2. FULL-PAGE LAYOUT

The app is a single full-viewport layout (`h-screen w-screen overflow-hidden`) using CSS Grid:

```
grid-template-columns: 72px 1fr
grid-template-rows: 64px 1fr
```

### Layout Zones:
1. **Top Bar** — spans full width (col 1 / -1), row 1, height 64px
2. **Sidebar** — left column, row 2, width 72px
3. **Main Area** — right column, row 2, flex column containing: chat scroll area + input area + category bar

On mobile (< 900px): sidebar is hidden, layout becomes single column.

---

## 3. MARBLE BACKGROUND (full-page, behind everything)

Create a `<MarbleBackground />` component rendered as a **fixed fullscreen layer at z-0**. It has three visual layers:

### Layer 1 — Base gradient
```css
background: linear-gradient(135deg, #f7f3ed 0%, #ece6dc 30%, #f4f0ea 50%, #e8e2d8 70%, #f2ede5 100%);
```

### Layer 2 — Soft radial blobs (::before pseudo or an absolute div)
```css
radial-gradient(ellipse 800px 400px at 20% 30%, rgba(212,204,192,0.5), transparent 70%),
radial-gradient(ellipse 600px 500px at 70% 60%, rgba(212,204,192,0.4), transparent 70%),
radial-gradient(ellipse 400px 300px at 50% 80%, rgba(201,168,76,0.06), transparent 60%)
```
This layer has a slow 30s CSS animation that drifts translate(30px, 20px) and rotates 1deg back and forth (alternate infinite).

### Layer 3 — Noise texture overlay (::after pseudo or div)
Use an inline SVG data URI with `feTurbulence` fractal noise at `baseFrequency="0.65"`, `numOctaves="3"`, applied at very low opacity (~0.015 effective).

### Layer 4 — Marble veins SVG overlay
An SVG with `viewBox="0 0 1440 900"` and `preserveAspectRatio="none"`, containing ~8 curved `<path>` lines simulating marble veins. Stroke color `#c4baa8` and `#d4c8af`, stroke-widths 0.5–1.2, overall opacity 0.12. This sits fixed at z-0 with `pointer-events: none`.

Vein paths (copy exactly):
```svg
<path d="M0 200 Q 200 180, 400 220 T 800 200 T 1200 240 T 1440 200" stroke="#c4baa8" stroke-width="1.2"/>
<path d="M0 400 Q 300 370, 600 410 T 1000 380 T 1440 420" stroke="#c4baa8" stroke-width="0.8"/>
<path d="M0 600 Q 250 580, 500 620 T 900 590 T 1440 630" stroke="#c4baa8" stroke-width="1"/>
<path d="M200 0 Q 220 200, 180 400 T 250 700 T 200 900" stroke="#c4baa8" stroke-width="0.6"/>
<path d="M700 0 Q 680 300, 730 500 T 690 900" stroke="#c4baa8" stroke-width="0.9"/>
<path d="M1100 0 Q 1120 250, 1080 500 T 1130 900" stroke="#c4baa8" stroke-width="0.7"/>
<path d="M0 100 Q 360 130, 720 90 T 1440 120" stroke="#d4c8af" stroke-width="0.5"/>
<path d="M0 700 Q 400 680, 800 720 T 1440 690" stroke="#d4c8af" stroke-width="0.6"/>
```
All paths have `fill="none"`.

---

## 4. TOP BAR COMPONENT — `<TopBar />`

- **Background**: `linear-gradient(135deg, #0f1a30 0%, #1a2744 60%, #253a5e 100%)`
- **Bottom border**: 1px solid `rgba(201,168,76,0.3)`
- **Gold accent line**: a 1px pseudo-element at the very bottom with `linear-gradient(90deg, transparent, #c9a84c, transparent)`
- **Height**: 64px, flexbox with `justify-between`, padding `0 28px`

### Left — Logo Group
- **Scales of Justice SVG icon** (38×38px): A gold (#c9a84c) icon with a circle top, vertical pillar, horizontal beam, two hanging pans (triangle/quadratic paths), and a base rectangle at 0.6 opacity.
- **Text block** next to icon:
  - Line 1: "AL MOUSTACHAAR" — Playfair Display, 18px, font-weight 700, color gold (#c9a84c), letter-spacing 2px
  - Line 2: "المستشار القانوني" — Cormorant Garamond, 11px, color gold-light (#e4cf8e), letter-spacing 4px, uppercase, opacity 0.8

### Center — Navigation buttons (hidden on mobile)
Row of 4 buttons: "Nouveau chat" (+), "Historique" (clock), "Bibliothèque" (book), "Favoris" (star)
- Each has an icon (18×18, stroke-only, lucide-style) + text label
- Style: transparent bg, `rgba(255,255,255,0.6)` text, 13px DM Sans, 8px 16px padding, rounded-lg
- Hover: `rgba(255,255,255,0.08)` bg, text goes to 0.9 opacity

### Right — User pill
- Pill shape (border-radius 40px), border `rgba(201,168,76,0.25)`, bg `rgba(255,255,255,0.06)`
- Contains: text "Admin" (13px, gold-light, font-weight 500) + circular avatar (32px, gold gradient bg, initials "CJ" in Playfair Display 13px bold, navy-deep color)
- Hover: border turns gold, bg gets gold tint

---

## 5. SIDEBAR COMPONENT — `<Sidebar />`

- **Width**: 72px, full height of row 2
- **Background**: `linear-gradient(180deg, #0f1a30 0%, #1a2744 100%)`
- **Right border**: 1px solid `rgba(201,168,76,0.15)`
- Flex column, centered items, padding 18px top, gap 8px

### Sidebar buttons (5 total, with a flex spacer before the last one)
1. Chat (message-square) — **active by default**
2. Search (search/magnifying glass)
3. Documents (file-text)
4. Templates (grid 2×2)
--- spacer (flex: 1) ---
5. Settings (gear/cog)

Each button:
- 46×46px, border-radius 14px, transparent bg
- Icon: 22×22 stroke-only SVG, color `rgba(255,255,255,0.4)`
- Hover: bg `rgba(201,168,76,0.1)`, icon color gold-light
- **Active state**: bg `rgba(201,168,76,0.15)`, icon color gold (#c9a84c), PLUS a 3px wide × 22px tall gold bar on the left edge (positioned absolute, left: -1px, vertically centered, border-radius 0 4px 4px 0)

---

## 6. CHAT AREA — `<ChatContainer />`

- Flex: 1, overflow-y auto, padding 40px 60px 20px (mobile: 24px 20px 16px)
- Flex column, gap 24px
- Custom scrollbar: thin, track transparent, thumb color marble-vein (#d4ccc0)

### 6A. Welcome Block (shown when no messages or as first item)
Centered column, padding 40px 20px 30px, fade-up animation on mount.

**Scales of Justice SVG** (80×80px):
- Uses a `<linearGradient>` from #e4cf8e → #c9a84c → #a88632
- Components: circle head (r=7), vertical pillar (4px wide, 38px tall), base rect (52px wide, 5px, 0.5 opacity), horizontal beam (stroke-width 3), two vertical strings, two pan shapes (quadratic bezier triangles at 0.75 opacity with 0.5 stroke)
- Has a floating animation: translateY(0) → translateY(-6px), 4s ease-in-out infinite

**Heading**: "Bonjour, comment puis-je vous aider ?" — Playfair Display, 32px, font-weight 600, color navy
- Below it: "كيف يمكنني مساعدتك؟" — same font, 22px, color gold, font-weight 500, block display with 4px top margin

**Subtitle**: "Posez votre question juridique. Je réponds avec références aux textes de loi marocains." — Cormorant Garamond, 17px, color text-mid, max-width 420px, line-height 1.6

### 6B. Quick Action Chips (below welcome text)
Flex-wrap row, centered, gap 10px, top margin 24px, staggered fade-up.

5 chips:
1. ⚖️ Code du Travail
2. 🏢 Création de société
3. 🏠 Droit immobilier
4. 👨‍👩‍👧 Droit de la famille
5. 📋 Démarches administratives

Each chip:
- Padding 10px 20px, border-radius 50px (full pill)
- Border: 1px solid marble-vein, background glass-white with backdrop-blur 12px
- Font: 13px DM Sans, weight 500, color navy
- Emoji icon + text, gap 8px, no wrapping
- Hover: border turns gold, bg gold-pale, translateY(-2px), box-shadow `0 6px 20px rgba(201,168,76,0.15)`
- On click: populate the chat input with the chip's text

### 6C. Chat Messages

Each message is a row with avatar + bubble.

**Message Row**:
- Flex row, gap 14px, max-width 760px
- `assistant` messages: align-self flex-start
- `user` messages: align-self flex-end, flex-direction row-reverse
- Fade-up animation on appearance

**Avatar** (36×36px, border-radius 12px):
- Assistant: navy→navy-mid gradient bg, 1px border `rgba(201,168,76,0.3)`, contains gold scales SVG icon (20×20)
- User: gold gradient bg (#c9a84c → #a88632), contains user silhouette SVG icon (stroke navy-deep)

**Message Bubble**:
- Padding 16px 22px, border-radius 18px, line-height 1.65, font-size 14.5px
- **Assistant bubble**: bg glass-white (`rgba(255,255,255,0.72)`), backdrop-blur 16px, border 1px `rgba(0,0,0,0.06)`, color text-dark. Top-left radius reduced to 4px. Box-shadow `0 2px 12px rgba(0,0,0,0.04)`
- **User bubble**: bg gradient navy→navy-mid, color white. Top-right radius reduced to 4px. Border 1px `rgba(201,168,76,0.2)`. Box-shadow `0 4px 20px rgba(26,39,68,0.2)`

### 6D. Legal Reference Tags (inside assistant bubbles)
Flex-wrap row, gap 8px, margin-top 12px.

Three tag styles, all pill-shaped (border-radius 50px), padding 5px 14px, font 12px weight 600, letter-spacing 0.3px:

1. **Primary**: bg gold gradient (`linear-gradient(135deg, #c9a84c, #b89530)`), text color navy-deep. Can include a small document SVG icon (12×12).
2. **Secondary**: bg navy, text gold-light, border 1px `rgba(201,168,76,0.3)`
3. **Outline**: bg transparent, text navy, border 1px solid gold

All tags: hover translateY(-1px), box-shadow gold shadow.

---

## 7. INPUT AREA — `<ChatInput />`

Padding 16px 60px 24px (mobile: 12px 20px 20px).

### Input Wrapper
- Flex row, align-items flex-end, gap 12px
- Background: glass-white, backdrop-blur 20px
- Border: 1.5px solid marble-vein, border-radius 20px
- Padding: 10px right/top/bottom, 22px left
- Box-shadow: `0 4px 24px rgba(0,0,0,0.04)`
- **Focus-within**: border turns gold, shadow becomes `0 4px 30px rgba(201,168,76,0.15), 0 0 0 3px rgba(201,168,76,0.08)`

### Textarea
- Flex: 1, no border/bg/outline, DM Sans 15px, color text-dark
- Auto-resizing: min-height 24px, max-height 120px
- Placeholder: "Posez une question juridique..." in marble-vein color

### Action Buttons (right side of input)
Row of 3 icon buttons + 1 send button:

**Icon buttons** (format, attach, microphone):
- 38×38px, border-radius 12px, transparent bg, text-mid color
- Icons: 20×20 stroke SVGs (text-format T, paperclip, microphone)
- Hover: bg `rgba(201,168,76,0.1)`, color gold

**Send button**:
- 42×42px, border-radius 14px
- Background: gold gradient (`linear-gradient(135deg, #c9a84c, #a88632)`)
- Icon: send/paper-plane SVG, 20×20, stroke navy-deep
- Box-shadow: `0 3px 12px rgba(201,168,76,0.15)`
- Hover: translateY(-1px), shadow intensifies to 0.35

---

## 8. CATEGORY BAR — `<CategoryBar />`

Below the input, centered row, gap 6px, padding 0 60px, margin-top 8px.

5 category pills: Travail (briefcase), Immobilier (house), Sociétés (users), Famille (user), Plus (dots)

Each button:
- Padding 7px 18px, border-radius 50px, transparent bg+border
- Font: DM Sans 12.5px, weight 500, color text-mid
- Icon: 15×15 stroke SVG + text, gap 6px
- Hover: bg `rgba(201,168,76,0.08)`, color navy
- **Active state**: bg navy, color gold-light, border `rgba(201,168,76,0.3)`

---

## 9. ANIMATIONS

- **fadeUp**: from `opacity:0, translateY(16px)` to `opacity:1, translateY(0)` — use on mount for welcome block, messages, input area
- **scaleFloat**: `translateY(0)` → `translateY(-6px)` — 4s ease-in-out infinite on the scales icon
- **marbleDrift**: slow 30s translate+rotate on the marble bg blobs
- All transitions: 0.25s ease for hovers, 0.3s for focus states

---

## 10. RESPONSIVE BEHAVIOR

- **Desktop (≥ 900px)**: Full layout with sidebar + topbar nav
- **Mobile (< 900px)**:
  - Sidebar hidden
  - Top bar nav buttons hidden (keep logo + user pill)
  - Chat padding reduces to 24px 20px
  - Input padding reduces to 12px 20px 20px
  - Category bar padding 0 20px
  - Grid becomes single column

---

## 11. COMPONENT ARCHITECTURE (suggested file structure)

```
components/
  chat/
    ChatContainer.tsx      — scrollable message area + welcome block
    ChatMessage.tsx         — single message row (avatar + bubble + ref tags)
    ChatInput.tsx           — textarea + action buttons + send
    WelcomeBlock.tsx        — scales icon, heading, subtitle, quick chips
    QuickActionChips.tsx    — the 5 topic chips
    LegalRefTags.tsx        — reference tag pills inside assistant messages
  layout/
    TopBar.tsx              — header with logo, nav, user pill
    Sidebar.tsx             — icon sidebar with active state
    CategoryBar.tsx         — bottom topic filter bar
    MarbleBackground.tsx    — fixed bg with gradient, veins, noise
  icons/
    ScalesOfJustice.tsx     — the gold scales SVG (reuse in logo, avatar, welcome)
```

---

## 12. IMPLEMENTATION NOTES

- Use `lucide-react` for standard icons (Plus, Clock, Book, Star, MessageSquare, Search, FileText, Grid, Settings, Paperclip, Mic, Send, User, Users, Home, Briefcase, MoreHorizontal). For the Scales of Justice, create a custom SVG component.
- Use Tailwind's `backdrop-blur-*` utilities for glassmorphism.
- For gradients and complex backgrounds that Tailwind can't express, use `style={{}}` or `className="[background:...]"` arbitrary values.
- The marble veins SVG should be an inline SVG in the MarbleBackground component, not an image file.
- Auto-resize the textarea using a `useRef` + `onInput` handler that sets `scrollHeight`.
- Add `@keyframes` for `fadeUp`, `scaleFloat`, `marbleDrift` in your `globals.css` or Tailwind config `extend.keyframes`.
- Use `framer-motion` (if available) or CSS animations for message enter animations with staggered delays.
- All interactive elements should have smooth transitions via Tailwind's `transition-all duration-250`.

---

## 13. KEY VISUAL REQUIREMENTS CHECKLIST

- [ ] Full-page marble background with gradient + radial blobs + noise + SVG veins
- [ ] Navy/gold top bar with gold accent bottom line
- [ ] Playfair Display logo text with Arabic subtitle
- [ ] 72px icon sidebar with gold active indicator bar
- [ ] Glassmorphism chat bubbles (white/translucent for assistant, navy gradient for user)
- [ ] Gold scales of justice icon in welcome block with floating animation
- [ ] Bilingual welcome heading (French + Arabic)
- [ ] Quick action chips with hover lift + gold border
- [ ] Legal reference tags in 3 styles (gold primary, navy secondary, outline)
- [ ] Glass input bar with gold focus ring
- [ ] Category pills at bottom with navy active state
- [ ] Smooth fade-up animations on load
- [ ] Responsive: sidebar and nav hidden on mobile

---

**IMPORTANT**: Match these exact colors, spacing, and visual effects precisely. The overall feeling should be luxurious, authoritative, and trustworthy — like walking into a high-end Moroccan law office. The marble + gold + navy palette is core to the brand identity. Do NOT substitute with generic colors or simplify the background effects.