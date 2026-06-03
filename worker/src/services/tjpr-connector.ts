import type { ImportedRowRaw, TjprLookupResult } from "../types.js";

const CNJ_REGEX = /\b\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}\b/g;

const normalizeComparable = (value: string | null | undefined) =>
  (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const inferTjpr = (text: string) => /tjpr|tribunal de justica do estado do parana/i.test(text);

export const lookupTjpr = async (row: ImportedRowRaw, sourceText: string | null): Promise<TjprLookupResult> => {
  const text = sourceText ?? row.documento_decisao_raw ?? "";
  if (!inferTjpr(normalizeComparable(text))) {
    return { status: "skipped", resultUrl: null, resultText: null, metadata: { reason: "origin_not_tjpr" } };
  }

  const cnjs = [...new Set(text.match(CNJ_REGEX) ?? [])];
  if (!cnjs.length) {
    return { status: "skipped", resultUrl: null, resultText: null, metadata: { reason: "cnj_not_found" } };
  }

  try {
    const cnj = cnjs[0];
    const searchUrl = `https://www.tjpr.jus.br/search?q=${encodeURIComponent(cnj)}`;
    const response = await fetch(searchUrl, {
      headers: { "user-agent": "Mozilla/5.0" },
    });

    if (!response.ok) {
      throw new Error(`TJPR search request failed with status ${response.status}`);
    }

    const html = await response.text();
    const found = html.includes(cnj);

    return {
      status: found ? "found" : "not_found",
      resultUrl: searchUrl,
      resultText: found ? cnj : null,
      metadata: { cnj, foundInSearchPage: found },
    };
  } catch (error) {
    return {
      status: "failed",
      resultUrl: null,
      resultText: null,
      metadata: { cnjs },
      errorMessage: error instanceof Error ? error.message : "Unknown TJPR lookup error",
    };
  }
};
