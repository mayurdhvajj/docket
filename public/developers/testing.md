# Test and go live

Try the whole connection on your own computer first, then check a few things before real customers use it.

## Without a Docket on your computer

Docket on the internet can't reach `localhost`. To test both directions, put a preview of your website online and connect that. Most hosts make a preview address for each branch.

A demo shop can make a key and receive orders, which is enough to test sending. It can't send changes to a website.

## With Docket on your computer

If you have Docket's code, run it with `DOCKET_LOCAL_SITES=1`, so it may send to `http://localhost`:

```bash title=Terminal
DOCKET_LOCAL_SITES=1 npm run dev
```

Then point the helper at it:

```js
const docket = new Docket(process.env.DOCKET_KEY, { url: "http://localhost:3000" });
```

## Before you go live

1. Place an order and see it in Docket with the right price, items and address.
2. Move it to each status in Docket, and see each one on your website.
3. Cancel an order on your website, and see it cancelled in Docket.
4. Take `DOCKET_KEY` away and place an order. The sale must still work.
5. Check that your emails still go out once each.
6. Search your website's browser code for `dk_`. There must be nothing.

## Changing the key

Press **Make a new key** in Docket, save it as `DOCKET_KEY` and put your website online again. The old key stops working at once, so do it at a quiet time. Orders placed in between can be added with [Bring in older orders](https://www.mydocket.store/developers/older-orders).
