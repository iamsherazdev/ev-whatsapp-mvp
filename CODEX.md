# Codex Working Notes

This repository is an MVP starter for an EV charging WhatsApp operations system.

## Current MVP boundaries

Keep MVP 1 focused on:

1. WhatsApp webhook receive/reply.
2. Existing customer detection.
3. New lead flow: ask car → ask postcode → station lookup.
4. OpenChargeMap and Postcodes.io integration.
5. Basic admin inbox and manual reply.
6. Basic offers, station searches, messages, customers, charging sessions, and payments tables.

Do not build the full product in one pass. Add features module by module.

## Most important files

- `src/app/api/webhooks/whatsapp/route.ts` — WhatsApp webhook.
- `src/lib/bot/engine.ts` — rule-based conversation state machine.
- `src/lib/openchargemap.ts` — OpenChargeMap integration.
- `src/lib/postcodes.ts` — UK postcode lookup.
- `src/lib/whatsapp.ts` — WhatsApp Cloud API send/parse helpers.
- `prisma/schema.prisma` — database schema.
- `src/app/admin/*` — local admin inbox.

## Development rules

- Keep bot core rule-based and deterministic.
- Do not use AI for the required car/postcode/station flow.
- Existing customers must not be routed through new-lead sales flow.
- Never ask for passwords, OTP, Tesla login, card details, or bank login.
- Never claim live charger availability from OpenChargeMap.
- Always preserve human handoff for station start, payment screenshot, refund, and charger issues.

## Good Codex tasks

- Add authentication to `/admin`.
- Add customer edit form.
- Add conversation close/reopen buttons.
- Add payment screenshot handling.
- Add WhatsApp template sending outside the 24-hour window.
- Add tests for the conversation state machine.
- Add station search caching.
- Add Google Sheet import for existing customers.
