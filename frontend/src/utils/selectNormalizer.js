const DEFAULT_VALUE_KEYS = ["value", "_id", "id", "code", "key"];
const DEFAULT_LABEL_KEYS = ["label", "name", "title", "fullName", "displayName"];

function pickByKeys(item, keys) {
  for (const key of keys) {
    const value = item?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return value;
    }
  }
  return undefined;
}

export function normalizeSelectOption(item, config = {}) {
  if (item === null || item === undefined) return null;

  const {
    valueKeys = DEFAULT_VALUE_KEYS,
    labelKeys = DEFAULT_LABEL_KEYS,
    extraMapper,
  } = config;

  if (typeof item === "string" || typeof item === "number") {
    return { value: String(item), label: String(item) };
  }

  const rawValue = pickByKeys(item, valueKeys);
  const rawLabel = pickByKeys(item, labelKeys);
  const value = rawValue !== undefined ? String(rawValue) : "";
  const label = rawLabel !== undefined ? String(rawLabel) : value;

  if (!value) return null;

  const normalized = { ...item, value, label };
  if (typeof extraMapper === "function") {
    return { ...normalized, ...extraMapper(item, normalized) };
  }
  return normalized;
}

export function normalizeSelectOptions(data, config = {}) {
  const rows = Array.isArray(data) ? data : [];
  const normalizedRows = rows
    .map((row) => normalizeSelectOption(row, config))
    .filter(Boolean);

  const unique = new Map();
  normalizedRows.forEach((row) => unique.set(row.value, row));
  return Array.from(unique.values());
}
