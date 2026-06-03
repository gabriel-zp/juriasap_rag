import * as cheerio from "cheerio";
import pdfParse from "pdf-parse";
import { logger } from "../lib/logger.js";
import type { ImportedRowRaw, StjLookupResult, StjSearchResult } from "../types.js";

type SearchResponseData = {
  results: StjSearchResult[];
  cookieHeader: string | null;
};

const STJ_BASE_URL = "https://processo.stj.jus.br";
const MONOCRATICA_SEARCH_URL = `${STJ_BASE_URL}/processo/monocraticas/decisoes/`;
const REVISTA_SEARCH_URL = `${STJ_BASE_URL}/processo/revista/inteiroteor/`;

const normalizeWhitespace = (value: string) => value.replace(/\s+/g, " ").trim();

const normalizeComparable = (value: string | null | undefined) =>
  (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const stjDateFromRow = (value: string | null): string | null => {
  if (!value) return null;
  const digits = value.replace(/\D/g, "");
  if (digits.length === 8) return digits;
  return null;
};

const absoluteUrl = (path: string): string => (path.startsWith("http") ? path : `${STJ_BASE_URL}${path}`);

const buildCookieHeader = (headers: Headers): string | null => {
  const setCookies = typeof headers.getSetCookie === "function"
    ? headers.getSetCookie()
    : (headers.get("set-cookie") ? [headers.get("set-cookie") as string] : []);

  const cookiePairs = setCookies
    .map((headerValue) => headerValue.split(";")[0]?.trim())
    .filter((value): value is string => Boolean(value));

  return cookiePairs.length ? cookiePairs.join("; ") : null;
};

const detectSearchType = (row: ImportedRowRaw): "monocraticas" | "revista" => {
  const tipoDecisao = normalizeComparable(row.tipo_decisao);
  const documento = normalizeComparable(row.documento_decisao_raw);

  if (tipoDecisao.includes("acordao") || documento.startsWith("acordao")) {
    return "revista";
  }

  return "monocraticas";
};

const extractPublicationDateFromUrl = (url: string): string | null => {
  const match = url.match(/[?&](?:data|publicacao_data)=([0-9]{8})/);
  return match?.[1] ?? null;
};

const extractQueryValue = (url: string, key: string): string | null => {
  const normalizedUrl = absoluteUrl(url);
  const parsed = new URL(normalizedUrl);
  return parsed.searchParams.get(key);
};

const parseMonocraticaResults = (html: string): StjSearchResult[] => {
  const $ = cheerio.load(html);
  const results: StjSearchResult[] = [];

  $("ul.arvore_documentos > li").each((_, element) => {
    const titleAnchor = $(element).children("b").find("a").first();
    const title = normalizeWhitespace(titleAnchor.text());
    const resultHref = titleAnchor.attr("href") ?? "";
    const resultMatch = resultHref.match(/AbreDocumento\('([^']+)'\)/);

    const documentAnchor = $(element)
      .find("ul li a")
      .filter((_, link) => {
        const href = $(link).attr("href") ?? "";
        return href.includes("tipo=0") || normalizeComparable($(link).text()).includes("decisao monocratica");
      })
      .first();
    const documentHref = documentAnchor.attr("href") ?? "";
    const documentMatch = documentHref.match(/AbreDocumento\('([^']+)'\)/);

    if (!title || !resultMatch?.[1] || !documentMatch?.[1]) return;

    results.push({
      title,
      resultUrl: absoluteUrl(resultMatch[1]),
      documentUrl: absoluteUrl(documentMatch[1]),
      sourceType: "monocraticas",
      publicationDate: extractPublicationDateFromUrl(documentMatch[1]),
      documentSequencial: extractQueryValue(documentMatch[1], "sequencial"),
      peticaoNumero: extractQueryValue(documentMatch[1], "peticao_numero"),
      processoIdentificado: title,
    });
  });

  return results;
};

const parseRevistaResults = (html: string): StjSearchResult[] => {
  const $ = cheerio.load(html);
  const results: StjSearchResult[] = [];

  $("ol.arvore_documentos > li").each((_, element) => {
    const titleAnchor = $(element).children("b").find("a").first();
    const title = normalizeWhitespace(titleAnchor.text());
    const href = titleAnchor.attr("href") ?? "";
    const match = href.match(/AbreDocumento\('([^']+)'\)/);

    if (!title || !match?.[1]) return;

    const documentUrl = absoluteUrl(match[1]);
    results.push({
      title,
      resultUrl: documentUrl,
      documentUrl,
      sourceType: "revista",
      publicationDate: extractPublicationDateFromUrl(documentUrl),
      documentSequencial: extractQueryValue(documentUrl, "documento_sequencial"),
      peticaoNumero: extractQueryValue(documentUrl, "peticao_numero"),
      processoIdentificado: title,
    });
  });

  return results;
};

const chooseBestResult = (row: ImportedRowRaw, results: StjSearchResult[]): StjSearchResult | null => {
  if (!results.length) return null;

  const expectedDate = stjDateFromRow(row.dt_publicacao_decisao);
  const expectedClass = normalizeComparable(row.classe);
  const expectedPeticao = normalizeComparable(row.peticao);

  const ranked = results
    .map((result) => {
      let score = 0;
      const titleComparable = normalizeComparable(result.title);
      if (expectedDate && result.publicationDate === expectedDate) score += 10;
      if (expectedClass && titleComparable.includes(expectedClass)) score += 5;
      if (expectedPeticao && expectedPeticao !== "ni" && titleComparable.includes(expectedPeticao)) score += 3;
      if (!titleComparable.startsWith("agint") && !titleComparable.startsWith("agravo interno")) score += 1;
      return { result, score };
    })
    .sort((a, b) => b.score - a.score);

  return ranked[0]?.result ?? null;
};

const extractTextFromResponse = async (response: Response, cookieHeader?: string | null): Promise<string | null> => {
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";

  if (contentType.includes("application/pdf")) {
    const buffer = Buffer.from(await response.arrayBuffer());
    const parsed = await pdfParse(buffer);
    return normalizeWhitespace(parsed.text);
  }

  const html = await response.text();

  if (html.includes("<iframe") || html.includes("<object")) {
    const $ = cheerio.load(html);
    const embeddedSrc = $("iframe").first().attr("src")
      || $("object").first().attr("data")
      || $("a[href*='download']").first().attr("href")
      || $("a[target='new']").first().attr("href");
    if (embeddedSrc) {
      const iframeResponse = await fetch(absoluteUrl(embeddedSrc), {
        headers: {
          "user-agent": "Mozilla/5.0",
          ...(cookieHeader ? { cookie: cookieHeader } : {}),
        },
      });
      if (!iframeResponse.ok) {
        throw new Error(`Failed to fetch STJ iframe document: ${iframeResponse.status}`);
      }
      return extractTextFromResponse(iframeResponse, cookieHeader);
    }
  }

  const text = cheerio.load(html).text();
  return normalizeWhitespace(text);
};

const fetchSearchResults = async (
  row: ImportedRowRaw,
  sourceType: "monocraticas" | "revista",
): Promise<SearchResponseData> => {
  const searchUrl = sourceType === "monocraticas" ? MONOCRATICA_SEARCH_URL : REVISTA_SEARCH_URL;
  const body = new URLSearchParams();
  if (row.registro) body.set("num_registro", row.registro);
  if (row.numero) body.set("num_processo", row.numero);

  const response = await fetch(searchUrl, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "user-agent": "Mozilla/5.0",
      referer: sourceType === "monocraticas"
        ? `${STJ_BASE_URL}/processo/decisoesmonocraticas/inicio`
        : `${STJ_BASE_URL}/processo/revista/`,
    },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new Error(`STJ search request failed with status ${response.status}`);
  }

  const html = await response.text();
  return {
    results: sourceType === "monocraticas" ? parseMonocraticaResults(html) : parseRevistaResults(html),
    cookieHeader: buildCookieHeader(response.headers),
  };
};

export const lookupStj = async (row: ImportedRowRaw): Promise<StjLookupResult> => {
  const sourceType = detectSearchType(row);

  try {
    const { results, cookieHeader } = await fetchSearchResults(row, sourceType);
    const selected = chooseBestResult(row, results);

    if (!selected) {
      return {
        status: "not_found",
        sourceType,
        resultTitle: null,
        resultUrl: null,
        documentUrl: null,
        documentSequencial: null,
        peticaoNumero: null,
        publicationDate: null,
        processoIdentificado: null,
        documentText: null,
        metadata: { sourceType, candidates: results.map((item) => ({ title: item.title, publicationDate: item.publicationDate })) },
      };
    }

    logger.info("STJ result selected", {
      registro: row.registro,
      sourceType,
      title: selected.title,
      publicationDate: selected.publicationDate,
    });

    const response = await fetch(selected.documentUrl, {
      headers: {
        "user-agent": "Mozilla/5.0",
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`STJ document request failed with status ${response.status}`);
    }

    const documentText = await extractTextFromResponse(response, cookieHeader);

    return {
      status: documentText ? "found" : "not_found",
      sourceType,
      resultTitle: selected.title,
      resultUrl: selected.resultUrl,
      documentUrl: selected.documentUrl,
      documentSequencial: selected.documentSequencial,
      peticaoNumero: selected.peticaoNumero,
      publicationDate: selected.publicationDate,
      processoIdentificado: selected.processoIdentificado,
      documentText,
      metadata: {
        sourceType,
        candidatesFound: results.length,
        selectedTitle: selected.title,
      },
    };
  } catch (error) {
    return {
      status: "failed",
      sourceType,
      resultTitle: null,
      resultUrl: null,
      documentUrl: null,
      documentSequencial: null,
      peticaoNumero: null,
      publicationDate: null,
      processoIdentificado: null,
      documentText: null,
      metadata: { sourceType },
      errorMessage: error instanceof Error ? error.message : "Unknown STJ lookup error",
    };
  }
};
