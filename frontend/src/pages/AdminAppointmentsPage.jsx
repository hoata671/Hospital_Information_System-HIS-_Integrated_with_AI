import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import AdminLayout from "../layouts/AdminLayout";
import DashboardTable from "../components/admin/DashboardTable";
import FilterDropdown from "../components/admin/FilterDropdown";
import Pagination from "../components/admin/Pagination";
import StatusBadge from "../components/admin/StatusBadge";
import ConfirmModal from "../components/admin/ConfirmModal";
import AppointmentFormModal from "../components/admin/AppointmentFormModal";
import {
  createAdminAppointment,
  deleteAdminAppointment,
  getAdminAppointments,
  updateAdminAppointment,
} from "../api/adminAppointmentApi";
import { getAppointmentStatusOptions } from "../api/optionsApi";
import { getApiErrorMessage } from "../utils/apiError";
import { useGlobalSearch } from "../hooks/useGlobalSearch";

export default function AdminAppointmentsPage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, page_size: 10, total: 0 });
  const { query, setFilter, setPage, debouncedSearch } = useGlobalSearch({
    search: "",
    status: "",
    appointment_date: "",
    page: "1",
  });
  const search = query.search || "";
  const status = query.status || "";
  const appointmentDate = query.appointment_date || "";
  const [statusOptions, setStatusOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = async (page = meta.page) => {
    setLoading(true);
    try {
      const data = await getAdminAppointments({
        page,
        page_size: meta.page_size,
        search: debouncedSearch || undefined,
        status: status || undefined,
        appointment_date: appointmentDate || undefined,
      });
      setItems(data.items || []);
      setMeta(data.meta || meta);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Khong tai duoc lich hen."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(Number(query.page || 1));
  }, [debouncedSearch, status, appointmentDate, query.page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let mounted = true;
    async function loadStatuses() {
      try {
        const rows = await getAppointmentStatusOptions();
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
      { key: "doctor_name", title: "Bac si" },
      { key: "department_name", title: "Khoa" },
      { key: "appointment_date", title: "Ngay kham" },
      { key: "time_slot", title: "Gio kham" },
      { key: "status", title: "Trang thai", render: (row) => <StatusBadge status={row.status} /> },
      {
        key: "actions",
        title: "Thao tac",
        render: (row) => (
          <div className="space-x-2">
            <button className="text-blue-600" onClick={() => { setEditing(row); setOpenForm(true); }}>
              Sua
            </button>
            <button className="text-rose-600" onClick={() => setDeleting(row)}>
              Xoa
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <AdminLayout activeMenu="appointments" userName="Admin Root" searchValue={search} onSearchChange={(value) => setFilter("search", value)}>
      <section className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Quan ly lich kham</h1>
          <button className="rounded-xl bg-admin-dark px-4 py-2 text-white" onClick={() => { setEditing(null); setOpenForm(true); }}>
            Them lich hen
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <FilterDropdown label="Loc trang thai" value={status} onChange={(value) => setFilter("status", value)} options={statusOptions} />
          <input className="rounded-xl border px-3 py-2 text-sm" type="date" value={appointmentDate} onChange={(e) => setFilter("appointment_date", e.target.value)} />
        </div>
        <DashboardTable columns={columns} rows={items} loading={loading} emptyText="Khong co du lieu." />
        <div className="mt-auto flex justify-end pt-1">
          <Pagination page={meta.page} totalPages={Math.ceil((meta.total || 0) / (meta.page_size || 10)) || 1} onPageChange={setPage} disabled={loading} />
        </div>

        <AppointmentFormModal
          open={openForm}
          initialData={editing}
          loading={saving}
          onClose={() => setOpenForm(false)}
          onSubmit={async (form) => {
            setSaving(true);
            try {
              if (editing) await updateAdminAppointment(editing.id, form);
              else await createAdminAppointment(form);
              toast.success("Luu lich hen thanh cong.");
              setOpenForm(false);
              load();
            } catch (error) {
              toast.error(getApiErrorMessage(error, "Khong the luu lich hen."));
            } finally {
              setSaving(false);
            }
          }}
        />

        <ConfirmModal
          open={Boolean(deleting)}
          title="Xoa lich hen"
          message="Thao tac nay se xoa ban ghi lich hen."
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deleteAdminAppointment(deleting.id);
              toast.success("Da xoa lich hen.");
              setDeleting(null);
              load();
            } catch (error) {
              toast.error(getApiErrorMessage(error, "Khong the xoa lich hen."));
            }
          }}
        />
      </section>
    </AdminLayout>
  );
}
