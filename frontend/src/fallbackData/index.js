import departments from "./departments";
import roles from "./roles";
import specializations from "./specializations";
import genders from "./genders";
import timeSlots from "./timeSlots";
import knowledgeSources from "./knowledgeSources";
import tags from "./tags";
import schedulePeriods from "./schedulePeriods";
import { getDoctorFallback } from "./doctors";
import {
  appointmentStatuses,
  departmentStatuses,
  userStatuses,
} from "./statuses";

export function getFallbackData(key, context = {}) {
  switch (key) {
    case "departments":
      return departments;
    case "doctors":
      return getDoctorFallback(context.departmentId);
    case "roles":
      return roles;
    case "user_statuses":
      return userStatuses;
    case "department_statuses":
      return departmentStatuses;
    case "appointment_statuses":
      return appointmentStatuses;
    case "time_slots":
      return timeSlots;
    case "knowledge_sources":
      return knowledgeSources;
    case "knowledge_tags":
      return tags;
    case "doctor_specializations":
      return specializations;
    case "genders":
      return genders;
    case "schedule_periods":
      return schedulePeriods;
    default:
      return [];
  }
}
