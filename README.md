# Docket

Docket turns WhatsApp chats into orders for small custom-order shops in India: T-shirts, cakes, mugs, gifts.

Customers send long voice notes, photos and half-finished sentences in many languages. Docket reads them, asks for what is missing, prices the order from the shop's own costs, answers questions and confirms the order. It stops and asks the owner when money rules, feelings or anything sensitive is involved.

**Try it without a login:** open `/demo` and press **Start the demo**. You write as the customer, by text, voice or photo, and see the shop's side next to it.

## What it does

- **Inbox** on Meta's official WhatsApp Cloud API: read and reply, with sent, delivered and read ticks, the 24-hour reply window, and approved templates after it.
- **Photos, voice notes and files** open in the chat. Docket keeps its own copy of files up to 5 MB, because Meta deletes them after 7 days.
- **Order details from the chat**: product, quantity, sizes, date, budget and address.
- **Three modes**, chosen by the owner:

  | | Copilot | Semi-auto | Autopilot |
  | --- | --- | --- | --- |
  | Fill in orders, draft replies | Automatic | Automatic | Automatic |
  | Ask for details, answer questions | You tap | Automatic | Automatic |
  | Send quotes, confirm orders | You tap | You tap | Within your rules |
  | Complaints, refunds, payment claims, cards or IDs, unclear messages | You | You | You |

- **Voice notes both ways**: a customer who sends a voice note gets the reply in writing and as a voice note. The owner can turn this off.
- **Catalogue from a price list**: take a photo of a printed list or upload a PDF, check the items, and add what each one costs you.
- **Dictation** for the owner's replies and shop notes.
- **Quotes from the shop's catalogue** with costs, margin floor, discount limit, preparation time and an approval limit. The customer can approve in the chat or on a private link that never shows costs.
- **Payments**: a customer saying "paid" never marks an order paid. Only the owner can.
- **Tasks** counted back from the delivery date once an order is confirmed.
- **Ask Docket**: questions like "which payments are pending?", answered from look-ups that our code counts.
- **Pause or take over** any chat, and a history of who did what: Docket, the owner or the customer.
- **Live demo**: each visitor gets a private sample shop that runs the same code and the same AI. It never touches WhatsApp, has limits on messages and AI use, closes after 24 hours, and is deleted when a later visitor starts a demo.
- **Home and Orders** screens: who is waiting, what is due, and every order by stage.

## How it uses Sarvam AI

| Sarvam product | Used for | Code |
| --- | --- | --- |
| **Saaras** (`saaras:v4`) | Writes out voice notes in the language they were spoken in. Longer notes are split without re-encoding, because the instant API takes 30 seconds at a time | `src/server/sarvam.ts`, `src/server/ogg.ts` |
| **Sarvam 105B** (`sarvam-105b`) | Reads the chat and fills in the order, matches it to the catalogue, answers questions from the shop's notes, and picks look-ups for Ask Docket | `src/server/order-prompt.ts`, `src/server/ask.ts` |
| **Sarvam Prism** (`sarvam-prism`) | Tells what kind of message it is, how much it needs a person, and whether the customer has given each thing an item needs | `src/server/order-prompt.ts` |
| **Mayura** (`mayura:v1`) | Translates replies, in the customer's script or in English letters | `src/server/sarvam.ts` |
| **Bulbul** (`bulbul:v4-flash`) | Answers a voice note with a voice note in the customer's language, after the written reply | `src/server/voice.ts` |
| **Document AI** (Extract) | Reads a photo or PDF of a price list into catalogue items for the owner to check | `src/server/sarvam.ts`, `src/components/app/PriceList.tsx` |
| **Dictate** (`/v2/dictate`) | The owner speaks a reply or shop notes instead of typing. It knows the shop's item names | `src/app/api/dictate/route.ts` |
| **Token Factory** | Serves every Sarvam 105B request, through its Chat Completions API (`/v2/chat/completions`), including strict JSON output and tool calls | `src/server/sarvam.ts`, `src/server/ask.ts` |

Docket also uses Sarvam's language identification, to tell Hindi from Marathi before reading a reply out.

The owner stays in charge:

- AI help is off until the owner turns it on.
- AI reads and words things. Plain code decides whether to act, and works out every price, discount and margin: `src/lib/desk.ts`.
- Figures and dates in quotes are never passed through translation, so AI can't change them. The written reply always goes before the voice note, so prices and payment details are in writing.
- Answers to questions may only contain numbers that are in the shop's notes or price list. Otherwise the owner is asked.
- Messages with card numbers, Aadhaar, PAN or one-time codes are not sent to AI.
- Just before sending, Docket checks again that nobody has replied and nothing has changed.
- Customer names and phone numbers from WhatsApp are not sent to Sarvam. The words of the chat and the voice notes are, and so are the owner's questions in Ask Docket, dictated clips and price lists.

## Run it

You need Node.js 24, a [Sarvam API key](https://indus.sarvam.ai/key-management) and a [Meta app](https://developers.facebook.com/apps) with WhatsApp.

1. `npm install`
2. Copy `.env.example` to `.env` and fill it in. Leave `DATABASE_URL` empty to use a local file.
3. `npm run build`, then `npm start`
4. Open `http://localhost:3000/setup` and enter your setup code, your phone number ID and your WhatsApp Business Account ID.
5. In Meta's WhatsApp webhook settings, enter `https://YOUR-ADDRESS/api/webhooks/whatsapp` and your verify token, then subscribe to **messages**. Meta needs a public https address, so use a deployed copy or a tunnel.
6. Open **Shop**, add your items, prices and rules, and choose a mode. Start with Copilot.

### Put it online

Import the repository in Vercel, add the variables from `.env.example`, set `DATABASE_URL` to a Postgres database (Neon works), and deploy. The tables are created on first use.

## Check it

```bash
npm run build && npm test
```

Runs 53 end-to-end checks against fake Meta and Sarvam servers, without touching real accounts.

```bash
node scripts/check-rules.mjs
```

Tries over 340,000 combinations of mode, message, price and stage, to show that Docket never sends something the rules don't allow.

```bash
node --env-file=.env scripts/check-ai.mjs
node --env-file=.env scripts/check-desk.mjs
```

Measure how well Sarvam reads made-up chats in English, Hindi, Hinglish, Gujarati, Marathi and Tamil, matches them to a catalogue and answers questions. They use your real key and a little credit.

## Built with

Next.js, React, Tailwind CSS, PostgreSQL or SQLite, the WhatsApp Cloud API and Sarvam AI.
