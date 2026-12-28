# The lively homepage

The homepage has two looks. **Lively** is the main one, at `/`. **Classic** is at `/classic` (and `/hi/classic` and so on). `/pricing`, `/faq` and the other section addresses open Lively at that section. The switch at the top of both pages keeps the choice in a cookie, `docket-look`, and `next.config.ts` sends people who picked Classic from `/` to `/classic`, and from `/pricing` to `/classic?at=pricing`. Search engines are pointed to Lively.

## The story

- **Love:** making and packing the thing.
- **Villain:** an order that arrives in pieces: "bhaiya 20 mug chahiye", then a date, then a voice note, then "last price?"
- **Turn:** someone writes it down.
- **New life:** you keep packing, and Docket asks you only what it has to.
- **One action:** try the live demo.
- **The living thing:** an order slip torn off a docket pad. It stands for *someone wrote it all down*.

The colours are a docket book's: yellow, pink and white copies, blue carbon paper, and the brown of a box.

| # | Headline | What happens |
| --- | --- | --- |
| 1 | Selling in DMs? Try Docket. (the same words as Classic) | The slip hangs in the air and fills itself in |
| 2 | It starts with one message. | One message, alone |
| 3 | Then it comes in pieces. | Messages pile up and the page heats up |
| 4 | Docket's got it. | One line, then quiet |
| 5 | Every message, on one slip. / Something missing? It asks. | Each message lands on its own line. The address is missing until Docket asks |
| 6 | How an order moves through Docket. | Four sheets pile up: Read, Ask, Price, Deliver |
| 7 | Go on, ask for a discount. | Visitors bargain. The price stops at the shop's limit |
| 8 | The customer says yes. / "Payment done." It asks you first. / Hands full? Ask out loud. | The slip turns over to the to-do list, the payment and what is pending |
| 9 | What Docket does for you. | Four pads of slips to tear, one feature on each |
| 10 | We pack boxes too. | Tadaa, our own shop |
| 11 | Simple monthly prices. / Common questions | Price tags on strings, and a chat that answers when you tap |
| 12 | Packed. | The slip, stamped, on a finished box |

## Claims

| On the page | True because |
| --- | --- |
| Reads WhatsApp and Instagram, voice notes too, in 11 languages | "What works today" and "In 11 languages" in the README |
| The price stops at the minimum profit | `Haggle.tsx` uses `sums` and `lowest` from `src/lib/desk.ts`, the same code as real orders |
| To-do list counted back from the date | The list on the page is made by `planTasks` in `src/lib/desk.ts` |
| Only the owner can mark an order paid | "Payments" in the README |
| Answers out loud about pending payments | "Talk to Docket" in the README |
| Free for pilot shops | The pricing section |

The order for 20 mugs, its prices and the pending payments are examples.

## Where things are

| Part | File |
| --- | --- |
| Words and order of the sections | `src/components/landing/Lively.tsx` |
| Look | `src/components/landing/lively.css` |
| The paper slip | `src/lib/living/paper.js` |
| Scroll scenes, flying messages, moving words | the rest of `src/lib/living`, from the Living Page kit |
| How it works, features, prices, questions | `src/components/landing/LivelyParts.tsx`, with the words from `Sections.tsx` |
| The switch, the slide between looks and the skeletons | `LookSwitch.tsx`, `LookPage.tsx`, `LookSkeleton.tsx`, `look.css` |
| The first-load animation | `FirstLoad.tsx`, `look.css` and the script in `src/app/layout.tsx` |
| The live demo's page, in the same look | `src/app/demo/page.tsx` |

With "reduce motion" on, every scene shows its finished state.
