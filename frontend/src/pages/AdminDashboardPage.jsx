import React, { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import AdminLayout from "../layouts/AdminLayout";
import DashboardTable from "../components/admin/DashboardTable";
import FilterDropdown from "../components/admin/FilterDropdown";
import Pagination from "../components/admin/Pagination";
import StatusBadge from "../components/admin/StatusBadge";
import { getRoleOptions } from "../api/optionsApi";
import { getApiErrorMessage } from "../utils/apiError";

export default function AdminDashboardPage() {
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState("");
  const [roleOptions, setRoleOptions] = useState([]);

  useEffect(() => {
    let mounted = true;
    async function loadRoleOptions() {
      try {
        const rows = await getRoleOptions();
        if (!mounted) return;
        setRoleOptions(rows);
      } catch (error) {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.warn("[AdminDashboardPage] role options error", getApiErrorMessage(error, "Failed"));
        }
      }
    }
    loadRoleOptions();
    return () => {
      mounted = false;
    };
  }, []);

  const columns = useMemo(
    () => [
      { key: "mainInfo", title: "Thong tin chinh", render: (row) => row.mainInfo },
      { key: "role", title: "Vai tro" },
      { key: "status", title: "Trang thai", render: (row) => <StatusBadge status={row.status} /> },
      { key: "createdAt", title: "Ngay tao" },
      { key: "actions", title: "Thao tac", render: () => <span className="text-slate-400">-</span> },
    ],
    [],
  );

  return (
    <AdminLayout activeMenu="users" userName="Admin Root">
      <section className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Danh sach nguoi dung he thong</h1>
            <p className="mt-1 text-slate-500">
              Admin co quyen Them, Sua, Xoa va Phan quyen truc tiep tai day.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <FilterDropdown
              label="Loc du lieu"
              onChange={setRoleFilter}
              options={roleOptions}
              value={roleFilter}
            />
            <button
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-admin-border bg-white px-4 text-sm font-semibold text-slate-700"
              type="button"
            >
              <Download className="h-4 w-4" />
              Xuat bao cao
            </button>
          </div>
        </div>

        <DashboardTable columns={columns} rows={[]} />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-admin-border bg-white px-4 py-3">
          <p className="text-sm text-slate-500">Hien thi 0 ban ghi</p>
          <Pagination onPageChange={setPage} page={page} totalPages={1} />
        </div>
      </section>
    </AdminLayout>
  );
}
