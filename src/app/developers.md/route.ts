import { everything } from "@/server/docs";

/** All the docs in one file, for AI assistants. */
export const GET = () => new Response(everything(), { headers: { "content-type": "text/markdown; charset=utf-8" } });
