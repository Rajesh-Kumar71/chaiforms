import { config } from "dotenv";
import { join } from "path";

// when running from repo root with pnpm dev, cwd is the repo root
// when running node directly from apps/api, go up two levels
const envPath = join(process.cwd(), ".env");
config({ path: envPath });

import http from "node:http";
import { logger } from "@repo/logger";
import { app as expressApplication } from "./server";
import { env } from "./env";

async function init() {
  try {
    const server = http.createServer(expressApplication);
    const PORT: number = env.PORT ? +env.PORT : 8000;
    server.listen(PORT, () => {
      logger.info(`http server is running on PORT ${PORT}`);
    });
  } catch (err) {
    logger.error(`Error creating http server`, { err });
    process.exit(1);
  }
}

init();