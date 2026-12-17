import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import AdminLayout from "../layouts/AdminLayout";
import DashboardTable from "../components/admin/DashboardTable";
import FilterDropdown from "../components/admin/FilterDropdown";
import Pagination from "../components/admin/Pagination";
import StatusBadge from "../components/admin/StatusBadge";
import ConfirmModal from "../components/admin/ConfirmModal";
import UserFormModal from "../components/admin/UserFormModal";
import {
  createAdminPatient,
  deleteAdminPatient,
  getAdminPatients,
  updateAdminPatient,
} from "../api/adminPatientApi";
import { getUserStatusOptions } from "../api/optionsApi";
import { getApiErrorMessage } from "../utils/apiError";
import { useGlobalSearch } from "../hooks/useGlobalSearch";

export default function AdminPatientsPage() {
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
      const data = await getAdminPatients({
        page,
        page_size: meta.page_size,
        search: debouncedSearch || undefined,
        status: status || undefined,
      });
      setItems(data.items || []);
      setMeta(data.meta || meta);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Khong tai duoc danh sach benh nhan."));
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
        const rows = await getUserStatusOptions();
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
      {
        key: "full_name",
        title: "Benh nhan",
        render: (row) => (
          <div>
            <p className="font-semibold">{row.full_name}</p>
            <p className="text-xs text-slate-500">{row.email}</p>
          </div>
        ),
      },
      { key: "phone_number", title: "Dien thoai" },
      { key: "patient_id", title: "Ma BN" },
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
    <AdminLayout activeMenu="patients" userName="Admin Root" searchValue={search} onSearchChange={(value) => setFilter("search", value)}>
      <section className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Quan ly benh nhan</h1>
          <button className="rounded-xl bg-admin-dark px-4 py-2 text-white" onClick={() => { setEditing(null); setOpenForm(true); }}>
            Them benh nhan
          </button>
        </div>
        <div className="flex gap-2">
          <FilterDropdown label="Loc trang thai" value={status} onChange={(value) => setFilter("status", value)} options={statusOptions} />
        </div>
        <DashboardTable columns={columns} rows={items} loading={loading} emptyText="Khong co du lieu." />
        <div className="mt-auto flex justify-end pt-1">
          <Pagination page={meta.page} totalPages={Math.ceil((meta.total || 0) / (meta.page_size || 10)) || 1} onPageChange={setPage} disabled={loading} />
        </div>

        <UserFormModal
          open={openForm}
          mode={editing ? "update" : "create"}
          type="patient"
          initialData={editing}
          loading={saving}
          statusOptions={statusOptions}
          onClose={() => setOpenForm(false)}
          onSubmit={async (form) => {
            setSaving(true);
            try {
              if (editing) await updateAdminPatient(editing.id, form);
              else await createAdminPatient(form);
              toast.success("Luu thanh cong.");
              setOpenForm(false);
              load();
            } catch (error) {
              toast.error(getApiErrorMessage(error, "Khong the luu benh nhan."));
            } finally {
              setSaving(false);
            }
          }}
        />

        <ConfirmModal
          open={Boolean(deleting)}
          title="Xoa mem benh nhan"
          message="Tai khoan lien ket se bi vo hieu hoa."
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deleteAdminPatient(deleting.id);
              toast.success("Da vo hieu hoa benh nhan.");
              setDeleting(null);
              load();
            } catch (error) {
              toast.error(getApiErrorMessage(error, "Khong the xoa benh nhan."));
            }
          }}
        />
      </section>
    </AdminLayout>
  );
}
