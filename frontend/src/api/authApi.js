import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

export const TOKEN_STORAGE_KEY = "his_patient_access_token";

const authApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

authApi.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export async function registerPatient(payload) {
  const response = await authApi.post("/auth/register", payload);
  return response.data;
}

export async function loginPatient(payload) {
  const response = await authApi.post("/auth/login", payload);
  return response.data;
}

export async function logoutPatient() {
  const response = await authApi.post("/auth/logout");
  return response.data;
}

export default authApi;
