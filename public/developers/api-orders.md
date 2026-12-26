# Orders

Add an order, see where it is, and change it.

## The order object

Every order call answers with this:

```json
{
  "order": {
    "id": "WEB-1042",
    "number": 1187,
    "status": "confirmed",
    "total": 1499,
    "paid": 1499,
    "due": "2027-01-20"
  }
}
```

| Field | Meaning |
| --- | --- |
| `id` | Your own order number |
| `number` | Docket's order number, which the owner sees |
| `status` | One of the [statuses](https://www.mydocket.store/developers/statuses) |
| `total` | Full price in rupees |
| `paid` | Rupees received so far |
| `due` | Delivery date, or `null` |

## Create an order

`POST /api/v1/orders`

Answers `201` for a new order. If that `id` was sent before, it changes nothing and answers `200` with the order as it is now.

```bash tab=cURL
curl https://www.mydocket.store/api/v1/orders \
  -H "Authorization: Bearer $DOCKET_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "WEB-1042",
    "customer": { "name": "Asha Patel", "phone": "+91 98765 43210" },
    "items": [{ "name": "Gift box", "quantity": 1 }],
    "total": 1499,
    "paid": true
  }'
```

```js tab=JavaScript
const order = await docket.createOrder({
  id: "WEB-1042",
  customer: { name: "Asha Patel", phone: "+91 98765 43210" },
  items: [{ name: "Gift box", quantity: 1 }],
  total: 1499,
  paid: true,
});
```

```python tab=Python
order = docket("POST", "/orders", {
    "id": "WEB-1042",
    "customer": {"name": "Asha Patel", "phone": "+91 98765 43210"},
    "items": [{"name": "Gift box", "quantity": 1}],
    "total": 1499,
    "paid": True,
})["order"]
```

The Python example uses the small `docket` function from [API basics](https://www.mydocket.store/developers/api#your-key).

### Order fields

| Field | Type | |
| --- | --- | --- |
| `id` | text or number | **Needed.** Your order number, up to 100 characters |
| `customer` | object | **Needed.** See below |
| `items` | list | **Needed.** 1 to 100 items. See below |
| `total` | number | **Needed.** The full price in rupees, more than 0 |
| `paid` | true, false or number | `true` for paid in full, or the rupees received. Nothing if left out |
| `due` | text | Delivery date, like `2027-01-20` |
| `address` | text | Up to 500 characters |
| `note` | text | Up to 1,000 characters |
| `status` | text | For older orders. Starts as `confirmed` |
| `placed_at` | text | For older orders, like `2026-12-20T10:30:00Z`. Now if left out |

### Customer fields

| Field | Type | |
| --- | --- | --- |
| `name` | text | **Needed** |
| `phone` | text | 8 to 15 digits with the country code. 10 digits are taken as Indian |
| `email` | text | |

Orders with the same phone are grouped as one customer. Without a phone, the email is used.

### Item fields

| Field | Type | |
| --- | --- | --- |
| `name` | text | **Needed.** Up to 200 characters |
| `quantity` | number | A whole number. 1 if left out |
| `options` | text | Size, colour and so on, up to 500 characters |
| `personal` | object | What the customer typed in, as `{ "question": "answer" }`. See [personal details](https://www.mydocket.store/developers/personal-details) |

## Get an order

`GET /api/v1/orders/{id}`

Use your own order number. If it can hold characters such as `/` or `#`, encode it first. The helper does that for you.

```bash tab=cURL
curl https://www.mydocket.store/api/v1/orders/WEB-1042 \
  -H "Authorization: Bearer $DOCKET_KEY"
```

```js tab=JavaScript
const order = await docket.getOrder("WEB-1042");
```

```python tab=Python
order = docket("GET", "/orders/WEB-1042")["order"]
```

## Update an order

`PATCH /api/v1/orders/{id}`

Send `status`, `paid` or both. Docket doesn't send this change back to your website.

```bash tab=cURL
curl -X PATCH https://www.mydocket.store/api/v1/orders/WEB-1042 \
  -H "Authorization: Bearer $DOCKET_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "status": "cancelled" }'
```

```js tab=JavaScript
const order = await docket.updateOrder("WEB-1042", { status: "cancelled" });
```

```python tab=Python
order = docket("PATCH", "/orders/WEB-1042", {"status": "cancelled"})["order"]
```

| Field | Type | |
| --- | --- | --- |
| `status` | text | Any [status](https://www.mydocket.store/developers/statuses) except `new` and `quoted` |
| `paid` | true, false or number | `true` for paid in full, or the rupees received in all |
