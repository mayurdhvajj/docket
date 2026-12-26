# Troubleshooting

Find the message you see, and what to do about it.

## When you press Connect

| Message | Why | What to do |
| --- | --- | --- |
| Use the full address on your website, starting with https:// | It isn't a public `https` address | Enter the whole address, such as `https://example.com/api/docket` |
| Your website answered with status 401. | The key on your website isn't the one in Docket | Save the newest key as `DOCKET_KEY` and put the website online again |
| Your website answered with status 404. | There's no route at that address | Check the path, and that the new code is online |
| Your website answered with status 307 or 308. | The address redirects | Use the address it ends up at, often the one with `www` |
| Your website answered with status 405. | The route doesn't take `POST` | Export `POST`, not `GET` |
| Your website answered with status 500. | Your code failed | Look in your website's logs |
| Docket couldn't reach your website. | It is offline, or the name is wrong | Open the address in a browser |
| Your website took too long to answer. | No answer within 10 seconds | Do slow work after you answer |

## Orders don't appear in Docket

- **Is the key set where the website runs?** A key in `.env` on your computer isn't on your host. Most hosts need a new deployment before they see it.
- **Look for a `DocketError` in your logs.** Its message says which field is wrong.
- **Is the code reached?** Check that it runs after the payment is confirmed, and on every way an order can be paid.

Once it's fixed, press **Bring in older orders** to add the ones that were missed.

## Changes don't reach the website

- **Look under Website orders in Docket.** The reason the last change didn't arrive is shown there.
- **Is it the right address?** A preview address stops working when the preview is deleted.
- **Is the page showing an old copy?** If the order is right in your database but not on the page, the page is cached.

## The signature is always refused

- Something parsed the body before `readEvent` got it. In Express, put the route before `express.json()`.
- The key on the website is an older one.
- The server's clock is more than 5 minutes off.

## Prices are 100 times too high

Docket takes rupees. Razorpay and many databases use paise, so divide by 100.

## A price is wrong and the order is already sent

Sending it again doesn't change it. The owner can correct the order in Docket.

## Still stuck?

[Contact us](https://www.mydocket.store/contact) with the message you see, the time it happened and your order number. Never send us your key.
