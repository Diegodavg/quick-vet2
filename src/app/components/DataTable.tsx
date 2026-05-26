import type { ReactNode } from "react";

type DataColumn = {
  id: string;
  header: string;
  align?: "left" | "right";
};

type DataRow = {
  id: string;
  cells: Record<string, ReactNode>;
};

type DataTableProps = {
  columns: DataColumn[];
  rows: DataRow[];
  emptyLabel?: string;
};

export function DataTable({ columns, rows, emptyLabel = "Sem registros." }: DataTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-soft">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-950">
            <tr>
              {columns.map((column) => (
                <th
                  className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white/70 ${
                    column.align === "right" ? "text-right" : "text-left"
                  }`}
                  key={column.id}
                  scope="col"
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length > 0 ? (
              rows.map((row) => (
                <tr className="align-top transition hover:bg-cyan-50/50" key={row.id}>
                  {columns.map((column) => (
                    <td
                      className={`px-4 py-3 text-slate-700 ${
                        column.align === "right" ? "text-right" : "text-left"
                      }`}
                      key={column.id}
                    >
                      {row.cells[column.id]}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td className="px-4 py-6 text-center text-slate-500" colSpan={columns.length}>
                  {emptyLabel}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
