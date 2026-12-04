# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Storefront for "Buttons Express", a shop selling pin-back buttons: Next.js 16 (App Router), React 19, TypeScript, Mercado Pago PIX, deployed on Vercel. UI text, identifiers and comments are in Brazilian Portuguese; keep new code consistent with that.

## Commands

```bash
npm run dev      # http://localhost:3000
npm run build
npm run start    # serve the production build
npm run lint     # ESLint (currently clean)
npx tsc --noEmit # type check
```

There is no test framework or test script.

## Environment variables

- `MP_ACCESS_TOKEN`: Mercado Pago access token
- `EMAIL_USER`, `EMAIL_PASS`: Gmail account used by nodemailer
- `NEXT_PUBLIC_SITE_URL`: base of the webhook `notification_url`; falls back to `https://loja-buttons.vercel.app`

`/api/pagamento` returns a 500 if any of the first three is missing. With the fallback URL, payments created locally send their notifications to the production webhook.

## Order flow

There is no database. `app/page.tsx` owns the checkout state and passes it to presentational components in `app/components/`.

1. The cart (`app/hooks/useCarrinho.ts`) is persisted in `localStorage` through `useSyncExternalStore`. Customer data (name, CPF, e-mail) is deliberately not persisted.
2. `page.tsx` posts `{tipo, quantidade}` per item, payer data and the `#NNNN` order code to `app/api/pagamento/route.ts`. The server validates everything, computes the amount, creates the PIX payment, e-mails the copy-and-paste code and returns the QR code. Never accept a price or free-form e-mail content from the client, and HTML-escape anything user-supplied that goes into an e-mail.
3. Mercado Pago calls `app/api/webhook/route.ts`, which re-fetches the payment by ID and, if `approved`, e-mails a confirmation to the address in the payment `metadata`. Duplicate suppression is an in-memory `Set`, so it is best-effort on serverless.
4. The order itself reaches the shop only when the customer sends the prefilled WhatsApp message built by `enviarParaWhatsApp`. Artwork for custom orders is uploaded through an external Google Form, matched by the order code.

A generated PIX is tied to `chavePedido` (order code, items, payer data) and disappears when any of them changes. Include any new field that affects the payment in that key.

## Business rules

Prices, kit table, order limits and input validation live in `lib/pedido.ts` and `lib/validacao.ts`, shared by client and server. Change them there only.

Quantities are summed across the cart by type before volume tiers apply. For `surpresa`, `quantidade` counts kits; for `personalizado`, buttons. Delivery orders, carts above `LIMITE_AUTOMATICO` buttons, or `ACEITANDO_PEDIDOS_AUTOMATICOS = false` switch the UI to quote mode (WhatsApp only). The server enforces the last two; delivery type is never sent to it.

## Styling

Tailwind **v3** (`tailwind.config.ts`, `@tailwind` directives in `app/global.css`, `tailwindcss` plugin in `postcss.config.mjs`). `@tailwindcss/postcss` v4 is listed in `package.json` but unused, so don't use v4 syntax. Brand colors are `brandRed`, `brandGreen`, `brandCream`, `brandBlack`. Tailwind does not scan `lib/`, so keep class names under `app/`.
