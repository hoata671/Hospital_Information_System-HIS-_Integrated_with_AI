import authApi from "./authApi";
import { getKnowledgeTagOptions } from "./optionsApi";

export async function getAdminKnowledge(params) {
  const response = await authApi.get("/admin/knowledge", { params });
  return response.data;
}

export async function createAdminKnowledge(payload) {
  const response = await authApi.post("/admin/knowledge", payload);
  return response.data;
}

export async function updateAdminKnowledge(id, payload) {
  const response = await authApi.put(`/admin/knowledge/${id}`, payload);
  return response.data;
}

export async function deleteAdminKnowledge(id) {
  const response = await authApi.delete(`/admin/knowledge/${id}`);
  return response.data;
}

export async function createKnowledgeFromMedicalRecord(recordId) {
  const response = await authApi.post(`/admin/knowledge/from-medical-record/${recordId}`);
  return response.data;
}

export async function searchMedicalRecordsForKnowledge(search, limit = 10) {
  const response = await authApi.get("/admin/knowledge/medical-records/search", {
    params: { search, limit },
  });
  return response.data;
}

export async function searchKnowledgeTags(query, limit = 12) {
  const keyword = query?.trim();
  if (!keyword) return [];
  try {
    const response = await authApi.get("/admin/knowledge/tags/search", {
      params: { q: keyword, limit },
    });
    const rows = Array.isArray(response.data) ? response.data : [];
    if (rows.length > 0) return rows;
  } catch {
    // fallback to options endpoint below
  }
  const fallbackOptions = await getKnowledgeTagOptions({ q: keyword, limit });
  return fallbackOptions.map((item) => item.value);
}
