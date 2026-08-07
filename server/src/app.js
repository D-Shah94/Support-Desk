import express from "express";
import cors from "cors";
import helmet from "helmet";
import { router } from "./routes/index.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";
import { generalLimiter } from "./middleware/rateLimiters.js";
import { requestLogger } from "./middleware/requestLogger.js";
import config from "./config/index.js";

export function buildApp() {
  const app = express();

  app.use(requestLogger);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.use("/api", generalLimiter, router);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
