# Products

Read what the shop sells, from its catalogue in Docket.

## List products

`GET /api/v1/products`

```bash tab=cURL
curl https://www.mydocket.store/api/v1/products \
  -H "Authorization: Bearer $DOCKET_KEY"
```

```js tab=JavaScript
const products = await docket.getProducts();
```

```python tab=Python
products = docket("GET", "/products")["products"]
```

```json title=Answer
{
  "products": [
    {
      "id": "0c4e2d2a-7f0b-4c55-9d0e-3f1f6f5f8a11",
      "name": "Printed T-shirt",
      "price": 249,
      "days": 4,
      "needs": "the logo and names"
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | text | Stays the same when the product is renamed |
| `name` | text | |
| `price` | number | Rupees for one |
| `days` | number | Days it takes to make |
| `needs` | text or null | What the customer has to send |

Only available products are listed. Costs and profit are never sent.
