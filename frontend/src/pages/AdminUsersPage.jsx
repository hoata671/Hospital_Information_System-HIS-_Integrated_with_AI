import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import AdminLayout from "../layouts/AdminLayout";
import DashboardTable from "../components/admin/DashboardTable";
import FilterDropdown from "../components/admin/FilterDropdown";
import Pagination from "../components/admin/Pagination";
import StatusBadge from "../components/admin/StatusBadge";
import ConfirmModal from "../components/admin/ConfirmModal";
import UserFormModal from "../components/admin/UserFormModal";
import { createAdminUser, deleteAdminUser, getAdminUsers, updateAdminUser } from "../api/adminUserApi";
import { getRoleOptions, getUserStatusOptions } from "../api/optionsApi";
import { getApiErrorMessage } from "../utils/apiError";
import { useGlobalSearch } from "../hooks/useGlobalSearch";

export default function AdminUsersPage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, page_size: 10, total: 0 });
  const { query, setFilter, setPage, debouncedSearch } = useGlobalSearch({ search: "", role: "", status: "", page: "1" });
  const search = query.search || "";
  const role = query.role || "";
  const status = query.status || "";
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [roleOptions, setRoleOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);

  const load = async (page = meta.page) => {
    setLoading(true);
    try {
      const data = await getAdminUsers({
        page,
        page_size: meta.page_size,
        search: debouncedSearch || undefined,
        role: role || undefined,
        status: status || undefined,
      });
      setItems(data.items || []);
      setMeta(data.meta || meta);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Khong tai duoc danh sach nguoi dung."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(Number(query.page || 1));
  }, [debouncedSearch, role, status, query.page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let mounted = true;
    async function loadFilterOptions() {
      try {
        const [roles, statuses] = await Promise.all([getRoleOptions(), getUserStatusOptions()]);
        if (!mounted) return;
        setRoleOptions(roles || []);
        setStatusOptions(statuses || []);
      } catch {
        if (!mounted) return;
        setRoleOptions([]);
        setStatusOptions([]);
      }
    }
    loadFilterOptions();
    return () => {
      mounted = false;
    };
  }, []);

  const columns = useMemo(
    () => [
      {
        key: "username",
        title: "Thong tin chinh",
        render: (row) => (
          <div>
            <p className="font-semibold">{row.username}</p>
            <p className="text-xs text-slate-500">{row.email}</p>
          </div>
        ),
      },
      { key: "role", title: "Vai tro", render: (row) => <StatusBadge status={row.role} /> },
      { key: "status", title: "Trang thai", render: (row) => <StatusBadge status={row.status} /> },
      {
        key: "created_at",
        title: "Ngay tao",
        render: (row) => (row.created_at ? new Date(row.created_at).toLocaleDateString("vi-VN") : "-"),
      },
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
    <AdminLayout activeMenu="users" userName="Admin Root" searchValue={search} onSearchChange={(value) => setFilter("search", value)}>
      <section className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Quan ly nguoi dung</h1>
          <button className="rounded-xl bg-admin-dark px-4 py-2 text-white" onClick={() => { setEditing(null); setOpenForm(true); }}>
            Them nguoi dung
          </button>
        </div>

        <div className="flex gap-2">
          <FilterDropdown label="Loc vai tro" value={role} onChange={(value) => setFilter("role", value)} options={roleOptions} />
          <FilterDropdown label="Loc trang thai" value={status} onChange={(value) => setFilter("status", value)} options={statusOptions} />
        </div>

        <DashboardTable columns={columns} rows={items} loading={loading} emptyText="Khong co du lieu." />

        <div className="mt-auto flex justify-end pt-1">
          <Pagination page={meta.page} totalPages={Math.ceil((meta.total || 0) / (meta.page_size || 10)) || 1} onPageChange={setPage} disabled={loading} />
        </div>

        <UserFormModal
          open={openForm}
          mode={editing ? "update" : "create"}
          type="user"
          initialData={editing}
          loading={saving}
          roleOptions={roleOptions}
          statusOptions={statusOptions}
          onClose={() => setOpenForm(false)}
          onSubmit={async (form) => {
            setSaving(true);
            try {
              if (editing) await updateAdminUser(editing.id, form);
              else await createAdminUser(form);
              toast.success("Luu thanh cong.");
              setOpenForm(false);
              load();
            } catch (error) {
              toast.error(getApiErrorMessage(error, "Khong the luu nguoi dung."));
            } finally {
              setSaving(false);
            }
          }}
        />

        <ConfirmModal
          open={Boolean(deleting)}
          title="Xoa mem nguoi dung"
          message="Tai khoan se bi vo hieu hoa (soft delete)."
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deleteAdminUser(deleting.id);
              toast.success("Da vo hieu hoa nguoi dung.");
              setDeleting(null);
              load();
            } catch (error) {
              toast.error(getApiErrorMessage(error, "Khong the xoa nguoi dung."));
            }
          }}
        />
      </section>
    </AdminLayout>
  );
}
