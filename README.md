# EV WhatsApp MVP

This is a starter MVP for your EV charging WhatsApp business workflow.

It includes:

- WhatsApp Cloud API webhook verification and inbound message handling.
- Local mock WhatsApp mode for development.
- Rule-based lead flow: car → postcode → OpenChargeMap station lookup.
- Existing customer detection by phone number.
- Basic admin inbox for viewing conversations and sending manual replies.
- PostgreSQL + Prisma schema for customers, conversations, messages, offers, station searches, payments, and charging sessions.
- OpenChargeMap and Postcodes.io integration.

## 1. Requirements

Install these first:

- Node.js 20+
- Docker Desktop, or any local PostgreSQL server
- VS Code

## 2. Setup

```bash
cp .env.example .env
npm install
```

Start PostgreSQL locally:

```bash
docker compose up -d
```

Push database schema and seed demo data:

```bash
npm run db:push
npm run db:seed
```

Start the app:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
http://localhost:3000/admin
```

## 3. Environment Variables

For local development, keep:

```env
MOCK_WHATSAPP="true"
```

This means outbound WhatsApp messages will be logged in the terminal instead of sent to real customers.

Add your OpenChargeMap API key:

```env
OPENCHARGEMAP_API_KEY="your_key_here"
```

For live WhatsApp later, set:

```env
MOCK_WHATSAPP="false"
WHATSAPP_VERIFY_TOKEN="your_custom_verify_token"
WHATSAPP_ACCESS_TOKEN="your_meta_whatsapp_token"
WHATSAPP_PHONE_NUMBER_ID="your_phone_number_id"
WHATSAPP_GRAPH_VERSION="v21.0"
```

## 4. Test Station Lookup API Locally

```bash
curl -X POST http://localhost:3000/api/stations/search \
  -H "Content-Type: application/json" \
  -d '{"car":"Kia EV6","postcode":"DH3 2SJ"}'
```

Tesla example:

```bash
curl -X POST http://localhost:3000/api/stations/search \
  -H "Content-Type: application/json" \
  -d '{"car":"Tesla Model 3","postcode":"SW1A 1AA"}'
```

## 5. Test WhatsApp Webhook Locally Without Meta

Because `MOCK_WHATSAPP=true`, this will process the inbound message and log the outbound reply.

### First message

```bash
curl -X POST http://localhost:3000/api/webhooks/whatsapp \
  -H "Content-Type: application/json" \
  -d '{
    "object":"whatsapp_business_account",
    "entry":[{
      "changes":[{
        "field":"messages",
        "value":{
          "contacts":[{"profile":{"name":"Test Lead"},"wa_id":"447111111111"}],
          "messages":[{
            "from":"447111111111",
            "id":"wamid.test1",
            "timestamp":"1730000000",
            "type":"text",
            "text":{"body":"Hi"}
          }]
        }
      }]
    }]
  }'
```

The bot should ask for the car.

### Send car

```bash
curl -X POST http://localhost:3000/api/webhooks/whatsapp \
  -H "Content-Type: application/json" \
  -d '{
    "object":"whatsapp_business_account",
    "entry":[{
      "changes":[{
        "field":"messages",
        "value":{
          "contacts":[{"profile":{"name":"Test Lead"},"wa_id":"447111111111"}],
          "messages":[{
            "from":"447111111111",
            "id":"wamid.test2",
            "timestamp":"1730000001",
            "type":"text",
            "text":{"body":"Kia"}
          }]
        }
      }]
    }]
  }'
```

The bot should ask for postcode.

### Send postcode

```bash
curl -X POST http://localhost:3000/api/webhooks/whatsapp \
  -H "Content-Type: application/json" \
  -d '{
    "object":"whatsapp_business_account",
    "entry":[{
      "changes":[{
        "field":"messages",
        "value":{
          "contacts":[{"profile":{"name":"Test Lead"},"wa_id":"447111111111"}],
          "messages":[{
            "from":"447111111111",
            "id":"wamid.test3",
            "timestamp":"1730000002",
            "type":"text",
            "text":{"body":"DH3 2SJ"}
          }]
        }
      }]
    }]
  }'
```

The bot should run OpenChargeMap lookup and log a station response.

## 6. Existing Customer Test

The seed creates this existing customer:

```text
Phone: 447000000000
```

If that phone messages, the bot will not ask car/postcode. It will mark the conversation as human required.

## 7. WhatsApp Cloud API Webhook Later

When you move toward live testing:

1. Deploy this app to a public HTTPS URL.
2. Add `/api/webhooks/whatsapp` as your callback URL in Meta.
3. Use the same `WHATSAPP_VERIFY_TOKEN` in `.env` and Meta.
4. Set `MOCK_WHATSAPP=false`.
5. Add your access token and phone number ID.
6. Test with a non-customer phone first.

## 8. Current MVP Limitations

This is a starter, not the final product. Still needed before production:

- Admin authentication.
- Proper role-based access.
- Message retry queue.
- Better error monitoring.
- Station search caching.
- WhatsApp media download for payment screenshots.
- WhatsApp template support outside the 24-hour customer service window.
- Production database backups.
- Proper deployment environment and secrets.
- Human assignment and notifications.

## 9. Suggested Next Codex Tasks

Give Codex small tasks like:

```text
Add admin authentication to protect /admin.
```

```text
Add a customer edit page and allow marking a lead as existing customer.
```

```text
Add station search caching by car route + postcode for 30 minutes.
```

```text
Add WhatsApp image handling and save payment screenshots.
```

```text
Add tests for src/lib/bot/engine.ts.
```
