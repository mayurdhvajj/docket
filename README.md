# Docket

**From chat to checkout. The smarter way to manage orders.**

Docket turns WhatsApp chats into orders for small custom-order shops in India: T-shirts, cakes, mugs, gifts.

**[Try the live demo](https://www.mydocket.store/demo)** (no login) | [Watch the video](https://youtu.be/PO5ilZ-Q2yY) (1:23) | [Website](https://www.mydocket.store)

Made for the Sarvam Year End Hackathon, **Open Initiative** track.

[![Watch the Docket demo video](docs/video.jpg)](https://youtu.be/PO5ilZ-Q2yY)

![The demo: the customer asks for a lower price in the chat, and the shop's side shows the order, the new price and the profit](docs/demo-price.jpg)

## What shop owners put off

Replying to a long voice note. Working out a price. Chasing a missing address. Checking if the money came. Each is a small job, so it waits until the evening, and by then the customer may have gone elsewhere.

Docket does these jobs when the message arrives. It understands English and ten Indian languages: Hindi, Gujarati, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi and Odia, also when they are typed in English letters. It asks for what is missing, prices the order from the shop's own costs, answers questions and confirms the order. It stops and asks the owner when money rules, feelings or anything sensitive is involved.

## Try it in two minutes

Open the [demo](https://www.mydocket.store/demo) and press **Start the demo**. You write as the customer, by text, voice or photo, and see the shop's side next to it. The steps are shown on the screen, and there is always a suggested message to press:

1. **Send an order.** Docket fills in the order and asks for what's missing.
2. **Answer what it asks.** You get a price made from the shop's own price list.
3. **Ask for a discount.** The price drops, but never below the shop's minimum profit.
4. **Say yes.** The order is confirmed and the shop gets a to-do list.
5. **Say you've paid.** Docket doesn't take your word for it. It asks the owner to check the money first.

![After "Payment done", Docket asks the owner to check their account before replying](docs/demo-payment.jpg)

The demo runs the same code and the same AI as a real shop. Only WhatsApp and custom voices are left out.

## What's different about it

- **It replies in the owner's own voice.** Record 15 seconds, and a customer who sends a voice note hears the shop owner answer, in their language.
- **It checks its answers before sending.** Every answer is compared with the shop's own notes. If they don't support it, the owner is asked instead.
- **The owner never answers the same question twice.** When the notes don't cover something, the owner answers once and presses **Send and remember**. Docket uses that answer for the next customer, in their language.
- **AI never decides a price.** AI reads and writes the words. Plain code works out every price, discount and profit.
- **The owner chooses how much it does**, from drafts only to handling whole orders.

| Orders by stage | What needs the owner today |
| --- | --- |
| ![Orders on a board, from new enquiry to delivered](docs/orders.jpg) | ![The home screen, with pending payments, profit and what needs attention](docs/home.jpg) |

The shop and customers in these pictures are samples. WhatsApp works today. Instagram, email and website orders are planned.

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
- **Your own voice**: record 15 seconds, say you may use the voice, and voice replies are spoken in it, in any of the 11 languages. Removing a voice recorded in Docket also deletes it at Sarvam. The shop that runs the server can also pick a voice already saved in its Sarvam account.
- **Catalogue from a price list**: take a photo of a printed list or upload a PDF, check the items, and add what each one costs you.
- **Dictation** for the owner's replies and shop notes.
- **Quotes from the shop's catalogue** with costs, margin floor, discount limit, preparation time and an approval limit. The customer can approve in the chat or on a private link that never shows costs.
- **Payments**: a customer saying "paid" never marks an order paid. Only the owner can.
- **Tasks** counted back from the delivery date once an order is confirmed.
- **Ask Docket**: questions like "which payments are pending?", answered from look-ups that our code counts.
- **Talk to Docket**: ask the same questions out loud on a live call and hear the answer. It can only look things up. The button appears once the voice agent's settings are on the server.
- **Pause or take over** any chat, and a history of who did what: Docket, the owner or the customer.
- **Live demo**: each visitor gets a private sample shop that runs the same code and the same AI. It never touches WhatsApp, has limits on messages and AI use, closes after 24 hours, and is deleted when a later visitor starts a demo.
- **Home and Orders** screens: who is waiting, what is due, and every order by stage.

## How it uses Sarvam AI

| Sarvam product | Used for | Code |
| --- | --- | --- |
| **Saaras** (`saaras:v4`) | Writes out voice notes in the language they were spoken in. Longer notes are split without re-encoding, because the instant API takes 30 seconds at a time | `src/server/sarvam.ts`, `src/server/ogg.ts` |
| **Sarvam 105B** (`sarvam-105b`) | Reads the chat and fills in the order, matches it to the catalogue, answers questions from the shop's notes, and picks look-ups for Ask Docket | `src/server/order-prompt.ts`, `src/server/ask.ts` |
| **Sarvam Prism** (`sarvam-prism`) | Tells what kind of message it is, how much it needs a person, whether the customer has given each thing an item needs, and whether the shop's notes support an answer | `src/server/order-prompt.ts` |
| **Mayura** (`mayura:v1`) | Translates replies, in the customer's script or in English letters | `src/server/sarvam.ts` |
| **Bulbul** (`bulbul:v4-flash`) | Answers a voice note with a voice note in the customer's language, after the written reply | `src/server/voice.ts` |
| **Voice cloning** (Content Studio, `/voices/create` and `/voices/clone`) | Speaks voice replies in the shop owner's own voice. If it can't, Bulbul does | `src/server/shop-voice.ts`, `src/server/voice.ts`, `src/components/app/OwnVoice.tsx` |
| **Document AI** (Extract) | Reads a photo or PDF of a price list into catalogue items for the owner to check | `src/server/sarvam.ts`, `src/components/app/PriceList.tsx` |
| **Voice Agents** (Samvaad) | A live call with the shop owner. For every question the agent asks Docket, which looks it up in that shop's own orders | `src/lib/call.ts`, `src/server/talk.ts`, `src/app/api/voice/` |
| **Dictate** (`/v2/dictate`) | The owner speaks a reply or shop notes instead of typing. It knows the shop's item names | `src/app/api/dictate/route.ts` |
| **Token Factory** (`deepseekv4.1-flash-1214`) | An open model as a second reader. It takes over when Sarvam 105B is slow, busy or returns nothing, gives a second opinion when Prism isn't sure what a message means, and looks for an answer in the shop's notes before the owner is asked | `src/server/sarvam.ts`, `src/server/order-prompt.ts` |

Docket also uses Sarvam's language identification, to tell Hindi from Marathi before reading a reply out.

The owner stays in charge:

- AI help is off until the owner turns it on.
- AI reads and words things. Plain code decides whether to act, and works out every price, discount and margin: `src/lib/desk.ts`.
- Figures and dates in quotes are never passed through translation, so AI can't change them. The written reply always goes before the voice note, so prices and payment details are in writing.
- Answers to questions may only contain numbers that are in the shop's notes or price list. Otherwise the owner is asked.
- Messages with card numbers, Aadhaar, PAN or one-time codes are not sent to AI.
- Just before sending, Docket checks again that nobody has replied and nothing has changed.
- Customer names and phone numbers from WhatsApp are not sent to Sarvam. The words of the chat and the voice notes are, and so are the owner's questions in Ask Docket, calls with Docket, dictated clips and price lists.

### Why two readers

Sarvam 105B reads carefully, but now and then it spends all its room on thinking and returns nothing. Chats then waited for the owner. We put the same made-up chats through both models, and the open model answered every one, usually in under a second when it filled in an order. So Docket starts with 105B and brings in the second model after 6 seconds, or at once if 105B fails. An unclear second opinion never counts, and it can't confirm an order by itself.

### Checking answers before they're sent

A model once told a test customer "we don't offer COD" when the shop had never said so. Now Prism compares every answer with the shop's own notes, and one they don't support goes to the owner instead. In our examples, made-up answers scored 0.66 or less and supported ones 0.94 or more. The limit is 0.8. If the check itself fails, the owner is asked.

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

Runs 58 end-to-end checks against fake Meta and Sarvam servers, without touching real accounts.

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
