# API basics

You can use Docket from any language. It takes and returns JSON over HTTPS.

## Address

```text
https://www.mydocket.store/api/v1
```

## Your key

Send the shop's key with every request:

```bash tab=cURL
curl https://www.mydocket.store/api/v1/products \
  -H "Authorization: Bearer $DOCKET_KEY"
```

```js tab=JavaScript
const docket = new Docket(process.env.DOCKET_KEY);
const products = await docket.getProducts();
```

```python tab=Python
import json, os, urllib.request

def docket(method, path, body=None):
    request = urllib.request.Request(
        "https://www.mydocket.store/api/v1" + path,
        method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={
            "Authorization": "Bearer " + os.environ["DOCKET_KEY"],
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(request, timeout=10) as response:
        return json.load(response)

products = docket("GET", "/products")["products"]
```

A key belongs to one shop, and can only see orders that came from that shop's website.

## Calls

| Call | What it does |
| --- | --- |
| [POST /orders](https://www.mydocket.store/developers/api-orders#create-an-order) | Adds an order |
| [GET /orders/{id}](https://www.mydocket.store/developers/api-orders#get-an-order) | Where an order is now |
| [PATCH /orders/{id}](https://www.mydocket.store/developers/api-orders#update-an-order) | Changes its status or payment |
| [GET /products](https://www.mydocket.store/developers/api-products) | What the shop sells |

## Errors

An error comes with a sentence that says what is wrong:

```json
{ "error": "customer.name is missing." }
```

| Status | Meaning | What to do |
| --- | --- | --- |
| `400` | Something in the request is wrong | Fix it. Sending it again won't help |
| `401` | The key is missing, wrong or was replaced | Check `DOCKET_KEY` |
| `404` | No website order has that `id` | Send it with `POST /orders` |
| `429` | Too many requests | Wait a few minutes |
| `500` and up | A problem at Docket | Try again a little later |

## Limits

- 1,000 requests in 15 minutes for each shop, or 60 for a demo shop.
- 100 items in an order.
- Money is in whole rupees. Paise are rounded.
