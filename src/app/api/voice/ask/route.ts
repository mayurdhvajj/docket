import type { NextRequest } from "next/server";
import { allowAttempt } from "@/server/auth";
import { aiOn } from "@/server/desk";
import { json, readText } from "@/server/http";
import { allowAi } from "@/server/orders";
import { answerCall, answerTranscript, callFor, heardIn } from "@/server/talk";

export const maxDuration = 60;
// Sarvam waits at most 30 seconds for an answer.
const PATIENCE = 25_000;

/** Called by Sarvam's voice agent during a call: { transcript } or { question }, with the call's code in the x-docket-call header. Always answers with something it can say. */
export async function POST(req: NextRequest) {
  const code = req.headers.get("x-docket-call") ?? "", call = await callFor(code);
  if (!call) {
    // Says what to fix in the agent's tool, without writing the code down.
    console.error("[docket] refused a question from a call:", !code ? "no x-docket-call header" : code.length === 43 ? "the call is over or unknown" : "the header isn't linked to the docket_call variable");
    return json({ error: "Unknown call" }, 401);
  }
  const { question, transcript } = heardIn((await readText(req, 100_000)) ?? "");
  if (!question && !transcript) return json({ answer: "I didn't catch the question. Could you say it again?" });
  if (!(await aiOn(call.business_id))) return json({ answer: "AI help is switched off for this shop." });
  if (!(await allowAttempt(`talk:${call.id}`, 30)) || !(await allowAi(call.business_id))) return json({ answer: "That's a lot of questions at once. Please wait a few minutes and try again." });
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<string>((done) => { timer = setTimeout(() => done("That is taking too long to look up. Please try asking in a simpler way."), PATIENCE); });
  const answer = await Promise.race([question ? answerCall(call, question) : answerTranscript(call, transcript), late]).catch((e) => { console.error("[docket] couldn't answer on a call", e instanceof Error ? e.message : e); return "I couldn't look that up. Please try asking it another way."; }).finally(() => clearTimeout(timer));
  return json({ answer });
}
