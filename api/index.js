// Vercel serverless entry. All /api/* requests are rewritten here (see vercel.json).
// The same Express app runs locally via server/src/server.js.
import { buildContainer } from '../server/src/container.js';
import { createApp } from '../server/src/app.js';

// Built once per function instance and reused across requests (keeps the 60s cache warm).
const app = createApp(buildContainer());

export default app;
