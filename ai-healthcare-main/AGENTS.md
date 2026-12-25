<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Design system
- Follow DESIGN.md at the repository root for color, type, spacing, shapes and components. Use its tokens through the exported theme (Tailwind classes or CSS variables); never hard-code hex, px or font values. If a font is not available, pick one substitute and write it into DESIGN.md, so every page uses the same one.
- If the project already has finished pages, read one before building another and reuse its logo, fonts, header, footer, buttons, drawings of the product and facts (names, prices, opening hours) exactly. Where a finished page and DESIGN.md differ, the finished page wins.
- What a page shows, and in which order, comes from this product and the request: DESIGN.md was made from another company's site, so do not reuse its page story, pictures or copy. On a marketing page, show the product itself on the first screen (the app's screen, the goods, the place, the work) with the main action beside it, and put what people come for (buying, booking, signing up) high on the page. Add one visual idea from the product's name or what it does; it supports the product and never takes its place. Where DESIGN.md gets in the way of the request or the audience, keep its colors and type, and change the sizes and the layout.
- Before finishing UI work, check the result against DESIGN.md, the finished pages and the request.
