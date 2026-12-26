# Connect a website

Build a shop's website any way you like, and let the owner run its orders in Docket. Orders placed on the website appear in Docket. When the owner moves one to "Shipped" in Docket, the website shows "Shipped" too.

## How it works

Your website and Docket each keep their own copy of an order, and tell each other about changes.

| When this happens | This is sent |
| --- | --- |
| A customer places an order | Your website sends the order to Docket |
| A customer cancels, or you change an order on your side | Your website sends the new status to Docket |
| The owner moves an order in Docket, or enters a payment | Docket sends the order to your website |
| The owner presses **Bring in older orders** | Docket asks your website for its past orders |

Your checkout, payments, emails and pages stay yours. Docket only takes over what the owner does after an order comes in.

## What you need

- **A website with server code.** Next.js, Nuxt, SvelteKit, Express, Cloudflare Workers and Deno all work, and so does a server in any other language.
- **The shop's Docket account,** to make a key. Only the owner can do this.
- **A place your orders are saved,** such as a database.

> [!WARNING]
> The key must stay on your server. Anyone who has it can add and change the shop's orders. A website made only of static pages can't connect without adding a server function.

## Start here

- [Quickstart](https://www.mydocket.store/developers/quickstart): Connect a website in five steps.
- [Set up with AI](https://www.mydocket.store/developers/ai): Give Claude Code or another assistant one prompt.
- [Orders API](https://www.mydocket.store/developers/api-orders): Every field and call, for any language.
- [Troubleshooting](https://www.mydocket.store/developers/troubleshooting): What each message means and how to fix it.
