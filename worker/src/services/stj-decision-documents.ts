import * as cheerio from "cheerio";
import pdfParse from "pdf-parse";
import { logger } from "../lib/logger.js";
import type { ImportedRowRaw, StjDecisionDocument } from "../types.js";

const STJ_BASE_URL = "https://processo.stj.jus.br";
const MONOCRATICA_SEARCH_URL = `${STJ_BASE_URL}/processo/monocraticas/decisoes/`;
const REVISTA_SEARCH_URL = `${STJ_BASE_URL}/processo/revista/inteiroteor/`;

const normalizeWhitespace = (value: string) => value.replace(/\s+/g, " ").trim();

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

const mergeCookieHeaders = (...cookieHeaders: Array<string | null | undefined>): string | null => {
  const cookieMap = new Map<string, string>();

  for (const header of cookieHeaders) {
    if (!header) continue;
    for (const pair of header.split("; ")) {
      const separatorIndex = pair.indexOf("=");
      if (separatorIndex <= 0) continue;
      cookieMap.set(pair.slice(0, separatorIndex), pair.slice(separatorIndex + 1));
    }
  }

  if (!cookieMap.size) return null;
  return [...cookieMap.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
};

const getQueryValue = (url: string, key: string): string | null => {
  try {
    return new URL(absoluteUrl(url)).searchParams.get(key);
  } catch {
    return null;
  }
};

const findSignatory = (text: string | null): string | null => {
  if (!text) return null;
  const signatoryMatch = text.match(/Signat[aá]rio\(a\):\s*(.+?)\s+Assinado em:/is);
  if (signatoryMatch?.[1]) return normalizeWhitespace(signatoryMatch[1]);

  const relatorMatch = text.match(/RELATOR\s*:?\s*MINISTRO\s+([^\n]+)/i);
  if (relatorMatch?.[1]) return normalizeWhitespace(relatorMatch[1]);

  return null;
};

const findDecisionExcerpt = (text: string | null): string | null => {
  if (!text) return null;
  const normalized = normalizeWhitespace(text);

  const dispositivePatterns = [
    /Ante o exposto,?[\s\S]{0,800}/i,
    /Do exposto,?[\s\S]{0,800}/i,
    /Em face do exposto,?[\s\S]{0,800}/i,
  ];
  for (const pattern of dispositivePatterns) {
    const match = normalized.match(pattern);
    if (match?.[0]) return match[0].trim();
  }

  const bodyPatterns = ["Cuida-se", "Trata-se", "Na origem", "VOTO", "RELATÓRIO"];
  const indexes = bodyPatterns
    .map((pattern) => normalized.indexOf(pattern))
    .filter((index) => index >= 0)
    .sort((a, b) => a - b);
  const start = indexes[0] ?? 0;

  return normalized.slice(start, start + 800).trim() || null;
};

const fetchDocumentText = async (documentUrl: string, cookieHeader?: string | null): Promise<{ text: string | null; status: "found" | "wrapper_only" | "not_found" | "failed" }> => {
  const response = await fetch(documentUrl, {
    headers: {
      "user-agent": "Mozilla/5.0",
      ...(cookieHeader ? { cookie: cookieHeader } : {}),
    },
  });

  if (!response.ok) {
    return { text: null, status: "failed" };
  }

  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (contentType.includes("application/pdf")) {
    const buffer = Buffer.from(await response.arrayBuffer());
    const parsed = await pdfParse(buffer);
    return { text: normalizeWhitespace(parsed.text), status: "found" };
  }

  const html = await response.text();
  const $ = cheerio.load(html);
  const embeddedSrc = $("iframe").first().attr("src")
    || $("object").first().attr("data")
    || $("a[target='new']").first().attr("href");

  if (embeddedSrc) {
    const nestedResponse = await fetch(absoluteUrl(embeddedSrc), {
      headers: {
        "user-agent": "Mozilla/5.0",
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
      },
    });
    if (nestedResponse.ok) {
      const nestedContentType = nestedResponse.headers.get("content-type")?.toLowerCase() ?? "";
      if (nestedContentType.includes("application/pdf")) {
        const buffer = Buffer.from(await nestedResponse.arrayBuffer());
        const parsed = await pdfParse(buffer);
        return { text: normalizeWhitespace(parsed.text), status: "found" };
      }
      const nestedHtml = await nestedResponse.text();
      if (!/chamada inv[aá]lida/i.test(nestedHtml)) {
        return { text: normalizeWhitespace(cheerio.load(nestedHtml).text()), status: "found" };
      }
    }
    return { text: null, status: "wrapper_only" };
  }

  return { text: normalizeWhitespace($.text()) || null, status: "wrapper_only" };
};

const buildMonocraticDocuments = (row: ImportedRowRaw, html: string): StjDecisionDocument[] => {
  const $ = cheerio.load(html);
  const docs: StjDecisionDocument[] = [];

  $("ul.arvore_documentos > li").each((_, element) => {
    const titleAnchor = $(element).children("b").find("a").first();
    const title = normalizeWhitespace(titleAnchor.text());
    const resultMatch = (titleAnchor.attr("href") ?? "").match(/AbreDocumento\('([^']+)'\)/);

    $(element)
      .find("ul li a")
      .each((__, subLink) => {
        const linkText = normalizeWhitespace($(subLink).text());
        const documentMatch = (($(subLink).attr("href") ?? "")).match(/AbreDocumento\('([^']+)'\)/);
        if (!resultMatch?.[1] || !documentMatch?.[1]) return;

        docs.push({
          registro: row.registro ?? "",
          classe: row.classe,
          numero: row.numero,
          sourceType: "monocraticas",
          documentKind: linkText || "decisao_monocratica",
          title,
          resultUrl: absoluteUrl(resultMatch[1]),
          documentUrl: absoluteUrl(documentMatch[1]),
          publicationDate: getQueryValue(documentMatch[1], "data"),
          documentSequencial: getQueryValue(documentMatch[1], "sequencial"),
          peticaoNumero: getQueryValue(documentMatch[1], "peticao_numero"),
          retrievalStatus: "not_found",
          signatory: null,
          decisionExcerpt: null,
          fullText: null,
          metadata: {},
        });
      });
  });

  return docs;
};

const buildRevistaDocuments = (row: ImportedRowRaw, html: string): StjDecisionDocument[] => {
  const $ = cheerio.load(html);
  const docs: StjDecisionDocument[] = [];

  $("ol.arvore_documentos > li").each((_, element) => {
    const titleAnchor = $(element).children("b").find("a").first();
    const processTitle = normalizeWhitespace(titleAnchor.text());
    const processMatch = (titleAnchor.attr("href") ?? "").match(/AbreDocumento\('([^']+)'\)/);
    if (!processMatch?.[1]) return;

    $(element)
      .find("ul li a")
      .each((__, subLink) => {
        const kind = normalizeWhitespace($(subLink).text());
        const docMatch = (($(subLink).attr("href") ?? "")).match(/AbreDocumento\('([^']+)'\)/);
        if (!docMatch?.[1]) return;

        docs.push({
          registro: row.registro ?? "",
          classe: row.classe,
          numero: row.numero,
          sourceType: "revista",
          documentKind: kind,
          title: processTitle,
          resultUrl: absoluteUrl(processMatch[1]),
          documentUrl: absoluteUrl(docMatch[1]),
          publicationDate: getQueryValue(docMatch[1], "publicacao_data"),
          documentSequencial: getQueryValue(docMatch[1], "documento_sequencial"),
          peticaoNumero: getQueryValue(docMatch[1], "peticao_numero"),
          retrievalStatus: "not_found",
          signatory: null,
          decisionExcerpt: null,
          fullText: null,
          metadata: {},
        });
      });
  });

  return docs;
};

const searchHtml = async (url: string, body: URLSearchParams, referer: string) => {
  const landingResponse = await fetch(referer, {
    headers: {
      "user-agent": "Mozilla/5.0",
    },
  });

  const landingCookieHeader = landingResponse.ok ? buildCookieHeader(landingResponse.headers) : null;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "user-agent": "Mozilla/5.0",
      referer,
      ...(landingCookieHeader ? { cookie: landingCookieHeader } : {}),
    },
    body: body.toString(),
  });
  if (!response.ok) {
    throw new Error(`STJ search failed: ${response.status}`);
  }
  return {
    html: await response.text(),
    cookieHeader: mergeCookieHeaders(landingCookieHeader, buildCookieHeader(response.headers)),
    status: response.status,
  };
};

export const collectStjDecisionDocuments = async (row: ImportedRowRaw): Promise<StjDecisionDocument[]> => {
  if (!row.registro) return [];

  const body = new URLSearchParams();
  body.set("num_registro", row.registro);
  if (row.numero) body.set("num_processo", row.numero);

  const [monocraticResponse, revistaResponse] = await Promise.all([
    searchHtml(MONOCRATICA_SEARCH_URL, body, `${STJ_BASE_URL}/processo/decisoesmonocraticas/inicio`).catch((error) => {
      logger.error("STJ monocratic search failed", {
        registro: row.registro,
        error: error instanceof Error ? error.message : String(error),
      });
      return { html: "", cookieHeader: null };
    }),
    searchHtml(REVISTA_SEARCH_URL, body, `${STJ_BASE_URL}/processo/revista/`).catch((error) => {
      logger.error("STJ revista search failed", {
        registro: row.registro,
        error: error instanceof Error ? error.message : String(error),
      });
      return { html: "", cookieHeader: null };
    }),
  ]);

  logger.info("STJ raw search responses", {
    registro: row.registro,
    monocraticHtmlLength: monocraticResponse.html.length,
    revistaHtmlLength: revistaResponse.html.length,
    monocraticHasTree: monocraticResponse.html.includes("arvore_documentos"),
    revistaHasTree: revistaResponse.html.includes("arvore_documentos"),
    monocraticHasChallenge: /just a moment|verificacao automatica|cf-turnstile|challenge/i.test(monocraticResponse.html),
    revistaHasChallenge: /just a moment|verificacao automatica|cf-turnstile|challenge/i.test(revistaResponse.html),
  });

  const docs = [
    ...(monocraticResponse.html ? buildMonocraticDocuments(row, monocraticResponse.html) : []),
    ...(revistaResponse.html ? buildRevistaDocuments(row, revistaResponse.html) : []),
  ];

  logger.info("STJ documents parsed", {
    registro: row.registro,
    totalDocuments: docs.length,
    monocraticDocuments: docs.filter((doc) => doc.sourceType === "monocraticas").length,
    revistaDocuments: docs.filter((doc) => doc.sourceType === "revista").length,
  });

  for (const doc of docs) {
    const cookieHeader = doc.sourceType === "monocraticas" ? monocraticResponse.cookieHeader : revistaResponse.cookieHeader;
    try {
      const fetched = await fetchDocumentText(doc.documentUrl, cookieHeader);
      doc.retrievalStatus = fetched.status;
      doc.fullText = fetched.text;
      doc.signatory = findSignatory(fetched.text);
      doc.decisionExcerpt = findDecisionExcerpt(fetched.text);
      doc.metadata = { ...doc.metadata, sourceType: doc.sourceType };
    } catch (error) {
      doc.retrievalStatus = "failed";
      doc.metadata = { ...doc.metadata, error: error instanceof Error ? error.message : String(error) };
    }
  }

  logger.info("STJ document retrieval summary", {
    registro: row.registro,
    found: docs.filter((doc) => doc.retrievalStatus === "found").length,
    wrapperOnly: docs.filter((doc) => doc.retrievalStatus === "wrapper_only").length,
    failed: docs.filter((doc) => doc.retrievalStatus === "failed").length,
  });

  return docs;
};
