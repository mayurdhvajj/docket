# Personal details

Gift shops collect private things: who a present is for, a message on the card. Docket shows these to the owner, and to the customer who wrote them, and to nobody else.

## Where to put them

Send what the customer typed in as `personal`, with the question as the name:

```js
items: [
  {
    name: "Gift box",
    options: "Large", // not private
    personal: { "Who's it for": "Maa", "Message on the card": "Happy birthday!" },
  },
],
```

## Who can see them

- **The owner** sees them on the order, and can ask Docket's AI about them.
- **A customer on WhatsApp** hears about an order only after Docket has matched it to them.

## How a customer is matched

Docket checks this in code, before any AI sees the order. One of these must be true:

| The customer | Enough? |
| --- | --- |
| Writes from the phone number on the order | Yes |
| Gives the order number and its phone or email | Yes |
| Gives a random order number, such as a UUID, or its first 8 characters | Yes, nobody can guess it |
| Gives a short order number, such as `WEB-1042`, and nothing else | No |
| Gives only a phone number or an email | No, other people may know those |

## When it's a surprise

> [!WARNING]
> If the buyer and the person receiving the gift are different, put the buyer's phone in `customer.phone` and the receiver's in `address`. Otherwise the receiver could ask Docket about their own surprise.

If your checkout asks for just one phone number and it may be the receiver's, leave `customer.phone` out and send `customer.email`.

## Tell your customers

Order details go to Docket, and to its AI provider when they're needed to answer a question. Say so in your website's privacy policy. [Docket's privacy policy](https://www.mydocket.store/privacy) lists what is kept and for how long.
