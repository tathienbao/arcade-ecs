# UI Design Reference

UI design specifications and guidelines for the Arcade ECS game interface.

## Design Overview

The game UI follows a neon/cyberpunk aesthetic with:
- Dark purple/black background
- Cyan and magenta accent colors
- Glowing effects and neon strokes
- Mobile-first portrait orientation (9:16 aspect ratio)

## Reference Image

The reference image for the in-match screen is located at:
- `apps/web/public/reference/inmatch.png`

## Design Tokens

Design tokens are defined in `apps/web/src/ui/theme/tokens.css`:

### Colors

- Background: Dark purple/black gradients
- Accent Cyan: Cyan glow effects
- Accent Magenta: Magenta glow effects
- Text: Light colors with glow
- Muted Text: Dimmed text colors

### Typography

- Font sizes for different UI elements
- Font weights for emphasis

### Spacing

- Consistent spacing scale
- Padding and margins

### Effects

- Glow shadows
- Border radii
- Stroke widths

## UI Components

### In-Match Screen

The main game screen (`InMatchScreen`) includes:

1. **Top Bar (HUD)**
   - Left: Player avatar, name, shield bar
   - Center: Score display, timer ring
   - Right: Opponent name, shield bar, avatar

2. **Arena (Center)**
   - Game canvas with arena bounds
   - Goals at top/bottom
   - Hex obstacles
   - Core ball
   - Player orbs
   - Aim line (when dragging)

3. **Event Feed (Left-Middle)**
   - Vertical feed of game events
   - Examples: "Combo x2!", "Ricochet!", "+1 điểm"

4. **Bottom Controls**
   - Drag-to-shoot control bar
   - Ability buttons: "Đẩy", "Đổi vị trí", "Lá chắn"
   - Emoji button
   - Surrender button (bottom-right)

## Reference Overlay

For pixel-perfect matching during development:

- Enable with URL parameter: `?ref=1`
- Overlays reference image on top of UI
- Controls for opacity, toggle, scale mode
- Safe area guides

See `apps/web/src/ui/dev/ReferenceOverlay.tsx` for implementation.

## Theme System

The theming system supports:
- Multiple theme packs (currently "neon")
- CSS variables for easy customization
- Theme switching via `ThemeProvider`

## Design Guidelines

1. **Consistency**: Use design tokens for all styling
2. **Glow Effects**: Apply subtle glows to interactive elements
3. **Spacing**: Maintain consistent spacing scale
4. **Typography**: Use appropriate font sizes and weights
5. **Colors**: Stick to the defined color palette

## Original Design Prompt

The original UI design prompt is available at:
- `apps/web/public/reference/ui-prompt.md`

This contains detailed specifications for implementing the in-match screen.

