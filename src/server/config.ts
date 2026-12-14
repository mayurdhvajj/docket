import "server-only";

// All live settings come from environment variables (.env.local in development).
// Secrets never go into the database or to the browser.

const env = (k: string) => process.env[k]?.trim() || "";

export const config = {
  ownerPassword: () => env("DOCKET_OWNER_PASSWORD"),
  sessionSecret: () => env("DOCKET_SESSION_SECRET"),
  /** Public address of this app, used in quote links sent to customers. */
  publicUrl: () => env("PUBLIC_BASE_URL").replace(/\/+$/, "") || "http://localhost:3000",
  dataDir: () => env("DOCKET_DATA_DIR") || ".data",
  graphVersion: () => env("META_GRAPH_VERSION") || "v23.0",
  /** Only for tests: point Graph API calls at a mock server. */
  graphBase: () => env("META_GRAPH_BASE").replace(/\/+$/, ""),
  verifyToken: () => env("META_VERIFY_TOKEN"),
  whatsapp: {
    token: () => env("WHATSAPP_ACCESS_TOKEN"),
    phoneNumberId: () => env("WHATSAPP_PHONE_NUMBER_ID"),
    appSecret: () => env("WHATSAPP_APP_SECRET") || env("META_APP_SECRET"),
  },
  instagram: {
    token: () => env("INSTAGRAM_ACCESS_TOKEN"),
    /** "me" works with Instagram Login tokens; set the IG professional account id (or Page id) otherwise. */
    accountId: () => env("INSTAGRAM_ACCOUNT_ID") || "me",
    /** graph.instagram.com for Instagram Login, graph.facebook.com for Facebook Page tokens. */
    host: () => env("INSTAGRAM_API_HOST") || "graph.instagram.com",
    appSecret: () => env("INSTAGRAM_APP_SECRET") || env("META_APP_SECRET"),
  },
};

export const whatsappReady = () => !!(config.whatsapp.token() && config.whatsapp.phoneNumberId());
export const instagramReady = () => !!config.instagram.token();
