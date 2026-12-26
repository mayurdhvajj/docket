# Messages from Docket

Docket sends your website a signed `POST` with a JSON body. The [helper](https://www.mydocket.store/developers/helper) handles all of this. Read on if you're using another language.

## Types of message

| `type` | When | Your answer |
| --- | --- | --- |
| `ping` | The owner presses **Connect** | `{}` |
| `order.updated` | An order changed in Docket | `{}`, or a status Docket doesn't know about |
| `orders.list` | The owner presses **Bring in older orders** | A page of orders |

Answer with a status from 200 to 299 and JSON. Docket waits 10 seconds, or 25 for `orders.list`. It doesn't follow redirects.

### order.updated

```json title=Docket sends
{
  "type": "order.updated",
  "order": {
    "id": "WEB-1042",
    "number": 1187,
    "status": "shipped",
    "total": 1499,
    "paid": 1499,
    "due": null
  },
  "was": "ready"
}
```

`was` is the status Docket thinks your website has. Answer `{}` once you've saved the new one. If the customer has cancelled and Docket doesn't know, answer `{ "status": "cancelled" }`.

### orders.list

```json title=Docket sends
{ "type": "orders.list", "cursor": null }
```

```json title=You answer
{
  "orders": [
    {
      "id": "WEB-0001",
      "customer": { "name": "Asha Patel" },
      "items": [{ "name": "Gift box" }],
      "total": 1499,
      "paid": true,
      "status": "delivered",
      "placed_at": "2026-11-02T10:30:00Z"
    }
  ],
  "next": "50"
}
```

Up to 100 orders, 4 MB in all. `next` comes back to you as `cursor`. Send `null` when there are no more.

## Check the signature

Every message has this header:

```text
docket-signature: t=1767000000,v1=5f2b8c...
```

1. **Make the secret:** the SHA-256 of your key, as lowercase hex text.
2. **Make the signature:** the HMAC-SHA256, in hex, of the time, a dot and the raw body, using that secret.
3. **Compare** it with `v1`, in constant time.
4. **Refuse** a message whose time is more than 5 minutes away from now.

```js tab=JavaScript
// Throws if it isn't from Docket
const event = await docket.readEvent(rawBody, signatureHeader);
```

```python tab=Python
import hashlib, hmac, json, os, re, time

def read_event(raw_body: bytes, header: str):
    match = re.fullmatch(r"t=(\d{1,12}),v1=([0-9a-f]{64})", header or "")
    if not match or abs(time.time() - int(match[1])) > 300:
        raise ValueError("Not from Docket")
    secret = hashlib.sha256(os.environ["DOCKET_KEY"].encode()).hexdigest()
    signed = match[1].encode() + b"." + raw_body
    expected = hmac.new(secret.encode(), signed, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, match[2]):
        raise ValueError("Not from Docket")
    return json.loads(raw_body)
```

> [!WARNING]
> Use the body exactly as it arrived. If your framework parses it and you turn it back into JSON, the signature won't match.
