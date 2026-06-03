import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { getBatches } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function NewPetitionPage() {
  const batches = await getBatches();

  return (
    <AppShell currentPath="/petitions/new">
      <div className="space-y-10">
        <PageHeader
          eyebrow="Petição"
          title="Preparar análise da petição"
          description="Monte a entrada da futura análise RAG escolhendo a base decisória, enviando o arquivo da petição e confirmando os metadados mínimos do caso."
        />

        <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="glass-panel rounded-[28px] p-6">
            <div className="border-b border-border pb-4">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Upload inicial</p>
              <h2 className="mt-2 font-serif text-2xl">Analisar Petição</h2>
            </div>

            <form className="mt-6 grid gap-5">
              <div className="grid gap-2">
                <label className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Arquivo da petição</label>
                <input type="file" accept=".pdf,.doc,.docx,.txt" className="rounded-2xl border border-border bg-panel-strong px-4 py-4 text-sm" />
              </div>

              <div className="grid gap-2">
                <label className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Ou cole o texto</label>
                <textarea rows={10} placeholder="Cole aqui o conteúdo da petição para a próxima etapa do MVP." className="rounded-2xl border border-border bg-panel-strong px-4 py-4 text-sm outline-none focus:border-accent" />
              </div>

              <div className="grid gap-2">
                <label className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Base decisória</label>
                <select className="rounded-2xl border border-border bg-panel-strong px-4 py-4 text-sm outline-none focus:border-accent">
                  <option value="">Selecione um batch concluído</option>
                  {batches
                    .filter((batch) => batch.status === "completed")
                    .map((batch) => (
                      <option key={batch.id} value={batch.id}>
                        {batch.file_name} · {batch.processed_rows_count}/{batch.imported_rows_count}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-2">
                  <label className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Tribunal informado</label>
                  <input type="text" placeholder="Ex.: TJPR" className="rounded-2xl border border-border bg-panel-strong px-4 py-4 text-sm outline-none focus:border-accent" />
                </div>
                <div className="grid gap-2">
                  <label className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Julgador informado</label>
                  <input type="text" placeholder="Ex.: Ricardo Villas Bôas Cueva" className="rounded-2xl border border-border bg-panel-strong px-4 py-4 text-sm outline-none focus:border-accent" />
                </div>
              </div>

              <button type="button" className="inline-flex w-fit items-center justify-center rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background opacity-70">
                Iniciar análise (próxima etapa)
              </button>
            </form>
          </div>

          <div className="glass-panel rounded-[28px] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">Próximo módulo</p>
            <h2 className="mt-2 font-serif text-2xl">Leitura do PRD</h2>
            <div className="mt-5 space-y-4 text-sm leading-7 text-muted">
              <p>A análise vai usar a base enriquecida como memória jurídica e montar contexto controlado para o modelo de linguagem.</p>
              <p>Nesta fase visual, a tela já prepara os campos certos: upload, base escolhida, julgador e tribunal informados.</p>
              <p>Quando o módulo de análise entrar, esta página evolui para salvar a petição, criar jobs e renderizar a visão final do score e riscos.</p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
