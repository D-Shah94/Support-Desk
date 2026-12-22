import config from "./config/index.js";
import { buildApp } from "./app.js";
import { closePool } from "./db.js";

const app = buildApp();

const server = app.listen(config.port, config.host, () => {
  console.log(`Support-desk listening on http://${config.host}:${config.port}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, shutting down cleanly…`);
  server.close(async () => {
    try {
      await closePool();
    } catch (err) {
      console.error("Error closing database pool:", err);
    }
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
