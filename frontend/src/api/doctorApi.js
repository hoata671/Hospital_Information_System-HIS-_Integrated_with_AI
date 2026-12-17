import authApi from "./authApi";

export async function getDoctorSchedule({ date, period } = {}) {
  const params = {};
  if (date) params.schedule_date = date;
  if (period) params.period = period;
  const response = await authApi.get("/doctor/schedule", { params });
  return response.data;
}

export async function getTodayDoctorSchedule(period) {
  const response = await authApi.get("/doctor/schedule/today", {
    params: period ? { period } : {},
  });
  return response.data;
}

export async function getDoctorDashboardSummary() {
  const response = await authApi.get("/doctor/dashboard-summary");
  return response.data;
}

export async function getDoctorHistory({ limit = 20 } = {}) {
  const response = await authApi.get("/doctor/history", { params: { limit } });
  return response.data;
}

export async function getDoctorPatient(patientId) {
  const response = await authApi.get(`/doctor/patient/${patientId}`);
  return response.data;
}

export async function getDoctorPatientHistory(patientId) {
  const response = await authApi.get(`/doctor/patient/${patientId}/history`);
  return response.data;
}

export async function getDoctorProfile() {
  const response = await authApi.get("/doctor/profile");
  return response.data;
}

export async function updateDoctorProfile(payload) {
  const response = await authApi.put("/doctor/profile", payload);
  return response.data;
}
