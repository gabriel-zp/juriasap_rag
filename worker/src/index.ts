import { config } from "./config.js";
import { logger } from "./lib/logger.js";
import { fetchNextBatch, processBatch } from "./services/batch-processor.js";

const runOnce = process.argv.includes("--once");

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function tick() {
  const batch = await fetchNextBatch();
  if (!batch) {
    logger.info("No uploaded batches found");
    return false;
  }

  await processBatch(batch);
  return true;
}

async function main() {
  logger.info("Worker started", {
    pollIntervalMs: config.pollIntervalMs,
    maxBatchRows: config.maxBatchRows,
    processingVersion: config.processingVersion,
    runOnce,
  });

  if (runOnce) {
    await tick();
    return;
  }

  while (true) {
    try {
      await tick();
    } catch (error) {
      logger.error("Worker tick failed", { error: error instanceof Error ? error.message : error });
    }

    await sleep(config.pollIntervalMs);
  }
}

main().catch((error) => {
  logger.error("Worker crashed", { error: error instanceof Error ? error.message : error });
  process.exit(1);
});
