You are Claude Code working inside my repo named "arcade-ecs". You cannot see the reference image, so you must implement a pixel-match workflow using an overlay debug mode and tokenized theming. Do not guess file paths—inspect the repo first and then apply changes accordingly.

GOAL
Implement an in-game mobile portrait (9:16) match UI screen that can be tuned to match a reference image EXACTLY via a reference overlay + token controls. The screen is for a casual 1v1 arena game (Ricochet-style duel). The UI must follow the structure below and look like a neon/cyberpunk concept (dark purple/black background, cyan/magenta glow), but critically: the final look must be matchable to the reference PNG using the overlay workflow.

REFERENCE IMAGE (MANDATORY)
The user will place the reference image at:

- apps/web/public/reference/inmatch.png
  If this file is missing, you MUST:
- create apps/web/public/reference/README.md explaining to add inmatch.png
- keep the overlay feature but show a clear placeholder "Missing reference image" in dev overlay mode

TECH STACK / CONSTRAINTS

- Frontend: React + TypeScript (Vite). No CSS frameworks. Use CSS Modules or plain CSS files—choose one and be consistent.
- Architecture: meta/frontend should follow OOP-ish layering: domain models + services + controllers (UI is thin).
- In-game screen should be componentized: TopMatchBar, EventFeed, ArenaView (canvas placeholder), BottomControls.
- Add a design token system using CSS variables (theme packs). Theme name can be "neon" but code must support many future themes.
- Must add an in-browser debug overlay mode to match the reference image. This is required because you cannot see the image.
- Output must be working with `pnpm --filter web dev` (or whatever package manager the repo uses; detect and follow).

WHAT TO BUILD (UI STRUCTURE)
Implement screen: InMatch (mobile portrait 9:16)

1. Background

- Full screen dark gradient/radial background (purple/black).
- Subtle glow/noise optional but keep simple.

2. Top bar (HUD)

- Fixed to top within safe padding.
- Left: my avatar square-rounded + name + thin shield bar
- Center: score "L : R" and a circular timer ring with glowing border, showing seconds remaining
- Right: opponent name + shield bar + avatar
- Use thin neon strokes and soft glows.

3. Arena (center)

- Central rectangular arena with rounded corners and neon border glow.
- Show 2 goals at top/bottom edges (subtle).
- Show a few hex obstacles (simple shapes).
- Show 1 "core" ball near center and 3 "orbs" near current player.
- Show a dotted neon aim line + force arrow when dragging (client-side only).
- For now use Canvas 2D rendering with placeholder physics state; no need for real gameplay.

4. Event feed (left-middle)

- Small vertical feed panel/stack with short items like:
  "Combo x2!"
  "Ricochet!"
  "+1 điểm"
- Slight translucent background or just text with glow.

5. Bottom controls

- A "Kéo để bắn" drag control bar (visual only).
- 3 circular ability buttons labeled:
  "Đẩy", "Đổi vị trí", "Lá chắn"
- Small "Gửi emoji" button
- Small "Đầu hàng" button at bottom-right corner (separate from ability row).

PIXEL-MATCH WORKFLOW (MOST IMPORTANT)
Add a dev-only overlay mode:

- Enabled when URL has query param `?ref=1`
- It overlays the reference image (public/reference/inmatch.png) on top of the UI, aligned to the viewport, with controls:
  - opacity slider 0..1
  - toggle overlay on/off
  - scale mode: "cover" (default) and "contain" (for debugging)
  - show safe-area guides (padding outlines)
- Implement as a component `ReferenceOverlay` that renders above everything using `pointer-events: none` except for a small control panel which should be clickable (pointer events enabled).
  This overlay lets the human adjust tokens to match exactly.

THEME TOKENS (MUST)
Create token system:

- Primitive tokens: colors, radii, spacing, font sizes, glow shadows
- Semantic tokens: background, panel, stroke, accentCyan, accentMagenta, text, muted text, etc.
  Implement as:
- `data-theme="neon"` on <html> or <body>
- A TS helper to set theme and a `ThemeProvider` wrapper (simple context ok).
  Add at least 1 theme pack now ("neon"), with easy ability to add more packs later.

CONFIG / ROUTING

- Ensure InMatch screen is reachable at route `/match` (or existing router conventions).
- Keep existing screens if any; integrate without breaking.
- If router not present, add react-router-dom and minimal routing.

FILES TO CREATE/EDIT (DON’T GUESS; DISCOVER THEN APPLY)

- Add: theme tokens files (ts + css)
- Add: InMatch screen components:
  - src/ui/game/InMatchScreen.tsx
  - src/ui/game/hud/TopMatchBar.tsx
  - src/ui/game/hud/EventFeed.tsx
  - src/ui/game/hud/BottomControls.tsx
  - src/ui/game/hud/AbilityButton.tsx
  - src/ui/game/hud/DragShotControl.tsx
  - src/ui/game/render/ArenaCanvas.tsx
  - src/ui/dev/ReferenceOverlay.tsx
- Add required CSS files/modules
- Update router/app entry to include /match route
- Add public/reference/README.md if needed

QUALITY BAR

- No hardcoded magic numbers scattered everywhere. Centralize into tokens + a small layout constants file.
- Components must be small and readable.
- TypeScript types for UI state.
- Must compile and run.
- Add minimal mock state so UI shows meaningful data: names, shields, score, timer countdown (client timer).
- No external images/icons required; use simple shapes.

DELIVERABLES

1. Implement code changes in the repo.
2. After edits, provide:
   - a short "How to run" section
   - "How to match the reference" steps using `?ref=1` and token tweaks
   - list of key token variables to tweak first (bg, accent cyan/magenta, border alpha, glow strength)

EXECUTION INSTRUCTIONS

- First, inspect repository structure and existing tooling.
- Then implement minimal required dependencies.
- Then implement theme tokens, InMatch UI, and ReferenceOverlay.
- Ensure build/dev works.
- Keep changes focused only on frontend (no Go server changes in this task).
