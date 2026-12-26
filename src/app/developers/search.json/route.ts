import { searchIndex } from "@/server/docs";

/** What the search box in the docs looks through. */
export const GET = () => Response.json(searchIndex());
