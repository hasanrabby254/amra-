# Internal Anti-Slop Design & Copy Constitution (Adapted from miqdadbadjuber/anti-slop)

This workspace reference captures the anti-slop filter rules applied across all UI, copy, layout, and accessibility work in this project.

## Declared Design Read & Dials
- Reading this as: Warm Bengali editorial Messenger product & dual-landing experience for everyday close-circle and community communication, in a tactile paper-and-ink humanist palette (`#FAF7F2` canvas, `#1C1E1C` ink, `#0F6E65` teal accent).
- Dials: `ENERGY 2 / RHYTHM 3 / MOTION 1`.

## Core Hard Gates
- R-02: Zero em dashes (`—`) in UI copy, titles, or headings.
- R-03: Zero horizontal overflow on mobile; all touch targets >= 44x44px with spacing; mobile nav collapses cleanly.
- R-05: Avoid repetitive AI template structures (no generic bento mosaics, no symmetrical 3-step boxes, vary section rhythm to match RHYTHM 3).
- R-08 / R-15 / R-16: Specific action CTAs, zero decorative arrows on every button, zero buzzwords.
- R-17 / R-18 / R-36 / R-38: No fabricated stats, testimonials, or disguised sample data; sample previews must be explicitly labeled.
- R-25 / R-32 / R-39: >= 4.5:1 text contrast, keyboard navigation (`Tab`/`Enter`/`Escape`), visible `:focus-visible` indicator, native `<button>`/`<a>`, `cursor: pointer` on enabled interactive controls, accessible labels.
- R-34: Light and dark modes verified equally.
- R-40: Hero images eager with `fetchpriority="high"` and intrinsic aspect/dimensions.
