import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import AdminLayout from "../layouts/AdminLayout";
import DashboardTable from "../components/admin/DashboardTable";
import FilterDropdown from "../components/admin/FilterDropdown";
import Pagination from "../components/admin/Pagination";
import ConfirmModal from "../components/admin/ConfirmModal";
import KnowledgeFormModal from "../components/admin/KnowledgeFormModal";
import TagAutocomplete from "../components/admin/TagAutocomplete";
import {
  createAdminKnowledge,
  createKnowledgeFromMedicalRecord,
  deleteAdminKnowledge,
  getAdminKnowledge,
  searchKnowledgeTags,
  searchMedicalRecordsForKnowledge,
  updateAdminKnowledge,
} from "../api/adminKnowledgeApi";
import { getKnowledgeSourceOptions } from "../api/optionsApi";
import { getApiErrorMessage } from "../utils/apiError";
import { useGlobalSearch } from "../hooks/useGlobalSearch";

function parseTagQuery(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function normalizeTags(tags) {
  return [...new Set((tags || []).map((item) => String(item || "").trim().toLowerCase()).filter(Boolean))];
}

export default function AdminKnowledgePage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, page_size: 10, total: 0 });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [recordSearch, setRecordSearch] = useState("");
  const [recordLoading, setRecordLoading] = useState(false);
  const [recordItems, setRecordItems] = useState([]);
  const [sourceOptions, setSourceOptions] = useState([]);

  const { query, setFilter, setPage, debouncedSearch } = useGlobalSearch({
    search: "",
    source: "",
    tag: "",
    page: "1",
  });

  const search = query.search || "";
  const source = query.source || "";
  const tagQuery = query.tag || "";
  const selectedFilterTags = useMemo(() => parseTagQuery(tagQuery), [tagQuery]);

  const load = async (page = Number(query.page || 1)) => {
    setLoading(true);
    try {
      const data = await getAdminKnowledge({
        page,
        page_size: meta.page_size,
        search: debouncedSearch || undefined,
        source: source || undefined,
        tag: tagQuery || undefined,
      });
      setItems(data.items || []);
      setMeta(data.meta || { page: 1, page_size: 10, total: 0 });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Khong tai duoc tri thuc."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(Number(query.page || 1));
  }, [debouncedSearch, source, tagQuery, query.page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const keyword = recordSearch.trim();
    if (!keyword) {
      setRecordItems([]);
      return;
    }
    const timer = setTimeout(async () => {
      setRecordLoading(true);
      try {
        const rows = await searchMedicalRecordsForKnowledge(keyword, 10);
        setRecordItems(rows || []);
      } catch {
        setRecordItems([]);
      } finally {
        setRecordLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [recordSearch]);

  useEffect(() => {
    let mounted = true;
    async function loadSources() {
      try {
        const rows = await getKnowledgeSourceOptions();
        if (!mounted || !rows?.length) return;
        setSourceOptions(rows);
      } catch {
        // keep fallback
      }
    }
    loadSources();
    return () => {
      mounted = false;
    };
  }, []);

  const columns = useMemo(
    () => [
      {
        key: "title",
        title: "Tieu de",
        render: (row) => (
          <p className="truncate font-semibold text-slate-800" title={row.title}>
            {row.title}
          </p>
        ),
      },
      {
        key: "content",
        title: "Noi dung",
        render: (row) => (
          <div className="min-w-0">
            <p className="overflow-hidden text-sm text-slate-600 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] break-words">
              {row.content}
            </p>
            <button
              className="mt-1 text-xs font-medium text-blue-600"
              onClick={() => setPreviewItem(row)}
              type="button"
            >
              Xem chi tiet
            </button>
          </div>
        ),
      },
      {
        key: "source",
        title: "Nguon",
        render: (row) => <span className="truncate">{row.source}</span>,
      },
      {
        key: "tags",
        title: "Tags",
        render: (row) => {
          const tags = Array.isArray(row.tags) ? row.tags : [];
          const visible = tags.slice(0, 3);
          const hiddenCount = Math.max(0, tags.length - visible.length);
          return (
            <div className="flex min-w-0 max-w-full items-center gap-1 overflow-hidden">
              {visible.map((tag) => (
                <span
                  className="truncate rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700"
                  key={tag}
                  title={tag}
                >
                  {tag}
                </span>
              ))}
              {hiddenCount > 0 && <span className="text-xs text-slate-500">+{hiddenCount}</span>}
            </div>
          );
        },
      },
      {
        key: "actions",
        title: "Thao tac",
        render: (row) => (
          <div className="space-x-2">
            <button
              className="text-blue-600"
              onClick={() => {
                setEditing(row);
                setOpenForm(true);
              }}
              type="button"
            >
              Sua
            </button>
            <button className="text-rose-600" onClick={() => setDeleting(row)} type="button">
              Xoa
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  const totalPages = Math.max(1, Math.ceil((meta.total || 0) / (meta.page_size || 10)));

  return (
    <AdminLayout
      activeMenu="knowledge"
      userName="Admin Root"
      searchValue={search}
      onSearchChange={(value) => setFilter("search", value)}
    >
      <section className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-slate-800">Quan ly Tri thuc AI</h1>
          <button
            className="rounded-xl bg-admin-dark px-4 py-2 text-white"
            onClick={() => {
              setEditing(null);
              setOpenForm(true);
            }}
            type="button"
          >
            Them tri thuc
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <FilterDropdown
            label="Loc source"
            options={sourceOptions}
            onChange={(value) => setFilter("source", value)}
            value={source}
          />
          <TagAutocomplete
            fetchSuggestions={searchKnowledgeTags}
            onChange={(tags) => setFilter("tag", normalizeTags(tags).join(","))}
            placeholder="Loc theo tags"
            value={selectedFilterTags}
          />
          <div className="rounded-xl border border-admin-border bg-white p-2">
            <input
              className="w-full rounded-lg border border-admin-border px-3 py-2 text-sm"
              onChange={(event) => setRecordSearch(event.target.value)}
              placeholder="Tim benh an theo symptoms / diagnosis..."
              value={recordSearch}
            />
            <div className="mt-2 max-h-48 overflow-y-auto">
              {recordLoading && <p className="px-2 py-1 text-xs text-slate-500">Dang tim benh an...</p>}
              {!recordLoading && recordSearch && recordItems.length === 0 && (
                <p className="px-2 py-1 text-xs text-slate-500">Khong tim thay benh an phu hop.</p>
              )}
              {recordItems.map((record) => (
                <button
                  className="block w-full rounded-lg px-2 py-2 text-left text-xs hover:bg-slate-50"
                  key={record.id}
                  onClick={async () => {
                    try {
                      await createKnowledgeFromMedicalRecord(record.id);
                      toast.success("Da tao tri thuc tu benh an.");
                      setRecordSearch("");
                      setRecordItems([]);
                      load();
                    } catch (error) {
                      toast.error(getApiErrorMessage(error, "Khong the tao tri thuc tu benh an."));
                    }
                  }}
                  type="button"
                >
                  <p className="truncate font-semibold text-slate-700">{record.symptoms}</p>
                  <p className="truncate text-slate-500">{record.diagnosis}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <DashboardTable columns={columns} emptyText="Khong co tri thuc." loading={loading} rows={items} />

        <div className="mt-auto flex justify-end pt-1">
          <Pagination disabled={loading} onPageChange={setPage} page={meta.page} totalPages={totalPages} />
        </div>

        <KnowledgeFormModal
          fetchTagSuggestions={searchKnowledgeTags}
          initialData={editing}
          loading={saving}
          onClose={() => setOpenForm(false)}
          sourceOptions={sourceOptions}
          onSubmit={async (form) => {
            setSaving(true);
            try {
              if (editing) {
                await updateAdminKnowledge(editing.id, form);
              } else {
                await createAdminKnowledge(form);
              }
              toast.success("Luu tri thuc thanh cong.");
              setOpenForm(false);
              load();
            } catch (error) {
              toast.error(getApiErrorMessage(error, "Khong the luu tri thuc."));
            } finally {
              setSaving(false);
            }
          }}
          open={openForm}
        />

        <ConfirmModal
          message="Tri thuc se bi xoa mem va khong con dung cho RAG."
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deleteAdminKnowledge(deleting.id);
              toast.success("Da xoa tri thuc.");
              setDeleting(null);
              load();
            } catch (error) {
              toast.error(getApiErrorMessage(error, "Khong the xoa tri thuc."));
            }
          }}
          open={Boolean(deleting)}
          title="Xoa tri thuc"
        />

        {previewItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
            <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-card">
              <h3 className="text-lg font-semibold text-slate-800">{previewItem.title}</h3>
              <p className="mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap text-sm text-slate-600">
                {previewItem.content}
              </p>
              <div className="mt-5 flex justify-end">
                <button
                  className="rounded-xl bg-admin-primary px-4 py-2 text-sm font-semibold text-white"
                  onClick={() => setPreviewItem(null)}
                  type="button"
                >
                  Dong
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </AdminLayout>
  );
}
