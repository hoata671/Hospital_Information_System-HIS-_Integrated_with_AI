import authApi from "./authApi";
import {
  loadOptionsWithRecovery,
} from "../utils/selectRecovery";
import { normalizeSelectOptions } from "../utils/selectNormalizer";

export async function getDepartmentOptions({ q, limit = 30, includeInactive = false, useFallback = true } = {}) {
  const requestFn = async () => {
    const response = await authApi.get("/options/departments", {
      params: {
        q: q || undefined,
        limit,
        include_inactive: includeInactive || undefined,
      },
    });
    return response.data;
  };
  const normalizeConfig = {
    valueKeys: ["value", "_id", "id"],
    labelKeys: ["label", "name", "title"],
  };
  if (!useFallback) {
    return normalizeSelectOptions(await requestFn(), normalizeConfig);
  }
  return loadOptionsWithRecovery({
    fallbackKey: "departments",
    normalizeConfig,
    requestFn,
  });
}

export async function getDoctorOptions({ departmentId, q, limit = 30, useFallback = true } = {}) {
  const requestFn = async () => {
    const response = await authApi.get("/options/doctors", {
      params: {
        department_id: departmentId || undefined,
        q: q || undefined,
        limit,
      },
    });
    return response.data;
  };
  const normalizeConfig = {
    valueKeys: ["value", "_id", "id"],
    labelKeys: ["label", "name", "fullName", "title"],
  };
  if (!useFallback) {
    return normalizeSelectOptions(await requestFn(), normalizeConfig);
  }
  return loadOptionsWithRecovery({
    fallbackKey: "doctors",
    context: { departmentId },
    normalizeConfig,
    requestFn,
  });
}

export async function getRoleOptions() {
  return loadOptionsWithRecovery({
    fallbackKey: "roles",
    normalizeConfig: {
      valueKeys: ["value", "_id", "id", "key"],
      labelKeys: ["label", "name", "title"],
    },
    requestFn: async () => {
      const response = await authApi.get("/options/roles");
      return response.data;
    },
  });
}

export async function getUserStatusOptions() {
  return loadOptionsWithRecovery({
    fallbackKey: "user_statuses",
    normalizeConfig: {
      valueKeys: ["value", "_id", "id", "key"],
      labelKeys: ["label", "name", "title"],
    },
    requestFn: async () => {
      const response = await authApi.get("/options/user-statuses");
      return response.data;
    },
  });
}

export async function getDepartmentStatusOptions() {
  return loadOptionsWithRecovery({
    fallbackKey: "department_statuses",
    normalizeConfig: {
      valueKeys: ["value", "_id", "id", "key"],
      labelKeys: ["label", "name", "title"],
    },
    requestFn: async () => {
      const response = await authApi.get("/options/department-statuses");
      return response.data;
    },
  });
}

export async function getAppointmentStatusOptions() {
  return loadOptionsWithRecovery({
    fallbackKey: "appointment_statuses",
    normalizeConfig: {
      valueKeys: ["value", "_id", "id", "key"],
      labelKeys: ["label", "name", "title"],
    },
    requestFn: async () => {
      const response = await authApi.get("/options/appointment-statuses");
      return response.data;
    },
  });
}

export async function getAppointmentTimeSlotOptions() {
  return loadOptionsWithRecovery({
    fallbackKey: "time_slots",
    normalizeConfig: {
      valueKeys: ["value", "_id", "id", "key"],
      labelKeys: ["label", "name", "title"],
    },
    requestFn: async () => {
      const response = await authApi.get("/options/appointment-time-slots");
      return response.data;
    },
  });
}

export async function getKnowledgeSourceOptions({ q, limit = 20 } = {}) {
  return loadOptionsWithRecovery({
    fallbackKey: "knowledge_sources",
    normalizeConfig: {
      valueKeys: ["value", "_id", "id", "key"],
      labelKeys: ["label", "name", "title"],
    },
    requestFn: async () => {
      const response = await authApi.get("/options/knowledge/sources", {
        params: { q: q || undefined, limit },
      });
      return response.data;
    },
  });
}

export async function getKnowledgeTagOptions({ q, limit = 20 } = {}) {
  return loadOptionsWithRecovery({
    fallbackKey: "knowledge_tags",
    normalizeConfig: {
      valueKeys: ["value", "_id", "id", "key"],
      labelKeys: ["label", "name", "title"],
    },
    requestFn: async () => {
      const response = await authApi.get("/options/knowledge/tags", {
        params: { q: q || undefined, limit },
      });
      return response.data;
    },
  });
}

export async function getDoctorSpecializationOptions({ q, limit = 20 } = {}) {
  return loadOptionsWithRecovery({
    fallbackKey: "doctor_specializations",
    normalizeConfig: {
      valueKeys: ["value", "_id", "id", "key"],
      labelKeys: ["label", "name", "title", "fullName"],
    },
    requestFn: async () => {
      const response = await authApi.get("/options/doctor-specializations", {
        params: { q: q || undefined, limit },
      });
      return response.data;
    },
  });
}

export async function getGenderOptions() {
  return loadOptionsWithRecovery({
    fallbackKey: "genders",
    normalizeConfig: {
      valueKeys: ["value", "_id", "id", "key"],
      labelKeys: ["label", "name", "title"],
    },
    requestFn: async () => {
      const response = await authApi.get("/options/genders");
      return response.data;
    },
  });
}

export async function getSchedulePeriodOptions() {
  return loadOptionsWithRecovery({
    fallbackKey: "schedule_periods",
    normalizeConfig: {
      valueKeys: ["value", "_id", "id", "key"],
      labelKeys: ["label", "name", "title"],
    },
    requestFn: async () => {
      const response = await authApi.get("/options/schedule-periods");
      return response.data;
    },
  });
}

export function normalizeOptionRows(rows, valueKey = "id", labelKey = "name") {
  return normalizeSelectOptions(rows, { valueKeys: [valueKey], labelKeys: [labelKey] });
}
