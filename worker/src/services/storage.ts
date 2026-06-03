import { config } from "../config.js";
import { supabaseAdmin } from "../lib/supabase.js";

export const downloadBatchFile = async (filePath: string): Promise<Buffer> => {
  const { data, error } = await supabaseAdmin.storage.from(config.importsBucket).download(filePath);
  if (error || !data) {
    throw new Error(`Failed to download batch file from storage: ${error?.message ?? "unknown error"}`);
  }

  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
};
