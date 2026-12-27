# Trying Instagram with your own account

Docket can read and answer **messages** on one Instagram account that you own or manage, through Meta's official Instagram API with Unified Login. No Facebook Page is needed. Connecting other shops' accounts needs Meta's App Review and business verification first.

You can't use Meta's test users for this. Use real accounts of your own.

## What you need

- Your shop's Instagram as a **professional account** (Business or Creator, free): Instagram > Settings > Account type and tools.
- A **second Instagram account** to write from, as the customer.
- The Admin role on the Meta app, which must belong to a business portfolio.

## Set it up

1. In [your Meta app](https://developers.facebook.com/apps), open **Use cases > Instagram API > API setup with Unified login**.
2. **Configure your app:** press **Create new configuration** and keep `instagram_basic` and `instagram_manage_messages`. Press **Use this configuration**. As the redirect URL, enter `https://www.mydocket.store/` and save.
3. **Generate access tokens:** press **Add account** and invite your shop's account as an **Instagram Tester**. Accept on instagram.com, under Settings > Website permissions > Apps and websites > Tester invites.
4. Invite the second account too, under **App roles > Roles**, and accept it the same way.
5. Back in **Generate access tokens**, press **Generate token** for the shop's account. Choose only that account. The token is shown once, so copy it straight away.
6. Add it to the server as `INSTAGRAM_ACCESS_TOKEN` (on Vercel: Settings > Environment Variables) and deploy again. If Instagram is in a different Meta app from WhatsApp, also add that app's secret as `INSTAGRAM_APP_SECRET`.
7. **Configure webhooks:** enter these, verify, and choose **messages**.
   - Callback URL: `https://www.mydocket.store/api/webhooks/instagram`
   - Verify token: the same `META_VERIFY_TOKEN` as for WhatsApp
8. In Docket, open **Rules & automation** and press **Connect Instagram**.
9. Write to the shop's account from the second account. The chat should appear in the Inbox within a few seconds.

Menu names in Meta's dashboard change now and then, so yours may differ a little.

## If nothing arrives

- Meta says the app must be **published (Live)** before it sends webhooks.
- Some developers report that text messages didn't arrive from test apps even then. Check that both accounts have accepted their invites.
- The server log says `rejected a webhook with a wrong signature` if the app secret is wrong, and `an Instagram account that isn't connected` if step 8 was missed.

## Not confirmed yet

Meta has no page on sending messages or reading a customer's name with Unified Login. Docket uses the same requests as Meta's Instagram Login guide, sent to the Unified Login address. Try one reply before relying on it. If names can't be read, chats say "Instagram customer".

## Good to know

- **24 hours.** Instagram allows replies for 24 hours after the customer's last message. It has no templates, so after that the customer has to write first.
- **Long replies are split.** Instagram allows 1,000 bytes in a message, about 330 letters in Indian scripts.
- **Replies from your phone** show in Docket too, from the moment this is connected. Docket then leaves that message to you.
- **View-once photos and videos** can't be shown. Instagram doesn't send them to any app.
- **Not yet:** comments, sending photos or voice notes, and understanding what a reel shows.
