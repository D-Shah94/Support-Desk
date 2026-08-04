// Loads the full module graph (config, routes, services, repositories) and builds
// the Express app without starting a listener or touching the database. Catches
// bad imports, missing exports, or other load-time crashes in under a second.

import { buildApp } from "../app.js";

buildApp();
console.log("boot check passed - module graph loads cleanly");
