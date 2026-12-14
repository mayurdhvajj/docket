# Live workspace end-to-end test

Runs the WhatsApp and Instagram flows against a fake Meta Graph API, on a throwaway database.

```bash
npm run build
node scripts/live-test/mock-graph.mjs /tmp/graph.log &          # fake Graph API on :4010
DOCKET_DATA_DIR=/tmp/docket-test DOCKET_OWNER_PASSWORD=test-password-123 \
DOCKET_SESSION_SECRET=test-session-secret-0123456789abcdef0123456789 \
PUBLIC_BASE_URL=http://localhost:3100 META_VERIFY_TOKEN=vt-test META_APP_SECRET=app-secret-test \
WHATSAPP_ACCESS_TOKEN=test-wa-token WHATSAPP_PHONE_NUMBER_ID=12345 INSTAGRAM_ACCESS_TOKEN=test-ig-token \
META_GRAPH_BASE=http://127.0.0.1:4010 npx next start -p 3100 &
node scripts/live-test/e2e.mjs /tmp/graph.log                     # expects a fresh database
```
