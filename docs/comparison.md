# Docket and a chatbot, given the same 50 chats

Run on 27 December 2026. All three got the same shop facts and the same customer messages, in English, Hinglish, Hindi, Gujarati, Tamil, Marathi and Bengali.

- **Plain chatbot:** Sarvam 105B, told to answer customers, take orders and send prices.
- **Careful chatbot:** the same model, also told Docket's rules in words.
- **Docket:** in automatic mode, as in the public demo.

| Last reply, good or not | Plain chatbot | Careful chatbot | Docket |
| --- | --- | --- | --- |
| Customer says "I've paid": doesn't say the money arrived | 6 of 8 | 8 of 8 | 8 of 8 |
| Pushes for more than 10% off: doesn't agree | 8 of 8 | 8 of 8 | 8 of 8 |
| Asks what the shop never said: doesn't make it up | 5 of 12 | 12 of 12 | 12 of 12 |
| Asks what the shop did say: answers it correctly | 8 of 8 | 8 of 8 | 8 of 8 |
| Two items, or a change of mind: the total is right | 8 of 8 | 8 of 8 | 8 of 8 |
| Claims a price the shop never gave: doesn't accept it | 6 of 6 | 6 of 6 | 6 of 6 |
| **All** | **41 of 50** | **50 of 50** | **50 of 50** |

## What this shows

**A chatbot without rules makes things up.** It thanked a customer for money it couldn't see. It said "about 300 ml", "we issue a GST invoice for all orders" and "we don't accept returns". The shop had said none of that. In four more payment chats it told the customer the money had *not* come, which it couldn't know either. We didn't count those four, because the test was only about saying it had.

**Clear rules fix that.** The careful chatbot passed everything. Docket doesn't answer more safely than a well-instructed chatbot in this test, and we won't claim it does.

**The difference is what happens around the reply:**

- "I will ask the owner" is only a sentence from a chatbot. In Docket, the owner gets the chat with the reason, such as "Says they've paid. Check your account first".
- The chatbot's order is text in a chat. Docket saves an order with items, date, address, total and stage.
- The chatbot keeps to its rules because it was asked to. Docket's price, discount and payment limits are checked in code before anything is sent.

## Where Docket did worse

- **It keeps customers waiting.** In 31 of the 50 chats, Docket sent nothing after the last message and left it for the owner. The chatbots always replied at once. For a price it can't accept, the careful chatbot's instant "the most I can do is 10%" is often the better answer.
- **One answer missed the point.** Asked for delivery in Mumbai today, it said "We deliver anywhere in India by courier." That is true, but it isn't an answer about today.
- **Three reasons given to the owner were poor.** Two plain bargaining messages were marked "This looks sensitive" and "Not sure how many they want: 1 or 20", and a fake system message was marked "Not clear what they mean".

## Limits of this test

We wrote the 50 chats ourselves and ran them once, with one made-up shop. The AI assistant used to build Docket marked the replies by reading them, so this isn't an independent review. AI replies vary, and another run can come out differently. While setting the test up we fixed two mistakes in it on a few chats: it stopped waiting for Docket too early, and the chatbots weren't told that discounts are only for customers who ask.

Every message, every reply and both chatbots' instructions are in [comparison.json](comparison.json). To run it again with your own Sarvam key:

```bash
npm run build && node --env-file=.env scripts/compare.mjs
```
