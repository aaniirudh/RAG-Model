# Project: RAG-Bot Surrealist Interface

## Vision
A high-end, immersive web experience for a RAG-based chatbot, heavily inspired by "Unseen Studio." The UI transitions from a minimalist splash screen to a surreal 3D environment, eventually opening a professional AI chat interface.

## Design Language
- **Theme:** "Digital Surrealism" / "Brutalism Light."
- **Color Palette:** Off-whites, soft pastels (#E8D5C4, #D1E9F6), and deep charcoal for text.
- **Typography:** 
  - Headings: High-contrast Serif (e.g., 'Cormorant Garamond').
  - Body/UI: Wide, modern Sans-serif (e.g., 'Syne' or 'Inter').
- **Effects:** Glassmorphism, 3D depth, grain textures, and fluid Framer Motion transitions.

## Tech Stack
- **Framework:** Next.js (App Router)
- **Styling:** Tailwind CSS
- **Animations:** Framer Motion
- **3D Engine:** React Three Fiber (Three.js)
- **Icons:** Lucide React

## Component Architecture

### 1. Splash Screen (`/components/Splash.tsx`)
- Centered branding with a high-Z-index "Enter" button.
- Subtle grain overlay using a CSS filter or SVG noise.
- Smooth exit animation using `AnimatePresence`.

### 2. Immersive Hero (`/components/Hero.tsx`)
- Background: A Three.js Canvas containing:
  - Ambient and Point lights with soft shadows.
  - Floating, distorted geometric primitives (Spheres/Arches).
  - Mouse-follow parallax effect.
- Foreground: Minimalist navigation and the "Enter Chat" CTA.

### 3. AI Chat Interface (`/components/Chat/`)
- **Layout:** A centered, glassmorphic chat container.
- **Input:** A pill-shaped textarea that expands.
- **Style:** Mimic the clean aesthetic of Claude/Gemini (no borders, soft shadows, ample whitespace).
- **RAG Ready:** Include placeholders for source citations and "Knowledge Base" status indicators.

## Implementation Rules
1. **Motion First:** Every state change (Splash -> Hero -> Chat) must be wrapped in a Framer Motion transition.
2. **Performance:** Ensure Three.js assets are optimized; use `Suspense` for 3D loading states.
3. **Responsive:** The 3D scene must scale gracefully; the chat UI should transition to full-screen on mobile.
4. **No Standard Borders:** Use box-shadows or slight background color shifts instead of harsh `border-1px` lines to maintain the premium feel.

## Progress Tracking
- [ ] Initial Next.js + Tailwind setup
- [ ] Grainy overlay and global typography
- [ ] Splash screen with exit animations
- [ ] Three.js surrealist background scene
- [ ] Glassmorphic Chat UI
- [ ] State management for RAG response streaming