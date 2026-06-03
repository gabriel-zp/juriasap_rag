type StatusBadgeProps = {
  status: string;
};

const statusMap: Record<string, string> = {
  uploaded: "bg-accent-soft text-accent",
  parsing: "bg-accent-soft text-accent",
  processing: "bg-accent-soft text-accent",
  completed: "bg-[rgba(65,97,76,0.12)] text-success",
  failed: "bg-[rgba(140,77,66,0.12)] text-danger",
  pending: "bg-[rgba(109,98,90,0.12)] text-muted",
  processed: "bg-[rgba(65,97,76,0.12)] text-success",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold tracking-[0.18em] uppercase ${statusMap[status] ?? "bg-[rgba(109,98,90,0.12)] text-muted"}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}
