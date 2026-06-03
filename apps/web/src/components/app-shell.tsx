import Link from "next/link";
import { ArrowRight, FilePlus2, LayoutGrid, Scale, Search } from "lucide-react";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/bases", label: "Inserir Base", icon: FilePlus2 },
  { href: "/petitions/new", label: "Analisar Petição", icon: Search },
];

type AppShellProps = {
  currentPath: string;
  children: React.ReactNode;
};

export function AppShell({ currentPath, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-6 px-4 py-4 lg:flex-row lg:px-6">
        <aside className="flex w-full shrink-0 flex-col rounded-[32px] border border-black/15 bg-[#111418] p-6 text-[#f7f1ea] shadow-[0_24px_60px_rgba(10,12,16,0.35)] lg:min-h-[calc(100vh-2rem)] lg:w-[300px]">
          <div className="space-y-4 border-b border-white/10 pb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                  <Scale className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-serif text-2xl">Juriasap</p>
                  <p className="text-xs uppercase tracking-[0.28em] text-white/55">Decision Intelligence</p>
                </div>
              </div>
            </div>
            <p className="text-sm leading-7 text-[rgba(247,241,234,0.82)]">
              Camada jurídica para ingestão de bases decisórias e análise técnica de petições com base em padrões documentados.
            </p>
          </div>

          <nav className="mt-6 flex flex-1 flex-col gap-2">
            {navigation.map(({ href, label, icon: Icon }) => {
              const active = currentPath === href || currentPath.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`group flex items-center gap-3 rounded-2xl px-4 py-3 transition ${
                    active
                      ? "border border-[#f3e8da] bg-[#f3e8da] !text-[#121418] shadow-[0_10px_24px_rgba(0,0,0,0.22)]"
                      : "border border-white/8 bg-white/7 text-[#f7f1ea] hover:border-white/16 hover:bg-white/12 hover:text-white"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-[#121418]" : "text-[#f7f1ea] group-hover:text-white"}`} />
                  <span className={`text-sm font-medium ${active ? "text-[#121418]" : "text-[#f7f1ea] group-hover:text-white"}`}>{label}</span>
                  <ArrowRight className={`ml-auto h-4 w-4 transition ${active ? "opacity-100 text-[#121418]" : "opacity-0 text-[#f7f1ea] group-hover:opacity-90 group-hover:text-white"}`} />
                </Link>
              );
            })}
          </nav>

          <div className="rounded-[24px] border border-white/10 bg-white/8 p-5 text-sm text-[#f7f1ea] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-white/55">Próxima etapa</p>
            <p className="mt-3 leading-7">
              Após a interface base, a próxima frente é conectar o fluxo de análise da petição ao pipeline RAG do PRD.
            </p>
          </div>
        </aside>

        <main className="glass-panel min-h-[calc(100vh-2rem)] flex-1 rounded-[32px] p-6 md:p-8 lg:p-10">
          {children}
        </main>
      </div>
    </div>
  );
}
