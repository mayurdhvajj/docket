/** How far a sales channel is. Shown on the landing page and in the docs, so both always say the same. */
export type State = "works" | "partly" | "soon";
export const STATE: Record<State, string> = { works: "Works now", partly: "Partly works", soon: "Coming soon" };
export const CHANNELS = { website: "works", whatsapp: "partly", instagram: "soon", email: "soon" } as const satisfies Record<string, State>;

export type DocPage = { slug: string; name: string; state?: State };
/** Every page of the docs, in reading order. The text is in public/developers/<slug>.md, and "" is overview.md. */
export const DOCS: { title: string; pages: DocPage[] }[] = [
  { title: "Docket", pages: [{ slug: "", name: "Overview" }] },
  { title: "Channels", pages: [{ slug: "website", name: "Website", state: CHANNELS.website }, { slug: "whatsapp", name: "WhatsApp", state: CHANNELS.whatsapp }, { slug: "instagram", name: "Instagram", state: CHANNELS.instagram }, { slug: "email", name: "Email", state: CHANNELS.email }] },
  { title: "Connect a website", pages: [{ slug: "quickstart", name: "Quickstart" }, { slug: "ai", name: "Set up with AI" }, { slug: "send-orders", name: "Send orders" }, { slug: "receive-changes", name: "Receive changes" }, { slug: "older-orders", name: "Older orders" }, { slug: "products", name: "Show products" }, { slug: "personal-details", name: "Personal details" }, { slug: "testing", name: "Test and go live" }] },
  { title: "API reference", pages: [{ slug: "api", name: "API basics" }, { slug: "api-orders", name: "Orders" }, { slug: "api-products", name: "Products" }, { slug: "api-messages", name: "Messages from Docket" }, { slug: "helper", name: "The helper file" }, { slug: "statuses", name: "Statuses" }] },
  { title: "Help", pages: [{ slug: "troubleshooting", name: "Troubleshooting" }] },
];
export const DOC_PAGES = DOCS.flatMap((g) => g.pages.map((p) => ({ ...p, group: g.title })));
export const docPath = (slug: string) => (slug ? `/developers/${slug}` : "/developers");
export const docFile = (slug: string) => `/developers/${slug || "overview"}.md`;

/** A part of a page that search can find. */
export type Found = { page: string; group: string; title: string; href: string; text: string };
