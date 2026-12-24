---
name: wuxia-svg-aura-vfx
description: >-
  Recipe and quality checklist for building layered, animated Wuxia/ancient-Chinese
  SVG character portraits and escalating Qi Aura VFX (Realm 0–5) that pop on both
  light parchment (xuan) and dark ink themes. Use when creating, upgrading, or
  debugging SVG portraits, hats/hair accessories, forehead styles, gender/age
  distinctions, or spiritual/aura/energy VFX around characters.
---

# Wuxia SVG Portrait & Escalating Qi Aura VFX

Use this pattern whenever designing or fixing unified customizable SVG portraits (`viewBox="0 0 200 220"`) and tiered cultivation / power auras (levels `0`–`5`) in `src/components/common/ChinesePortrait.tsx`.

## 1. Dual-Layer Aura Architecture

Always split aura markup into **two layers** so energy surrounds the character without obscuring the face or eyes:

1. **Back Layer (`renderQiAuraBack`)** — rendered behind hair & robes:
   - Radial eclipse backdrop on higher tiers (Tier 3–5) using a dark obsidian/crimson gradient so bright gold, emerald, and white-hot lightning pop with strong contrast **even on light beige/parchment backgrounds**.
   - Counter-rotating concentric rings (`anim-qi-spin-cw-slow` + `anim-qi-spin-ccw` with `transform-origin: 100px 104px`).
   - Procedural carved trigram/Bagua ticks (`renderBaguaRing`) rotated evenly every `45°`.
   - Tiered motif escalation:
     - **0:** Clean portrait, no aura.
     - **1 (Mist Breath):** Soft celadon mist ring + 3 orbiting motes.
     - **2 (Gathering Qi):** Jade-cyan double vortex + shoulder wisps + subtle frame glow.
     - **3 (Meridian Breakthrough):** Emerald-gold Bagua ring + eclipse base + rising flames.
     - **4 (Grandmaster):** 8-petal golden-jade lotus mandala + double vortex + roaring flames + 2 shoulder lightning arcs.
     - **5 (Sovereign / Peak):** Deep crimson-obsidian eclipse + 16-ray gold/crimson sunburst + golden Bagua ring + twin dragon-flame plumes + 3 multi-stroke white-gold-crimson lightning bolts (left, right, upper crown) + soaring embers + outer frame bloom.
2. **Front Layer (`renderQiAuraFront`)** — rendered after headgear with `pointer-events="none"`:
   - Place jagged lightning bolts and rising embers **strictly along outer shoulders, edges, and above the hat/crown** — never across eyes, nose, or mouth.
   - Give lightning 3 stacked strokes for intense neon glow: wide outer color (`#ff4530`, `stroke-width: 4.2`, `opacity: 0.72`), mid bright color (`#ffd859`, `2.4`), crisp white core (`#ffffff`, `1.05`).

## 2. Scoped Filters & Mobile Performance

- Scope **every** SVG `<linearGradient>`, `<radialGradient>`, `<clipPath>`, and `<filter>` ID with a unique `idPrefix` (from React `useId()` or explicit export prefix) so multiple portraits never collide.
- Apply `<filter id="${idPrefix}-qi-glow">` (`feGaussianBlur` + `feMerge`) **only** when `qiRealm >= 2` and `size >= 52`. Skip blur filters on tiny avatar thumbnails to stay smooth at 60fps on mobile GPUs.
- Spill aura **outside** the portrait box using CSS classes (defined in `src/styles/animations.css`):
  - Framed portraits: `tm-qi-frame-1..5` (layered pulsing `box-shadow`).
  - Frameless transparent portraits (scene banners): `tm-qi-drop-1..5` (`filter: drop-shadow(...)`).
  - Circular top-bar avatars: `tm-qi-avatar-2..5`.
- Keep full static grandeur when `reducedMotion` is enabled (omit animation classes, keep eclipse/mandala/lightning visible).

## 3. Common SVG Geometry Bug Checklist

Before shipping any hat, hairstyle, or face change:

- **Conical hats (`bamboo_hat`, `straw_hat`):** Ensure the dome fill path's apex coordinate **equals** the radial rib convergence point (e.g., `(100, 20)` / `(100, 21)`) so weave lines never poke outside the hat silhouette.
- **Chin cords / hat ties:** Never draw a cord curve across the cheek/mouth zone (`y ≈ 100–132`). Anchor the tie knot cleanly below the chin using the face contour's `jawY` (`const knotY = Math.max(jawY + 4, 145)`) and start **both** ribbon tail paths directly from the knot center `(100, knotY)`.
- **Back hair closing paths (`ponytail`, `high_hero_tail`):** Never connect straight from a low waist/chest point up diagonally across the cheek. Curve cleanly behind the jaw (`Q100 128 80 122 C66 114 58 102 56 88`).
- **Pure Thai baby charms / hats:** No Chinese characters inside SVG motifs (use Thai words like `โชค`/`ยืน`/`สงบ` or geometric tiger stripes).
- **Dark-on-dark badges:** On dark maroon/ink cards (e.g., prison headers), override red/cinnabar badge text to pale blush (`#ffe6e1`) on translucent cinnabar fill.

## 4. Visual Verification Loop

Always render a side-by-side contact sheet in Headless Chromium/Playwright and visually inspect it:

1. Render Tiers `0`–`5` in **both** light (`xuan`, `#f7efe0`) and dark (`ink`, `#181412`) rows.
2. When fixing hats/hair/faces, test across multiple face shapes (`round`, `oval`, `sharp`) and expressions (`calm`, `happy`).
3. Confirm `0` horizontal overflow, clean silhouette separation, unobstructed facial features, and legible contrast on both themes.
