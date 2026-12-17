import React, { memo } from "react";

function DashboardTable({
  columns = [],
  rows = [],
  rowKey = "id",
  emptyText = "Chua co du lieu.",
  loading = false,
  skeletonRows = 6,
  compact = true,
}) {
  const renderSkeleton = () =>
    Array.from({ length: skeletonRows }).map((_, index) => (
      <tr className="border-t border-slate-100" key={`skeleton-${index}`}>
        {columns.map((column) => (
          <td className={`px-5 ${compact ? "py-3" : "py-4"}`} key={column.key}>
            <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
          </td>
        ))}
      </tr>
    ));

  return (
    <div className="flex h-full min-h-[calc(100vh-24rem)] min-w-0 w-full max-w-none flex-col overflow-hidden rounded-2xl border border-admin-border bg-white md:min-h-[calc(100vh-22rem)]">
      <div className="h-full min-w-0 w-full flex-1 overflow-x-auto overflow-y-auto">
        <table className="w-full min-w-[760px] table-auto">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((column) => (
                <th
                  className={`px-4 ${compact ? "py-3" : "py-4"} whitespace-nowrap text-left text-xs font-bold uppercase tracking-wide text-slate-400 sm:px-5`}
                  key={column.key}
                >
                  {column.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              renderSkeleton()
            ) : rows.length === 0 ? (
              <tr>
                <td className="px-4 py-16 text-center text-sm text-slate-500 sm:px-5" colSpan={columns.length || 1}>
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr className="border-t border-slate-100" key={row[rowKey]}>
                  {columns.map((column) => (
                    <td className={`px-4 ${compact ? "py-3" : "py-4"} align-top text-sm text-slate-700 sm:px-5`} key={column.key}>
                      {column.render ? (
                        <div className="min-w-0">{column.render(row)}</div>
                      ) : (
                        <div className="max-w-full truncate break-words" title={String(row[column.key] ?? "")}>
                          {String(row[column.key] ?? "-")}
                        </div>
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default memo(DashboardTable);
