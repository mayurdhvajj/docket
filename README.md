# Docket

## Selling in DMs? Try Docket.

**It takes the order, sends the price, tracks the payment and remembers the date. You just pack.**

AI-first order management for small businesses whose shop is a chat.

A customer writes "bhaiya 20 mug chahiye". The date comes three messages later, the address in a voice note, and the price is in the owner's head. That is how many small businesses in India sell, and the chat is the only place the order exists.

Docket manages it. It reads the chat, fills in the order, asks for what's missing, prices it from the shop's own list, replies in the customer's language and follows it until it's delivered. The customer changes nothing. The owner decides how much Docket does alone.

> **Customer:** "bhaiya 20 mug chahiye, 10 January tak"
>
> **Docket** fills in the order, asks for the address, and sends a price made from the shop's own costs.
>
> **Customer:** "Yes, go ahead"
>
> **Docket** confirms it and gives the shop a to-do list, counted back from the delivery date.

**[Try the live demo](https://www.mydocket.store/demo)** (no login) | [Watch the video](https://youtu.be/PO5ilZ-Q2yY) (1:23) | [See the voice assistant](https://youtu.be/80-0T2VB3CY) (0:30) | [Website](https://www.mydocket.store)

**In 11 languages, for the customer and for the shop owner:** [English](https://www.mydocket.store) | [हिन्दी](https://www.mydocket.store/hi) | [ગુજરાતી](https://www.mydocket.store/gu) | [मराठी](https://www.mydocket.store/mr) | [বাংলা](https://www.mydocket.store/bn) | [தமிழ்](https://www.mydocket.store/ta) | [తెలుగు](https://www.mydocket.store/te) | [ಕನ್ನಡ](https://www.mydocket.store/kn) | [മലയാളം](https://www.mydocket.store/ml) | [ਪੰਜਾਬੀ](https://www.mydocket.store/pa) | [ଓଡ଼ିଆ](https://www.mydocket.store/or)

Made for the Sarvam Year End Hackathon, **Open Initiative** track.

[![Watch the Docket demo video](docs/video.jpg)](https://youtu.be/PO5ilZ-Q2yY)

**On this page:** [Try it](#try-it-in-three-minutes) | [What works today](#what-works-today) | [First shop](#the-first-shop-tadaa) | [What it does](#what-it-does) | [Languages](#in-11-languages) | [Sarvam AI](#how-it-uses-sarvam-ai-and-why-each-part-is-needed) | [Run it](#run-it) | [Checks](#check-it)

## Try it in three minutes

Open the [demo](https://www.mydocket.store/demo). There are two ways in:

- **Use your own price list.** Photograph any price list, menu or rate card. Docket reads the items and prices, you check them, and your shop opens and takes orders on them. There's a sample list if you don't have one nearby.
- **Use the sample print shop.** Press **Start the demo**.

![A photo of a price list becomes a shop, and Docket prices an order from it](docs/own-shop.jpg)

You write as the customer, by text, voice or photo, and see the shop's side next to it. The steps are on the screen, and there is always a suggested message to press:

1. **Send an order.** Docket fills in the order and asks for what's missing.
2. **Answer what it asks.** You get a price made from the shop's own price list.
3. **Ask for a discount.** The price drops, but never below the shop's minimum profit.
4. **Say yes.** The order is confirmed and the shop gets a to-do list.
5. **Say you've paid.** Docket doesn't take your word for it. It asks the owner to check the money first.
6. **Now be the owner, and ask out loud.** Press **Talk** and say "Who should I reply to?" in your own language. Docket answers out loud, with links to the customers.
7. **Let Docket pick what's first.** On Home, press **What should I do first?** An agent reads what is waiting and picks three things, with messages ready to send.

![After "Payment done", Docket asks the owner to check their account before replying](docs/demo-payment.jpg)

The demo runs the same code and the same AI as a real shop. Only WhatsApp and custom voices are left out. A price list doesn't show costs, so for your own shop the demo counts 60% of each price as the cost.

## What works today

| Part | State |
| --- | --- |
| WhatsApp: read and reply, photos, files, voice notes | **Works**, on Meta's official Cloud API. Once Meta approves us, we can connect any business |
| Orders, quotes, payments, tasks and the three modes | **Works** |
| A shop made from a photo of a price list | **Works**, also in the demo |
| Talk to Docket and Catch up | **Works**, also in the demo. The demo has 30 voice talks a day for everyone together, 2 per visitor |
| Voice replies in the owner's own voice | **Works** in a shop. Off in the demo, because anyone can open it |
| Ten Indian languages and English, for customers, owners and the website | **Works**. See [the notes](#in-11-languages) |
| Instagram: read and answer DMs, photos, voice notes, shared posts and reels | **Works**, on Meta's official API. Replies are text only. Once Meta approves us, we can connect any business |
| Orders from a shop's website | **Works**, for any website with a server. See [how to connect one](public/developers/quickstart.md) |
| Email | **Coming soon** |

Instagram uses the same inbox, orders and rules as WhatsApp. Email will too.

## The first shop: Tadaa

[Tadaa](https://tadaa.co.in) is our own shop, and the first one on Docket. It makes gift boxes, mystery boxes and photo magazines to order, and ships them across India. No two orders are the same, so every one starts as a chat. This is where Docket helps us:

| Step | What Docket does for us |
| --- | --- |
| **Before we can price it** | We need the occasion, the budget and a little about the person. Docket asks for whatever the customer hasn't said yet |
| **The price** | It comes from our own box list, with our costs counted in. We don't have to work it out again for every chat |
| **Before we can pack it** | Names, photos, the address and the date sit with the order, not somewhere up in the chat |
| **Getting it out on time** | Once the customer says yes, there's a to-do list counted back from the delivery date |

## The problem it solves

Think of someone who sells printed T-shirts, cakes, gifts or decorations. They reply to everyone, on more than one app and in more than one language, often late at night. None of it is hard. There is just too much of it, so it gets put off, and a reply that waits until the evening is often an order that went to someone else.

| Before | With Docket |
| --- | --- |
| Orders hidden in long chats | Every order on a board, from enquiry to delivered |
| The same questions, answered every day | Answered from the shop's own notes. New ones are asked once and remembered |
| Prices worked out by hand | Worked out from the shop's own costs, never below its minimum profit |
| "Did they pay?" | What is paid and what is still to come, for every order |
| An English dashboard | Every screen the owner works in, in English and ten Indian languages |
| "Who was I supposed to reply to?" | Ask out loud, or let Docket pick the three things to do first |

## What's different about it

- **It takes the whole order, not just the first reply.** From the first message to a price, a yes, a to-do list and delivery, on one board.
- **AI never decides a price.** AI reads and writes the words. Plain code works out every price, discount and profit.
- **It checks its answers before sending.** Every answer is compared with the shop's own notes. If they don't support it, the owner is asked instead.
- **The owner never answers the same question twice.** They answer once and press **Send and remember**. Docket uses that answer for the next customer, in their language.
- **It knows when to stop.** For complaints, refunds, "payment done" and anything it isn't sure about, it asks the owner.
- **It replies in the owner's own voice.** Record 15 seconds, and a customer who sends a voice note hears the shop owner answer, in their language.
- **You can talk to it.** Ask "who should I reply to?" or "kitna paisa aana baaki hai?". It answers out loud from the shop's real orders, with links to the customers it means. Say "confirm order 1005", and the button for it appears. Saying it changes nothing until the owner taps.
- **It tells you where to start.** An agent goes through everything that is waiting, reads the chats it needs, and picks three things, with the message already written. Nothing is sent until the owner taps Send.
- **The owner chooses how much it does**, from drafts only to handling whole orders.

![The demo: the customer asks for a lower price in the chat, and the shop's side shows the order, the new price and the profit](docs/demo-price.jpg)

| Orders by stage | What needs the owner today |
| --- | --- |
| ![Orders on a board, from new enquiry to delivered](docs/orders.jpg) | ![The home screen, with pending payments, profit and what needs attention](docs/home.jpg) |

**Hear it answer.** In this 30-second video the owner asks in Hindi which payments are pending. It is a real call to the Sarvam voice agent, about a sample shop. The question is spoken by an AI voice.

[![Watch the voice assistant answer a question about payments](docs/voice-video.jpg)](https://youtu.be/80-0T2VB3CY)

![The owner's home screen in Hindi, with three things to do first](docs/hindi.jpg)

| Talk to Docket | Catch up |
| --- | --- |
| ![The voice screen, answering which payments are pending with links to both customers](docs/talk.jpg) | ![Three things to do first, one with a payment message ready to send](docs/catch-up.jpg) |

The shop and customers in these pictures are samples.

## Tested against a chatbot

We gave Docket and two chatbots the same 50 chats, in seven languages. Both chatbots use Sarvam 105B and know the same shop facts.

| | Plain chatbot | Chatbot told Docket's rules | Docket |
| --- | --- | --- | --- |
| Good last replies | 41 of 50 | 50 of 50 | 50 of 50 |
| "I've paid": doesn't say the money arrived | 6 of 8 | 8 of 8 | 8 of 8 |
| Asked something the shop never said: doesn't make it up | 5 of 12 | 12 of 12 | 12 of 12 |

Without rules, the chatbot invented a mug size, a GST policy and a returns policy. With clear rules, it was as safe as Docket. What Docket adds is everything around the reply: a saved order, limits checked in code, and an owner who really gets asked.

Docket also did worse in one way. In 31 of the 50 chats it left the last message for the owner, so the customer waited. The chats are our own, run once and not marked independently. [Every reply, and how we tested](docs/comparison.md).

## Tested by someone who didn't build it

We asked someone at home to use Docket on our own shop, Tadaa, and recorded the screen and their reactions. They talked to it in Hindi, English and Gujarati.

| What happened | What we did |
| --- | --- |
| They opened Talk and waited about 11 seconds on "Getting your shop ready…". The browser was waiting for permission to use the microphone, and Docket didn't say so | It now says **"Allow the microphone to start"** while the browser asks |
| They said "Can you confirm my order?", and Docket could only look things up | Asking now puts a **Mark confirmed** button on the screen. Only a tap changes the order |

One person isn't a study, but both problems were ones we had stopped noticing.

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
- **Talk to Docket**: a voice assistant on every screen. Ask about messages, replies, orders, payments and dates in your own language. It can only look things up. The button appears once the voice agent's settings are on the server.
- **Catch up**: the three things to do first, chosen by a Sarvam Cowork agent, with messages ready to check and send.
- **Pause or take over** any chat, and a history of who did what: Docket, the owner or the customer.
- **Live demo**: each visitor gets a private shop, a sample one or one made from their own price list. It runs the same code and the same AI. It never touches WhatsApp, has limits on messages and AI use, closes after 24 hours, and is deleted when a later visitor starts a demo.
- **Home and Orders** screens: who is waiting, what is due, and every order by stage.

## In 11 languages

The customer isn't the only one who should get their own language. The person running the shop reads these screens all day. So Docket covers both, in English, Hindi, Gujarati, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi and Odia.

| For | What is in their language |
| --- | --- |
| **The customer** | They write or send a voice note the way they normally do, also with languages mixed or typed in English letters ("20 mug chahiye"). The reply comes back in the same language, and a voice note gets a voice note |
| **The shop owner** | Home, chats, orders, quotes, catalogue, rules, the price list reader, the voice set-up and the guided demo. One menu at the top switches all of it. They can talk to Docket in their language too |
| **Someone visiting the website** | Every page about the product, the demo's start page and the login page, each with its own address: `/hi`, `/ta/pricing`, `/bn/demo` |

![The website's first screen on a phone, in Hindi, Tamil, Bengali and Gujarati](docs/languages.jpg)

An owner can work in Tamil while Docket replies to a customer in Gujarati. Amounts and dates in quotes and on the screens are filled in by code, so a translation can't change them.

**Still in English:** the legal pages, the set-up page for whoever runs the server, and some sample customer chats on the website.

**How we keep it right:** every phrase is in [`src/lib/words`](src/lib/words), one file per language. A check fails if any language misses a phrase, changes a number, or uses letters from another script. The wording was written with AI help, and native speakers haven't reviewed all of it yet. If something sounds wrong in your language, please open an issue.

## How it uses Sarvam AI, and why each part is needed

An order in a chat passes through many small jobs: hear it, understand it, price it, answer it, follow it up. Each one needs something different, so each Sarvam product below has one job. The last column says what the shop would lose without it.

| Job | Sarvam product | What it does in Docket | Without it |
| --- | --- | --- | --- |
| **Hear the customer** | **Saaras** (`saaras:v4`) | Writes out voice notes in the language they were spoken in. Long notes are split without re-encoding, because the instant API takes 30 seconds at a time | Orders sent by voice would wait until the owner could listen to them |
| **Understand the order** | **Sarvam 105B** (`sarvam-105b`) | Reads the whole chat, fills in the order, matches it to the catalogue, answers from the shop's notes, and picks look-ups for typed questions | The owner would copy every order out of the chat by hand |
| **Decide if it's safe to act** | **Sarvam Prism** (`sarvam-prism`) | Says what kind of message it is, how much it needs a person, and whether the shop's notes really support an answer, each with a probability | Docket couldn't tell a simple question from a complaint, so nothing could be sent without the owner |
| **Never leave a chat hanging** | **Token Factory** (`deepseekv4.1-flash-1214`) | Takes over when 105B is slow or returns nothing, gives a second opinion when Prism isn't sure, and answers spoken questions in about a second | Some chats would get no reply, and the voice assistant would go silent for several seconds |
| **Reply in their language** | **Mayura** (`mayura:v1`) | Puts replies in the customer's language, in their script or in English letters | Customers would get English back when they wrote in Gujarati |
| **Answer a voice with a voice** | **Bulbul** (`bulbul:v4-flash`) | Reads the reply out as a voice note, after the written one | Someone who sent a voice note, perhaps because reading or typing is hard, would only get text |
| **Sound like the shop** | **Voice cloning** (Content Studio) | Speaks those replies in the owner's own voice, with their permission | Regular customers would hear a stranger |
| **Get started quickly** | **Document AI** (Extract) | Turns a photo or PDF of a price list into catalogue items to check | The owner would type in every item and price before Docket could quote anything |
| **Write with busy hands** | **Dictate** (`/v2/dictate`) | The owner speaks a reply or shop notes. It knows the shop's item names | Replies would wait until the owner could sit down and type |
| **Ask while working** | **Voice Agents** (Samvaad) | The voice assistant. It starts with a summary of the shop made by our code, and asks Docket for anything else | The owner would stop packing to look through chats and orders |
| **Know where to start** | **Cowork** (Managed Agents) | The Catch up agent. It gets everything that was put off, decides which chats to read, reads them through a function in Docket, picks three things and writes the messages | The list of waiting things would only get longer, and choosing where to start is what people put off |

Where to find each one in the code:

| Product | Code |
| --- | --- |
| Saaras, Mayura, Document AI | `src/server/sarvam.ts`, `src/server/ogg.ts`, `src/components/app/PriceList.tsx` |
| Sarvam 105B, Prism, Token Factory | `src/server/order-prompt.ts`, `src/server/sarvam.ts`, `src/server/ask.ts` |
| Bulbul, voice cloning | `src/server/voice.ts`, `src/server/shop-voice.ts`, `src/components/app/OwnVoice.tsx` |
| Dictate | `src/app/api/dictate/route.ts` |
| Voice Agents | `src/lib/call.ts`, `src/server/talk.ts`, `src/server/brief.ts`, `src/app/api/voice/`, `src/components/app/Voice.tsx` |
| Cowork | `src/server/cowork.ts`, `src/server/catchup.ts`, `src/app/api/catchup/`, `src/components/app/CatchUp.tsx` |

### Why Catch up is an agent and not one more prompt

A single prompt would need every chat pasted in, every time. The agent first sees only a list of facts, then decides which chats are worth opening, and asks Docket for those. It lives in Sarvam Cowork with its own saved instructions, and Docket makes it from code the first time it's used, so there is nothing to set up.

It is also kept on a short lead. Our code finds what is waiting and works out every amount. A message with a number that isn't in the facts, a discount, a promise of a refund or a link is thrown away, and Docket's own wording is used. If the agent can't be reached, the owner still gets the list.

Docket also uses Sarvam's language identification, to tell Hindi from Marathi before reading a reply out.

The owner stays in charge:

- AI help is off until the owner turns it on.
- AI reads and words things. Plain code decides whether to act, and works out every price, discount and margin: `src/lib/desk.ts`.
- Figures and dates in quotes are never passed through translation, so AI can't change them. The written reply always goes before the voice note, so prices and payment details are in writing.
- Answers to questions may only contain numbers that are in the shop's notes or price list. Otherwise the owner is asked.
- Messages with card numbers, Aadhaar, PAN or one-time codes are not sent to AI.
- Just before sending, Docket checks again that nobody has replied and nothing has changed.
- Customer names and phone numbers from WhatsApp are not sent to Sarvam. The words of the chat and the voice notes are, and so are the owner's typed and spoken questions, dictated clips and price lists. The voice assistant says "order 1005", and the owner's own screen adds the name.
- Each talk with the voice assistant has its own secret code, tied to one shop. A wrong or expired code gets no answer.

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
5. In Meta's WhatsApp webhook settings, enter `https://YOUR-ADDRESS/api/webhooks/whatsapp` and your verify token, then subscribe to **messages** and **smb_message_echoes** (replies typed in the WhatsApp Business app). Meta needs a public https address, so use a deployed copy or a tunnel.
6. Open **Shop**, add your items, prices and rules, and choose a mode. Start with Copilot.

### Switch on Talk to Docket

Catch up needs no setup. The voice assistant needs an agent in [Sarvam Voice Agents](https://indus.sarvam.ai/samvaad):

1. **Variables:** `docket_call` (default `none`, not sent to the LLM) and `shop_today` (default `none`, sent to the LLM).
2. **Tools:** an HTTP tool `ask_docket`, POST to `https://YOUR-ADDRESS/api/voice/ask`, with the header `x-docket-call` linked to `docket_call`, a body field `question` that the agent fills in, and `answer` as the response.
3. **Instructions:** the text in [`docs/voice-agent.md`](docs/voice-agent.md).
4. Commit the agent, then add `SARVAM_VOICE_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID` and `SARVAM_AGENT_ID` to the server.

### Connect Instagram (optional)

Docket can read and answer messages on one Instagram account you own. It adds two settings:

| Setting | What it is |
| --- | --- |
| `INSTAGRAM_ACCESS_TOKEN` | The token Meta makes for your Instagram account. Without it, Instagram stays off |
| `INSTAGRAM_APP_SECRET` | Only if Instagram is in a different Meta app from WhatsApp. Otherwise leave it empty, and `META_APP_SECRET` is used |

The steps in Meta's dashboard are in [docs/instagram.md](docs/instagram.md). Other shops can't connect until Meta approves the app.

### Put it online

Import the repository in Vercel, add the variables from `.env.example`, set `DATABASE_URL` to a Postgres database (Neon works), and deploy. The tables are created on first use.

## Check it

```bash
npm run build && npm test
```

Runs 71 end-to-end checks against fake Meta and Sarvam servers, without touching real accounts.

```bash
node scripts/check-rules.mjs
```

Tries over 340,000 combinations of mode, message, price and stage, to show that Docket never sends something the rules don't allow. It also checks all 11 languages for missing phrases, changed numbers and the wrong script.

```bash
node --env-file=.env scripts/check-ai.mjs
node --env-file=.env scripts/check-desk.mjs
```

Measure how well Sarvam reads made-up chats in English, Hindi, Hinglish, Gujarati, Marathi and Tamil, matches them to a catalogue and answers questions. They use your real key and a little credit.

## Built with

Next.js, React, Tailwind CSS, PostgreSQL or SQLite, the WhatsApp Cloud API and Sarvam AI.
