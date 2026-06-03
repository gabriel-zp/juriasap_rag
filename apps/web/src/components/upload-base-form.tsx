"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, UploadCloud } from "lucide-react";

export function UploadBaseForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (formData: FormData) => {
    setMessage(null);
    const response = await fetch("/api/import-base", {
      method: "POST",
      body: formData,
    });

    const payload = (await response.json()) as { error?: string; batch_id?: string; rows_imported?: number };

    if (!response.ok) {
      setMessage(payload.error ?? "Nao foi possivel importar o arquivo.");
      return;
    }

    setMessage(`Base enviada com sucesso. Batch ${payload.batch_id} criado com ${payload.rows_imported ?? 0} linhas.`);
    formRef.current?.reset();
    router.refresh();
  };

  return (
    <div className="glass-panel rounded-[28px] p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <UploadCloud className="h-5 w-5" />
        </div>
        <div className="space-y-2">
          <h2 className="font-serif text-2xl">Inserir nova base</h2>
          <p className="max-w-2xl text-sm leading-7 text-muted">
            Envie um arquivo Excel com decisões e registros do STJ. A importação cria um batch no Supabase e aciona o pipeline de processamento.
          </p>
        </div>
      </div>

      <form
        ref={formRef}
        className="mt-8 grid gap-5"
        action={(formData) => startTransition(() => void handleSubmit(formData))}
      >
        <div className="grid gap-2">
          <label htmlFor="file" className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">
            Arquivo Excel
          </label>
          <input
            id="file"
            name="file"
            type="file"
            accept=".xlsx"
            required
            className="rounded-2xl border border-border bg-panel-strong px-4 py-4 text-sm text-foreground outline-none transition focus:border-accent"
          />
        </div>

        <div className="grid gap-2 sm:max-w-[220px]">
          <label htmlFor="limit" className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">
            Limite inicial
          </label>
          <input
            id="limit"
            name="limit"
            type="number"
            min={1}
            max={50}
            defaultValue={50}
            className="rounded-2xl border border-border bg-panel-strong px-4 py-4 text-sm text-foreground outline-none transition focus:border-accent"
          />
        </div>

        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background transition hover:opacity-92 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
            {isPending ? "Enviando..." : "Enviar base"}
          </button>
          {message ? <p className="text-sm leading-6 text-muted">{message}</p> : null}
        </div>
      </form>
    </div>
  );
}
