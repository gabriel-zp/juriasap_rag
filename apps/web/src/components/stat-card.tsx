type StatCardProps = {
  label: string;
  value: string;
  note: string;
};

export function StatCard({ label, value, note }: StatCardProps) {
  return (
    <div className="glass-panel rounded-[28px] p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.26em] text-muted">{label}</p>
      <p className="mt-5 font-serif text-4xl text-foreground">{value}</p>
      <p className="mt-3 text-sm leading-6 text-muted">{note}</p>
    </div>
  );
}
