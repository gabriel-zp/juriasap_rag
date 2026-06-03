import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { getBatchDetail } from "@/lib/queries";
import { cnDate, compactNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

type BatchDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function BatchDetailPage({ params }: BatchDetailPageProps) {
  const { id } = await params;
  const detail = await getBatchDetail(id).catch(() => null);

  if (!detail) {
    notFound();
  }

  return (
    <AppShell currentPath="/bases">
      <div className="space-y-10">
        <PageHeader
          eyebrow="Detalhe do batch"
          title={detail.batch.file_name}
          description="Auditoria da importação, linhas processadas e documentos STJ já extraídos para este lote."
          action={<StatusBadge status={detail.batch.status} />}
        />

        <section className="grid gap-4 md:grid-cols-4">
          <div className="glass-panel rounded-[24px] p-5">
            <p className="text-xs uppercase tracking-[0.24em] text-muted">Batch</p>
            <p className="mt-3 break-all text-sm text-foreground">{detail.batch.id}</p>
          </div>
          <div className="glass-panel rounded-[24px] p-5">
            <p className="text-xs uppercase tracking-[0.24em] text-muted">Linhas importadas</p>
            <p className="mt-3 font-serif text-3xl">{compactNumber(detail.batch.imported_rows_count)}</p>
          </div>
          <div className="glass-panel rounded-[24px] p-5">
            <p className="text-xs uppercase tracking-[0.24em] text-muted">Linhas processadas</p>
            <p className="mt-3 font-serif text-3xl">{compactNumber(detail.batch.processed_rows_count)}</p>
          </div>
          <div className="glass-panel rounded-[24px] p-5">
            <p className="text-xs uppercase tracking-[0.24em] text-muted">Atualizado em</p>
            <p className="mt-3 text-sm text-foreground">{cnDate(detail.batch.updated_at)}</p>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
          <div className="glass-panel rounded-[28px] p-6">
            <div className="border-b border-border pb-4">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Linhas staging</p>
              <h2 className="mt-2 font-serif text-2xl">Primeiras linhas do lote</h2>
            </div>
            <div className="mt-5 space-y-3">
              {detail.rows.map((row) => (
                <div key={row.id} className="rounded-[22px] border border-border bg-panel-strong p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs uppercase tracking-[0.2em] text-muted">Linha {row.row_number}</span>
                    <StatusBadge status={row.status} />
                  </div>
                  <div className="mt-3 space-y-1 text-sm text-muted">
                    <p><span className="font-semibold text-foreground">Registro:</span> {row.registro ?? "-"}</p>
                    <p><span className="font-semibold text-foreground">Classe:</span> {row.classe ?? "-"} / {row.numero ?? "-"}</p>
                    <p><span className="font-semibold text-foreground">Petição:</span> {row.peticao ?? "-"}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-[28px] p-6">
            <div className="border-b border-border pb-4">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Decisões STJ</p>
              <h2 className="mt-2 font-serif text-2xl">Documentos extraídos</h2>
            </div>
            <div className="mt-5 space-y-3">
              {detail.documents.map((document) => (
                <div key={document.id} className="rounded-[22px] border border-border bg-panel-strong p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusBadge status={document.retrieval_status} />
                    <span className="text-xs uppercase tracking-[0.2em] text-muted">{document.document_kind}</span>
                  </div>
                  <p className="mt-3 font-semibold text-foreground">{document.title}</p>
                  <div className="mt-2 space-y-1 text-sm text-muted">
                    <p><span className="font-semibold text-foreground">Registro:</span> {document.registro}</p>
                    <p><span className="font-semibold text-foreground">Signatário:</span> {document.signatory ?? "-"}</p>
                    <p><span className="font-semibold text-foreground">Publicação:</span> {document.publication_date ?? "-"}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
