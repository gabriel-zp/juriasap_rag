const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const optionalInt = (name: string, fallback: number): number => {
  const rawValue = process.env[name];
  if (!rawValue) return fallback;
  const parsed = Number(rawValue);
  return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : fallback;
};

export const config = {
  supabaseUrl: required("SUPABASE_URL"),
  supabaseServiceRoleKey: required("SUPABASE_SERVICE_ROLE_KEY"),
  importsBucket: process.env.IMPORTS_BUCKET ?? "imports",
  pollIntervalMs: optionalInt("POLL_INTERVAL_MS", 60000),
  maxBatchRows: optionalInt("MAX_BATCH_ROWS", 50),
  processingVersion: process.env.PROCESSING_VERSION ?? "worker-v1",
};
