import Link from "next/link";
import { ArrowRight, FilePlus2, SearchCheck } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { getDashboardMetrics } from "@/lib/queries";
import { cnDate, compactNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const metrics = await getDashboardMetrics();

  return (
    <AppShell currentPath="/dashboard">
      <div className="space-y-10">
        <PageHeader
          eyebrow="Juriasap"
          title="Inteligência decisória para bases jurídicas"
          description="Acompanhe o estado da memória decisória do escritório, veja a saúde das importações e prepare o fluxo de análise de petições apoiado por decisões anteriores."
          action={
            <Link
              href="/bases"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-panel-strong px-5 py-3 text-sm font-semibold text-foreground transition hover:border-accent hover:text-accent"
            >
              Nova base
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />

        <section className="grid gap-4 md:grid-cols-3 xl:grid-cols-4">
          <StatCard label="Bases importadas" value={compactNumber(metrics.totalBatches)} note="Quantidade de batches registrados no Supabase." />
          <StatCard label="Linhas brutas" value={compactNumber(metrics.totalRows)} note="Linhas staging preservadas para auditoria e reprocessamento." />
          <StatCard label="Decisões STJ" value={compactNumber(metrics.totalDocuments)} note="Documentos monocráticos já extraídos e associados aos registros." />
          <StatCard label="Próximo passo" value="Petições" note="A tela de análise já está pronta para receber o fluxo de upload e score jurídico." />
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.5fr_0.9fr]">
          <div className="glass-panel rounded-[28px] p-6">
            <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Últimos batches</p>
                <h2 className="mt-2 font-serif text-2xl">Estado atual das bases</h2>
              </div>
              <Link href="/bases" className="text-sm font-semibold text-accent transition hover:opacity-80">
                Ver todos
              </Link>
            </div>

            <div className="mt-5 overflow-hidden rounded-[24px] border border-border bg-panel-strong">
              <table className="min-w-full divide-y divide-border text-left text-sm">
                <thead className="bg-[rgba(143,114,81,0.08)] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Arquivo</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Linhas</th>
                    <th className="px-4 py-3 font-medium">Atualizado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {metrics.latestBatches.map((batch) => (
                    <tr key={batch.id} className="align-top">
                      <td className="px-4 py-4">
                        <Link href={`/bases/${batch.id}`} className="font-semibold text-foreground transition hover:text-accent">
                          {batch.file_name}
                        </Link>
                        <p className="mt-1 text-xs text-muted">{batch.processing_version}</p>
                      </td>
                      <td className="px-4 py-4"><StatusBadge status={batch.status} /></td>
                      <td className="px-4 py-4 text-muted">
                        {compactNumber(batch.processed_rows_count)} / {compactNumber(batch.imported_rows_count)}
                      </td>
                      <td className="px-4 py-4 text-muted">{cnDate(batch.updated_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-6">
            <div className="glass-panel rounded-[28px] p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Fluxo operacional</p>
              <h2 className="mt-2 font-serif text-2xl">Trilhas da v1</h2>
              <div className="mt-6 space-y-4">
                <div className="rounded-[22px] border border-border bg-panel-strong p-4">
                  <div className="flex items-center gap-3">
                    <FilePlus2 className="h-4 w-4 text-accent" />
                    <p className="font-semibold">Inserir Base</p>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted">Upload do Excel, criação do batch e leitura das decisões monocráticas do STJ.</p>
                </div>
                <div className="rounded-[22px] border border-border bg-panel-strong p-4">
                  <div className="flex items-center gap-3">
                    <SearchCheck className="h-4 w-4 text-accent" />
                    <p className="font-semibold">Analisar Petição</p>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted">Tela inicial preparada para receber o upload da petição e o fluxo RAG descrito no PRD.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
