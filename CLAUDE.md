# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

CVLT: dark-themed storefront for cult/horror movie T-shirts, plus an admin panel at `/cvltist`. Astro 7 in server mode (`@astrojs/node` standalone) + React 19 islands + Material UI v9 (Emotion), SQLite via the built-in `node:sqlite`. UI copy, prices and formatting are in Spanish (`es-ES`, EUR).

## Commands

Requires Node ≥ 22.23.4 (Astro 7 refuses older versions). Run `nvm use` first: `.nvmrc` pins Node 22.

- `npm run dev`: dev server (prefer `astro dev --background`, see AGENTS.md)
- `npm run build` then `npm start`: production server (`dist/server/entry.mjs`, loads `.env` if present; `PORT` sets the port)
- `npm run check`: `astro check` (TypeScript + Astro diagnostics); this is the only automated verification, there is no test runner or linter yet

`.env` needs `ADMIN_PASSWORD` (≥ 12 chars); the other variables (`DATABASE_PATH`, `UPLOADS_DIR`, `SMTP_URL`, `MAIL_FROM`, `MAIL_OUTBOX_DIR`, `SITE_URL`) are optional and all validated by `astro:env` in `astro.config.mjs`. `node:sqlite` prints an `ExperimentalWarning` on Node 22; that is expected.

## Architecture

**Pages are thin Astro shells; all MUI UI lives in React islands.** Pages load data on the server and mount one island (`src/components/islands/` for the shop, `src/components/admin/islands/` for the panel). Each island's default export must wrap its tree in `AppProviders` (MUI `ThemeProvider`); admin islands get it through `AdminShell`. Every island is a separate React root, so React context does not cross islands. Island props must be serializable: the catalog is passed down as `Product[]` (from `src/lib/product.ts`), never imported on the client.

**Server/client split.** `src/server/*` (DB, repositories, images, auth) uses Node APIs and `astro:env/server` and must only be imported from `.astro` pages, actions, middleware or endpoints. `src/lib/*` is isomorphic. `src/lib/product.ts` holds the `Product` type and the pricing and stock rules (`finalPriceCents`, `availableSizes`, `defaultSize`) shared by the shop, the cart and the panel.

**Data.** `src/server/db.ts` opens `DATABASE_PATH` (default `data/cvlt.db`, gitignored), runs the pending entries of the `MIGRATIONS` array (index + 1 = `PRAGMA user_version`); to change tables, append a migration, never edit an applied one. v1 creates the schema and seeds the catalog (`src/server/seed.ts`); v2 adds `settings` (key → JSON); v3 drops the old demo orders and recreates `orders`/`order_items` for real checkout orders. There is no demo data any more. Delete `data/` to start fresh. Stock is per size in `product_stock`; a size with 0 units is "no disponible". At most one product has `is_featured = 1` (unique partial index). `getFeaturedProduct()` falls back to the newest `released_at` when none is chosen.

**Admin panel** (`/cvltist`, password = `ADMIN_PASSWORD`, Astro sessions). `src/middleware.ts` guards the pages. **Astro Actions (`src/actions/index.ts`) are not covered by the middleware**, so every admin action must call `requireAdmin(ctx)` first (the only public action is `checkout.placeOrder`). Product create/update is one `accept: 'form'` action (`saveProduct`, no `id` = create). Ids are slugs generated from the name and are immutable. Uploaded images are validated by file signature (`src/server/images.ts`; JPG/PNG/WebP/AVIF ≤ 5 MB, no SVG), stored in `UPLOADS_DIR` (default `data/uploads`) and served by `src/pages/uploads/[file].ts`. Products without an image fall back to the generated SVG (`ShirtArt` via `ProductImage`).

**Shipping** (`/cvltist/envio`). One flat rate per order for every T-shirt, optional free shipping from a subtotal (after discounts), and delivery days. Rules and defaults in `src/lib/shipping.ts` (`shippingCents`, `missingForFreeShipping`, `deliveryLabel`); stored as JSON under the `shipping` key of `settings` (`src/server/settings.ts`, defaults merged in). Amounts travel in cents; the island converts euros. The checkout page passes `getShippingSettings()` to the island, and `computeTotals(lines, shipping)` needs it, so a future Stripe endpoint must compute shipping server-side the same way.

**Orders.** `src/lib/order.ts` (isomorphic) holds the `Order` type, statuses `pending | completed | cancelled` and the allowed `ORDER_TRANSITIONS` (cancel is final and returns the units to stock; completed can go back to pending), the provinces (index + 1 = INE code = first two digits of the postal code), postal code and phone rules. `src/server/orders.ts` `placeOrder()` re-reads prices, stock and shipping from the DB inside one transaction, decrements `product_stock` and copies name/film/price/delivery days into the order. Each order has a public `code` (`CVLT-XXXXXX`, shown in emails and the panel) and a secret `access_token`: the receipt `/pedido/<token>` is only reachable by token (the middleware sets no-store, noindex, no-referrer). Order input fields are **flat** because Astro groups input errors by the first path segment; the cross-field checks (postal code vs province, billing required only when `billingDifferent`) use `z.superRefine` with `when` so they run even when other fields fail. `placeOrder` is rate-limited per IP in memory (`src/server/rateLimit.ts`, 5 per 10 min) because it sends email to any address.

**Email** (`src/server/mail.ts`, nodemailer). With `SMTP_URL` it sends via SMTP; without it the message is written as `.eml` to `MAIL_OUTBOX_DIR` (default `data/outbox`). `renderOrderEmail()` (`src/server/orderEmail.ts`) builds table-based HTML with inline styles plus a text part; every customer value goes through `esc()`. The email links to the receipt only when `SITE_URL` is set (or in dev): never build email links from the request Host. Sending is fire-and-forget after the order commits; the result lands in `email_sent_at`/`email_error`, and the panel can resend and preview it (`/cvltist/pedidos/<code>/correo`, served with a strict CSP).

**Receipt PDF** (`/pedido/<token>/recibo.pdf`, `src/server/receiptPdf.ts`, pdfkit). Same token access and headers as the receipt page; downloaded from the receipt and from the panel's order detail. It embeds the site fonts from `@fontsource` (WOFF; pdfkit can't read WOFF2) instead of pdfkit's standard fonts, which only cover Latin-1: subsets and their `unicode-range` are read from `@fontsource/<font>/<weight>.css`, and `write()` splits each string into runs per subset so names like «Ștefan», «Łukasz» or Cyrillic render. Pass a font to the `PDFDocument` constructor so pdfkit never loads its built-in AFM fonts. Writing in the footer needs `doc.page.margins.bottom = 0` or pdfkit opens a new page.

**Payments are simulated.** The checkout's "Pagar" opens a details step (`components/checkout/CustomerForm.tsx`, values kept in `sessionStorage` across reloads) and `actions.checkout.placeOrder` records the order as `pending` with `payment_method = 'simulated'`; the UI says Stripe is still to come. With Stripe, `placeOrder` should create the Checkout Session and the order should be written by the webhook once payment is confirmed.

**Dashboard.** `src/components/admin/salesStats.ts` does all the maths as pure functions over `OrderListItem[]`. Days are bucketed in `Europe/Madrid`, and the server passes `now` as a prop so SSR and hydration agree. Sales = pending + completed; cancelled orders are subtracted from net. `RevenueChart.tsx` is a hand-rolled SVG with keyboard + hover tooltip and a table view. The bar color `#d9293a` was chosen to pass 3:1 contrast on the paper surface (brand `#c1121f` does not).

**Theme is duplicated on purpose.** `src/theme.ts` (MUI) and the CSS variables in `src/styles/global.css` share the palette; change both together. `CssBaseline` is not used. `body.admin` disables the shop's grain overlay.

**Cart state** lives in `src/stores/cart.ts` as a nanostores `persistentJSON` atom (localStorage `cvlt-cart`). Lines store only `{ productId, size, quantity }`. `resolveLines(lines, catalog)` adds the discounted price, the per-size stock cap and sold-out/adjusted flags. Components must read it through `useCart(catalog)`, which returns an empty cart until mount so hydration matches.

**Search.** `src/lib/search.ts` (accent/case-insensitive, design name + film title) is shared by the header's `HeaderSearch`, the catalog grid (`/camisetas?q=…`, read after mount when `searchable`) and the admin product list. Suggestions link to `/camisetas#<productId>`.

**Checkout.** `islands/Checkout.tsx` lets the user tick which cart lines to pay (sold-out lines can't be selected); after a successful order only the paid lines leave the cart. A stock conflict (`ActionError` `CONFLICT`) offers a reload, which refreshes stock while the form survives in `sessionStorage`.

## Conventions

- MUI v9: `Grid` uses `size={{ xs, md }}`; use `slotProps` (not `inputProps`/`InputProps`/`PaperProps`/`ModalProps`). Import components and icons by path; check `node_modules/@mui/icons-material` for exact icon names (e.g. `DeleteOutlined`, not `DeleteOutline`). React 19 types: use `SubmitEvent`/`ChangeEvent`, not the deprecated `FormEvent`.
- Anything rendered on both server and client that depends on time zone or locale must pin `timeZone` (`'UTC'` for calendar dates, `SHOP_TIME_ZONE` from `src/lib/format.ts` for sale timestamps). For date + time use `formatDateTime()`: a single formatter with `dateStyle`+`timeStyle` (or date and time fields together) gives different output across ICU versions, and the server's Node and the browser don't always match, which breaks hydration.
- Order status colors (pending `#fbb315`, completed `#0aac23`, cancelled `#f18a59`, in `admin/OrderStatusChip.tsx`) always go with an icon and a label, never color alone.
