# Set up with AI

Claude Code and other coding assistants can connect a website for you. Open the website's project in the assistant and paste the prompt below.

## The prompt

```text title=Prompt
Connect this website to Docket. Read https://www.mydocket.store/developers.md first and follow it exactly.

1. Find where an order becomes final (paid, or placed for cash on delivery), every place its status changes, and what statuses it uses.
2. Download https://www.mydocket.store/docket.mjs into the server code. Read the key from DOCKET_KEY. If DOCKET_KEY isn't set, do nothing at all.
3. Send each final order with createOrder, and each later change with updateOrder. Do it after the response, and never let a Docket problem break checkout.
4. Add a POST route with docket.webhook that saves new statuses and lists older orders.
5. Don't change anything else: payments, emails, prices and pages stay as they are. Ask me before any change a customer would notice, and show me how the statuses match up.
```

## What you still do yourself

The assistant can't open the shop's Docket account, so two steps are yours:

1. **Make the key** in Docket, under **Rules & automation**, then **Website orders**. Save it as `DOCKET_KEY` in your hosting settings. Don't paste it into the chat.
2. **Connect the website** in the same place, once it is online, and place a test order.

## Check its work

- The key is read from `DOCKET_KEY`, and isn't written in the code.
- `createOrder` runs only for final orders, not when checkout starts.
- A failure in Docket is caught and logged, and the sale still goes through.
- Prices are in rupees. Many payment providers use paise, so look for a missing `/ 100`.
- Emails and payments weren't touched.

## Plain text for assistants

These docs are also available as Markdown, which assistants read more easily:

| Address | What it holds |
| --- | --- |
| [/developers.md](https://www.mydocket.store/developers.md) | All the docs in one file |
| [/llms.txt](https://www.mydocket.store/llms.txt) | A short list of every page |
| `/developers/quickstart.md` | Any single page: add `.md` to its address |
