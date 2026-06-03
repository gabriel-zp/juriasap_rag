import { decode } from "html-entities";
import type { ExtractionInsert, ImportedRowRaw, StjLookupResult, TjprLookupResult } from "../types.js";

const CNJ_REGEX = /\b\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}\b/g;

const pedidoPatterns = [
  /Pedem?\s+([^\.]+\.)/i,
  /No merito,?\s+pleiteiam?\s+([^\.]+\.)/i,
  /Requer(?:em)?\s+([^\.]+\.)/i,
  /Pleiteiam?\s+([^\.]+\.)/i,
  /Objetivando\s+([^\.]+\.)/i,
];

const decisaoPatterns = [
  /Ante o exposto,\s+([^\.]+\.)/i,
  /Do exposto,\s+([^\.]+\.)/i,
  /Em face do exposto,\s+([^\.]+\.)/i,
  /DECIDO\.\s+([^\.]+\.)/i,
];

const originPatterns = [
  { tribunal: "TJPR", regex: /TRIBUNAL DE JUSTI[ÇC]A DO ESTADO DO PARAN[AÁ]|TJPR/i },
  { tribunal: "TJSP", regex: /TRIBUNAL DE JUSTI[ÇC]A DO ESTADO DE S[AÃ]O PAULO|TJSP/i },
  { tribunal: "TJGO", regex: /TRIBUNAL DE JUSTI[ÇC]A DO ESTADO DE GOI[AÁ]S|TJGO/i },
  { tribunal: "TJSC", regex: /TRIBUNAL DE JUSTI[ÇC]A DO ESTADO DE SANTA CATARINA|TJSC/i },
  { tribunal: "TJRS", regex: /TRIBUNAL DE JUSTI[ÇC]A DO ESTADO DO RIO GRANDE DO SUL|TJRS/i },
  { tribunal: "TRT2", regex: /TRIBUNAL REGIONAL DO TRABALHO DA 2/i },
  { tribunal: "TRT4", regex: /TRIBUNAL REGIONAL DO TRABALHO DA 4/i },
  { tribunal: "TRT8", regex: /TRIBUNAL REGIONAL DO TRABALHO DA 8|5\.08\./i },
  { tribunal: "TRT10", regex: /TRIBUNAL REGIONAL DO TRABALHO DA 10|5\.10\./i },
];

export const cleanText = (value: string | null): string =>
  decode((value ?? "").replace(/<br\s*\/?>/gi, "\n"))
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const comparableText = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const firstMatch = (text: string, patterns: RegExp[]): string | null => {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  return null;
};

const classifyResultado = (text: string, row: ImportedRowRaw): string | null => {
  const joined = comparableText(`${row.teor_decisao ?? ""} ${row.tipo_despacho ?? ""} ${text}`);
  if (joined.includes("desist")) return "desistencia_homologada";
  if (joined.includes("declaro a competencia") || joined.includes("declarando a competencia")) return "competencia_declarada";
  if (joined.includes("rejeito os embargos") || joined.includes("rejeitam-se os presentes embargos")) return "embargos_rejeitados";
  if (joined.includes("acolho os embargos") || joined.includes("embargos de declaracao comportam acolhimento")) return "embargos_acolhidos";
  if (joined.includes("nao conheco liminarmente")) return "nao_conhecido_liminarmente";
  if (
    joined.includes("nao conheco do conflito")
    || joined.includes("nao conhecido o recurso")
    || joined.includes("nao conheceu")
    || joined.includes("nao conhecer do recurso especial")
    || joined.includes("conheco do agravo para nao conhecer")
  ) return "nao_conhecido";
  if (joined.includes("nego provimento") || joined.includes("negar-lhe provimento")) return "negado_provimento";
  if (joined.includes("dou provimento")) return "provido";
  return null;
};

const isUsableOnlineText = (value: string | null | undefined): boolean => {
  if (!value) return false;
  const comparable = comparableText(value);
  if (!comparable) return false;
  return !(
    comparable.includes("chamada invalida")
    || comparable.includes("clique aqui para fazer o download do arquivo")
    || comparable.includes("challenge platform")
    || comparable.includes("cf cv params")
  );
};

const classifyDeferimento = (resultado: string | null): ExtractionInsert["deferimento_classificado"] => {
  if (!resultado) return null;
  if (["competencia_declarada", "provido", "desistencia_homologada"].includes(resultado)) return "deferido";
  if (["parcial"].includes(resultado)) return "parcialmente_deferido";
  if (["nao_conhecido", "nao_conhecido_liminarmente", "negado_provimento", "embargos_rejeitados"].includes(resultado)) return "indeferido";
  if (["embargos_acolhidos"].includes(resultado)) return "parcialmente_deferido";
  return null;
};

const inferOrigin = (text: string): { tribunal: string | null; orgao: string | null } => {
  const tribunal = originPatterns.find((item) => item.regex.test(text))?.tribunal ?? null;
  const varaMatch = text.match(/\b\d+[ªaºo]?\s+Vara[^\.\n]{0,90}/i);
  const orgao = varaMatch?.[0]?.trim() ?? null;
  return { tribunal, orgao };
};

const detectReviewReason = (pedido: string | null, decisao: string | null, resultado: string | null, text: string): string | null => {
  const reasons: string[] = [];
  if (!pedido) reasons.push("pedido_nao_identificado");
  if (!decisao) reasons.push("decisao_nao_identificada");
  if (!resultado) reasons.push("resultado_nao_classificado");
  if (text.length < 80) reasons.push("texto_curto");
  return reasons.length ? reasons.join(",") : null;
};

type ExtractOptions = {
  stjLookup?: StjLookupResult | null;
  tjprLookup?: TjprLookupResult | null;
};

export const extractFromRow = (
  row: ImportedRowRaw,
  { stjLookup, tjprLookup }: ExtractOptions = {},
): ExtractionInsert => {
  const preferredText: string | null = isUsableOnlineText(stjLookup?.documentText)
    ? (stjLookup?.documentText ?? null)
    : row.documento_decisao_raw;
  const cleanedText = cleanText(preferredText);
  const pedido = firstMatch(cleanedText, pedidoPatterns);
  const decisao = firstMatch(cleanedText, decisaoPatterns);
  const cnjs = [...new Set(cleanedText.match(CNJ_REGEX) ?? [])];
  const { tribunal, orgao } = inferOrigin(cleanedText);
  let resultado = classifyResultado(cleanedText, row);
  if (resultado === "embargos_acolhidos" && cleanedText.toLowerCase().includes("nao conhecer do conflito")) {
    resultado = "parcial";
  }

  const reviewReason = detectReviewReason(pedido, decisao, resultado, cleanedText);
  const confidence: ExtractionInsert["confianca_extracao"] = reviewReason
    ? cnjs.length || tribunal || decisao
      ? "media"
      : "baixa"
    : "alta";

  return {
    batch_id: row.batch_id,
    raw_row_id: row.id,
    pedido_identificado: pedido,
    decisao_identificada: decisao,
    resultado_classificado: resultado,
    deferimento_classificado: classifyDeferimento(resultado),
    processo_origem_cnjs: cnjs,
    tribunal_origem_inferido: tribunal,
    orgao_origem_inferido: orgao,
    nome_julgador_final: row.ministro,
    confianca_extracao: confidence,
    needs_manual_review: reviewReason !== null,
    review_reason: reviewReason,
    stj_lookup_status: stjLookup?.status ?? null,
    stj_source_type: stjLookup?.sourceType ?? null,
    stj_result_title: stjLookup?.resultTitle ?? null,
    stj_result_url: stjLookup?.resultUrl ?? null,
    stj_document_url: stjLookup?.documentUrl ?? null,
    stj_document_sequencial: stjLookup?.documentSequencial ?? null,
    stj_peticao_numero: stjLookup?.peticaoNumero ?? null,
    stj_document_publication_date: stjLookup?.publicationDate ?? null,
    stj_document_text: stjLookup?.documentText ?? null,
    stj_processo_identificado: stjLookup?.processoIdentificado ?? null,
    tjpr_lookup_status: tjprLookup?.status ?? null,
    tjpr_result_url: tjprLookup?.resultUrl ?? null,
    tjpr_result_text: tjprLookup?.resultText ?? null,
    online_lookup_metadata: {
      stj: stjLookup?.metadata ?? null,
      tjpr: tjprLookup?.metadata ?? null,
    },
  };
};
