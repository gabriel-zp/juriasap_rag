import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { UploadBaseForm } from "@/components/upload-base-form";
import { getBatches } from "@/lib/queries";
import { cnDate, compactNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BasesPage() {
  const batches = await getBatches();

  return (
    <AppShell currentPath="/bases">
      <div className="space-y-10">
        <PageHeader
          eyebrow="Bases"
          title="Inserir e acompanhar bases decisórias"
          description="Gerencie o upload dos arquivos Excel, acompanhe o progresso dos batches e entre nos detalhes de cada importação antes de iniciar a etapa de análise da petição."
        />

        <UploadBaseForm />

        <section className="glass-panel rounded-[28px] p-6">
          <div className="border-b border-border pb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Lotes importados</p>
            <h2 className="mt-2 font-serif text-2xl">Histórico operacional</h2>
          </div>

          <div className="mt-5 overflow-hidden rounded-[24px] border border-border bg-panel-strong">
            <table className="min-w-full divide-y divide-border text-left text-sm">
              <thead className="bg-[rgba(143,114,81,0.08)] text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Arquivo</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Limite</th>
                  <th className="px-4 py-3 font-medium">Progresso</th>
                  <th className="px-4 py-3 font-medium">Criado em</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {batches.map((batch) => (
                  <tr key={batch.id} className="align-top">
                    <td className="px-4 py-4">
                      <Link href={`/bases/${batch.id}`} className="font-semibold text-foreground transition hover:text-accent">
                        {batch.file_name}
                      </Link>
                      <p className="mt-1 text-xs text-muted">{batch.id}</p>
                    </td>
                    <td className="px-4 py-4"><StatusBadge status={batch.status} /></td>
                    <td className="px-4 py-4 text-muted">{compactNumber(batch.requested_limit)}</td>
                    <td className="px-4 py-4 text-muted">
                      {compactNumber(batch.processed_rows_count)} / {compactNumber(batch.imported_rows_count)}
                    </td>
                    <td className="px-4 py-4 text-muted">{cnDate(batch.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
