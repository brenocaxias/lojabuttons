# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Storefront for "Buttons Express" (buttons, keychains, pixel art, A5 notebooks, A6 notepads): Next.js 16 (App Router), React 19, TypeScript, Mercado Pago PIX, deployed on Vercel. UI text, identifiers and comments are in Brazilian Portuguese; keep new code consistent with that.

## Commands

```bash
npm run dev      # http://localhost:3000
npm run build
npm run start    # serve the production build
npm run lint     # ESLint (currently clean)
npx tsc --noEmit # type check
npm test         # Vitest (tests/); one file: npx vitest run tests/precos.test.ts
```

On Windows, Vitest fails with "failed to find the runner" if the shell's path has a lowercase drive letter (Git Bash does this). Run it from PowerShell.

## Environment variables

- `MP_ACCESS_TOKEN`: Mercado Pago access token
- `EMAIL_USER`, `EMAIL_PASS`: Gmail account used by nodemailer
- `EMAIL_LOJA`: where order copies go (defaults to `EMAIL_USER`)
- `NEXT_PUBLIC_SITE_URL`: base of the webhook `notification_url`; falls back to `https://loja-buttons.vercel.app`
- `UPLOAD_PROVIDER`: `supabase` or `temporario`. Unset means `temporario` locally and uploads **disabled** on Vercel
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET` (default `artes`), `UPLOAD_LINK_DIAS` (default 30)
- `UPLOAD_TMP_DIR`: folder for `temporario` mode (default: OS temp dir)

`/api/pagamento` returns a 500 if any of the first three is missing. With the fallback URL, payments created locally send their notifications to the production webhook.

The Supabase bucket must be private, with a 10 MB size limit and allowed MIME types `image/jpeg,image/png,image/webp`.

## Catalog and pricing

- `src/data/catalog.ts`: all products, price tables, order limit.
- `src/lib/pricing.ts`: the only price calculation, shared by browser and server (works in cents).
- `src/lib/schema.ts`: Zod schemas; `ItemPedido` is a discriminated union on `produto`. A new product needs entries in the catalog, the schema, `pricing.ts` and `OPCOES`/`PRECO_INICIAL` in `app/components/ProdutoCard.tsx`.
- `src/lib/entrega.ts`: delivery forecast in `America/Fortaleza`, including the Sunday rule.

`@/*` maps to the repo root, so imports look like `@/src/lib/pricing`. Files under `src/` import each other with relative paths.

Volume tiers use the sum across all cart lines: all 3.8 cm buttons together, and all 58 mm models together (`ATACADO_SOMA_MODELOS`). Orders above `LIMITE_AUTOMATICO` units, delivery orders, or `ACEITANDO_PEDIDOS_AUTOMATICOS = false` go to WhatsApp quote mode; the server enforces all but the delivery type.

## Order flow

There is no database. `app/page.tsx` owns the checkout state and passes it to components in `app/components/`.

1. Images upload as soon as they are picked (`app/api/upload/route.ts`). Files up to 4 MB go through the route; larger ones go straight to Supabase via a signed URL and are then checked with `PATCH`, because Vercel rejects large request bodies. Both paths validate magic bytes and size. The route allows 15 uploads per IP per 10 minutes (`src/lib/limite.ts`, in memory, so per instance) and returns only the file ID. Signed links are generated server-side, only for the shop e-mails.
2. The cart (`app/hooks/useCarrinho.ts`) persists in `localStorage` with a small thumbnail per image. Customer data is deliberately not persisted.
3. `app/api/pagamento/route.ts` validates with Zod, recomputes the total, creates the PIX payment with a compact order summary in `metadata` (`src/lib/metadata.ts`: file paths like `artes/uuid.png`, never URLs, capped at `LIMITE_METADATA` bytes), and e-mails customer and shop. Never accept prices or URLs from the client; HTML-escape user text in e-mails.
4. `app/api/webhook/route.ts` re-fetches the payment and, if `approved`, e-mails customer and shop. Duplicate suppression is an in-memory `Set` (best-effort).
5. Quote orders reach the shop only through the prefilled WhatsApp message (`enviarParaWhatsApp`). Items without an image can use the external Google Form.

A generated PIX is tied to `chavePedido` and disappears when the order or customer data changes.

## Styling

Tailwind **v3** (`tailwind.config.ts`, `tailwindcss` plugin in `postcss.config.mjs`). `@tailwindcss/postcss` v4 is listed in `package.json` but unused, so don't use v4 syntax. Brand colors are `brandRed`, `brandGreen`, `brandCream`, `brandBlack`. Tailwind does not scan `src/`, so keep class names under `app/`.
