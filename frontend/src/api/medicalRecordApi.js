import authApi from "./authApi";

export async function createMedicalRecord(payload) {
  const response = await authApi.post("/medical-records", payload);
  return response.data;
}

export async function updateMedicalRecord(id, payload) {
  const response = await authApi.put(`/medical-records/${id}`, payload);
  return response.data;
}

export async function getPatientMedicalRecords(patientId) {
  const response = await authApi.get(`/medical-records/patient/${patientId}`);
  return response.data;
}
