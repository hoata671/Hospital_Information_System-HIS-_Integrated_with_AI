import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import AdminLayout from "../layouts/AdminLayout";
import DashboardTable from "../components/admin/DashboardTable";
import FilterDropdown from "../components/admin/FilterDropdown";
import Pagination from "../components/admin/Pagination";
import StatusBadge from "../components/admin/StatusBadge";
import ConfirmModal from "../components/admin/ConfirmModal";
import DepartmentFormModal from "../components/admin/DepartmentFormModal";
import {
  createAdminDepartment,
  deleteAdminDepartment,
  getAdminDepartments,
  updateAdminDepartment,
} from "../api/adminDepartmentApi";
import { getDepartmentStatusOptions } from "../api/optionsApi";
import { getApiErrorMessage } from "../utils/apiError";
import { useGlobalSearch } from "../hooks/useGlobalSearch";

export default function AdminDepartmentsPage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, page_size: 10, total: 0 });
  const { query, setFilter, setPage, debouncedSearch } = useGlobalSearch({ search: "", status: "", page: "1" });
  const search = query.search || "";
  const status = query.status || "";
  const [statusOptions, setStatusOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = async (page = meta.page) => {
    setLoading(true);
    try {
      const data = await getAdminDepartments({
        page,
        page_size: meta.page_size,
        search: debouncedSearch || undefined,
        status: status || undefined,
      });
      setItems(data.items || []);
      setMeta(data.meta || meta);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Khong tai duoc danh sach khoa."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(Number(query.page || 1));
  }, [debouncedSearch, status, query.page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let mounted = true;
    async function loadStatuses() {
      try {
        const rows = await getDepartmentStatusOptions();
        if (!mounted) return;
        setStatusOptions(rows || []);
      } catch {
        if (!mounted) return;
        setStatusOptions([]);
      }
    }
    loadStatuses();
    return () => {
      mounted = false;
    };
  }, []);

  const columns = useMemo(
    () => [
      { key: "name", title: "Ten khoa" },
      { key: "location", title: "Vi tri" },
      { key: "description", title: "Mo ta" },
      { key: "status", title: "Trang thai", render: (row) => <StatusBadge status={row.status} /> },
      {
        key: "actions",
        title: "Thao tac",
        render: (row) => (
          <div className="space-x-2">
            <button className="text-blue-600" onClick={() => { setEditing(row); setOpenForm(true); }}>Sua</button>
            <button className="text-rose-600" onClick={() => setDeleting(row)}>Xoa</button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <AdminLayout activeMenu="departments" userName="Admin Root" searchValue={search} onSearchChange={(value) => setFilter("search", value)}>
      <section className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Quan ly khoa phong</h1>
          <button className="rounded-xl bg-admin-dark px-4 py-2 text-white" onClick={() => { setEditing(null); setOpenForm(true); }}>
            Them khoa
          </button>
        </div>
        <div className="flex gap-2">
          <FilterDropdown label="Loc trang thai" value={status} onChange={(value) => setFilter("status", value)} options={statusOptions} />
        </div>
        <DashboardTable columns={columns} rows={items} loading={loading} emptyText="Khong co du lieu." />
        <div className="mt-auto flex justify-end pt-1">
          <Pagination page={meta.page} totalPages={Math.ceil((meta.total || 0) / (meta.page_size || 10)) || 1} onPageChange={setPage} disabled={loading} />
        </div>

        <DepartmentFormModal
          open={openForm}
          initialData={editing}
          loading={saving}
          statusOptions={statusOptions}
          onClose={() => setOpenForm(false)}
          onSubmit={async (form) => {
            setSaving(true);
            try {
              if (editing) await updateAdminDepartment(editing.id, form);
              else await createAdminDepartment(form);
              toast.success("Luu thanh cong.");
              setOpenForm(false);
              load();
            } catch (error) {
              toast.error(getApiErrorMessage(error, "Khong the luu khoa."));
            } finally {
              setSaving(false);
            }
          }}
        />

        <ConfirmModal
          open={Boolean(deleting)}
          title="Xoa khoa"
          message="He thong se chan neu con bac si/lich hen active."
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deleteAdminDepartment(deleting.id);
              toast.success("Da xoa khoa.");
              setDeleting(null);
              load();
            } catch (error) {
              toast.error(getApiErrorMessage(error, "Khong the xoa khoa."));
            }
          }}
        />
      </section>
    </AdminLayout>
  );
}
