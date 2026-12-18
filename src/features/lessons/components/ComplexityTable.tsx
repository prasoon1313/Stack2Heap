interface ComplexityRow {
  name: string;
  best: string;
  average: string;
  worst: string;
  space: string;
}

export function ComplexityTable({ rows = [] }: { rows?: ComplexityRow[] }) {
  return (
    <div className="my-6 overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
            <th className="px-4 py-3 font-semibold">Operation / Algorithm</th>
            <th className="px-4 py-3 font-semibold">Best</th>
            <th className="px-4 py-3 font-semibold">Average</th>
            <th className="px-4 py-3 font-semibold">Worst</th>
            <th className="px-4 py-3 font-semibold">Space</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.name}
              className="border-b border-border/60 last:border-0 hover:bg-muted/25"
            >
              <td className="px-4 py-3 font-medium text-foreground">
                {row.name}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-emerald-500 dark:text-emerald-400">
                {row.best}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-amber-500 dark:text-amber-400">
                {row.average}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-rose-500 dark:text-rose-400">
                {row.worst}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-cyan-500 dark:text-cyan-400">
                {row.space}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
