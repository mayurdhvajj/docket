import { after, type NextRequest } from "next/server";
import { handleNewMessages } from "@/server/agent";
import { learnNames, saveInstagram } from "@/server/instagram";
import { handshake, receive } from "@/server/webhook";

export const maxDuration = 60;

// Meta calls this address for every Instagram message.

export const GET = (req: NextRequest) => handshake(req);

// The first is only for an Instagram set up in a Meta app of its own.
export const POST = (req: NextRequest) =>
  receive(req, ["INSTAGRAM_APP_SECRET", "META_APP_SECRET"], async (payload) => {
    const { arrived, sent, chats } = await saveInstagram(payload);
    if (chats.length) after(() => Promise.all([learnNames(chats), handleNewMessages(arrived, sent)]));
  });
