import { useState, type ReactNode } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type SortingState,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "./ui/button.js";

export type Column<T> = ColumnDef<T>;
export type PageState = { page: number; sort: string; descending: boolean };
export type ServerTable = {
  state: PageState;
  total: number;
  onChange: (s: PageState) => void;
};
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  label,
  empty,
  pageSize = 10,
  server,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  label: string;
  empty: ReactNode;
  pageSize?: number;
  server?: ServerTable;
}) {
  if (!Number.isSafeInteger(pageSize) || pageSize < 1)
    throw new RangeError("pageSize must be a positive integer");
  if (
    server &&
    (!Number.isSafeInteger(server.total) ||
      server.total < 0 ||
      !Number.isSafeInteger(server.state.page) ||
      server.state.page < 0)
  )
    throw new RangeError("Invalid server total or page");
  const [localPage, setLocalPage] = useState(0);
  const localPagination = {
    pageIndex: Math.min(
      localPage,
      Math.max(0, Math.ceil(rows.length / pageSize) - 1),
    ),
    pageSize,
  };
  const [sorting, setSorting] = useState<SortingState>([]);
  // React Compiler is not enabled. TanStack Table v8 uses a mutable table instance.
  // oxlint-disable-next-line react/incompatible-library
  const table = useReactTable({
    columns,
    data: rows,
    getRowId: rowKey,
    manualPagination: !!server,
    manualSorting: !!server,
    rowCount: server?.total,
    state: server
      ? {
          sorting: server.state.sort
            ? [{ id: server.state.sort, desc: server.state.descending }]
            : [],
          pagination: { pageIndex: server.state.page, pageSize },
        }
      : { sorting, pagination: localPagination },
    enableMultiSort: false,
    ...(server
      ? {
          onPaginationChange: (update) => {
            const next =
              typeof update === "function"
                ? update({ pageIndex: server.state.page, pageSize })
                : update;
            server.onChange({ ...server.state, page: next.pageIndex });
          },
        }
      : {
          onPaginationChange: (update) => {
            const next =
              typeof update === "function" ? update(localPagination) : update;
            setLocalPage(next.pageIndex);
          },
        }),
    onSortingChange: server
      ? (update) => {
          const next =
            typeof update === "function"
              ? update(
                  server.state.sort
                    ? [{ id: server.state.sort, desc: server.state.descending }]
                    : [],
                )
              : update;
          server.onChange({
            page: 0,
            sort: next[0]?.id ?? "",
            descending: next[0]?.desc ?? false,
          });
        }
      : setSorting,

    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const total = server?.total ?? rows.length;
  const { pageIndex, pageSize: size } = table.getState().pagination;
  const start = pageIndex * size;
  return (
    <div className="sm-table">
      <table aria-label={label}>
        <thead>
          {table.getHeaderGroups().map((g) => (
            <tr key={g.id}>
              {g.headers.map((h) => {
                const sorted = h.column.getIsSorted();
                const content = flexRender(
                  h.column.columnDef.header,
                  h.getContext(),
                );
                return (
                  <th
                    key={h.id}
                    colSpan={h.colSpan}
                    scope={h.colSpan > 1 ? "colgroup" : "col"}
                    aria-sort={
                      sorted === "asc"
                        ? "ascending"
                        : sorted === "desc"
                          ? "descending"
                          : undefined
                    }
                  >
                    {h.isPlaceholder ? null : h.column.getCanSort() ? (
                      <button
                        type="button"
                        onClick={h.column.getToggleSortingHandler()}
                      >
                        {content}
                        {sorted === "desc" ? (
                          <ArrowDown />
                        ) : sorted === "asc" ? (
                          <ArrowUp />
                        ) : (
                          <ArrowUpDown />
                        )}
                      </button>
                    ) : (
                      content
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((r) => (
            <tr key={r.id}>
              {r.getVisibleCells().map((c) => (
                <td
                  data-column={c.column.id}
                  data-label={
                    typeof c.column.columnDef.header === "string"
                      ? c.column.columnDef.header
                      : ""
                  }
                  key={c.id}
                >
                  {flexRender(c.column.columnDef.cell, c.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <output className="block p-10 text-center text-muted-foreground">
          {empty}
        </output>
      )}
      {total > 0 && (
        <div className="flex justify-end items-center gap-3 p-3">
          <span className="mr-auto text-muted-foreground">
            {start + 1}–{Math.min(total, start + size)} of {total}
          </span>
          {total > size && (
            <>
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
                aria-label="Previous page"
              >
                <ChevronLeft />
              </Button>
              {table.getState().pagination.pageIndex + 1} /{" "}
              {table.getPageCount()}
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
                aria-label="Next page"
              >
                <ChevronRight />
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
