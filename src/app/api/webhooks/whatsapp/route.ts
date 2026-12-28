import { after, type NextRequest } from "next/server";
import { handleNewMessages } from "@/server/agent";
import { saveWebhook } from "@/server/incoming";
import { handshake, receive } from "@/server/webhook";

export const maxDuration = 60; // reading a long voice note happens after we answer Meta

// Meta calls this address for every WhatsApp message and delivery update.

export const GET = (req: NextRequest) => handshake(req);

export const POST = (req: NextRequest) =>
  receive(req, ["META_APP_SECRET"], async (payload) => {
    const { arrived, sent } = await saveWebhook(payload);
    // Meta gets its answer straight away. AI reads the chat afterwards, and the inbox works the same if it can't.
    if (arrived.length || sent.length) after(() => handleNewMessages(arrived, sent));
  });
