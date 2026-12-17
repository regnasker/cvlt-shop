# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

CVLT: dark-themed storefront for cult/horror movie T-shirts. Astro 7 (static output) + React 19 islands + Material UI v9 (Emotion). UI copy, prices and formatting are in Spanish (`es-ES`, EUR).

## Commands

Requires Node ≥ 22.23.4 (Astro 7 refuses older versions). Run `nvm use` first: `.nvmrc` pins Node 22.

- `npm run dev`: dev server (prefer `astro dev --background`, see AGENTS.md)
- `npm run build`: static build to `dist/`
- `npm run check`: `astro check` (TypeScript + Astro diagnostics); this is the only automated verification, there is no test runner or linter yet
- `npx astro preview --port 4329` runs detached in Astro 7; stop with `npx astro preview stop`

## Architecture

**Pages are thin Astro shells; all MUI UI lives in React islands.** `src/pages/*.astro` render static headings with plain HTML + `src/styles/global.css`, then mount one island from `src/components/islands/`. Each island's default export must wrap its tree in `AppProviders` (MUI `ThemeProvider`), because every island is a separate React root: React context does not cross islands. Non-island React components (`ProductCard`, `AddToCart`, `ShirtArt`) assume a provider above them.

**Theme is duplicated on purpose.** `src/theme.ts` (MUI) and the CSS variables in `src/styles/global.css` (static Astro HTML, body background, fonts) share the same palette; change both together. `CssBaseline` is intentionally not used, since global.css does that job once instead of per island.

**Cart state** lives in `src/stores/cart.ts` as a nanostores `persistentJSON` atom (localStorage key `cvlt-cart`, synced across tabs), which is how islands share state (Header badge ↔ AddToCart ↔ Checkout). Cart lines store only `{ productId, size, quantity }`; prices are always resolved from the catalog via `resolveLines`. Components must read the cart through `useCart()` (`src/components/useCart.ts`), which returns an empty cart until mount so SSR and hydration match. Using `useStore($cart)` directly causes hydration mismatches.

**Catalog** is static data in `src/data/products.ts` (prices in euro cents, Stripe's unit). "Latest release" = most recent `releasedAt`. Product art is a generated SVG (`ShirtArt`) driven by `product.art`; there are no image assets. Films are chosen from public-domain classics.

**Search.** `src/lib/search.ts` (accent/case-insensitive, matches design name and film title) is shared by two places: the header's `HeaderSearch` (MUI Autocomplete swapped in for the nav with a clip-path transition; hidden side gets `inert`) and the catalog grid. They communicate only through URLs: picking a suggestion goes to `/camisetas#<productId>` (cards have `id` + `:target` styling), Enter goes to `/camisetas?q=…`, which `ProductGrid` reads after mount when `searchable` is set.

**Checkout / payments.** `islands/Checkout.tsx` lets the user tick which cart lines to pay; it tracks *deselected* keys in component state so newly added lines start selected. Payment goes through `startCheckout()` in `src/lib/payments.ts`, currently a stub returning `unavailable`. The planned Stripe integration (comment in that file) needs an SSR adapter plus an `src/pages/api/checkout.ts` endpoint that recomputes prices server-side; the UI already handles a `{ status: 'redirect', url }` result.

## Conventions

- MUI v9: `Grid` uses `size={{ xs, md }}` (no `item`/`xs` props), and use `slotProps` instead of deprecated `inputProps`/`PaperProps`-style props on new code. Import components and icons by path (`@mui/material/Button`, `@mui/icons-material/Delete`); check `node_modules/@mui/icons-material` for exact icon names.
- Anything rendered on both server and client that depends on time zone or locale (e.g. dates) must pin `timeZone: 'UTC'` to avoid hydration mismatches.
