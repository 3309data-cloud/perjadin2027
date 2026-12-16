/** Kondisi kosong = ajakan bertindak: jelaskan apa yang terjadi dan langkah berikutnya. */
export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-surface border border-dashed border-line-strong px-5 py-10 text-center">
      <p className="text-heading font-bold">{title}</p>
      {children && <p className="mx-auto mt-1.5 max-w-sm text-ink-soft">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
