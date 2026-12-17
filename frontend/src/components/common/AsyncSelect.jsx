import React, { useEffect, useMemo, useState } from "react";
import { normalizeSelectOptions } from "../../utils/selectNormalizer";

export default function AsyncSelect({
  value,
  onChange,
  loadOptions,
  placeholder = "Select...",
  disabled = false,
  className = "",
  inputClassName = "",
  optionClassName = "",
  loadingText = "Dang tai...",
  emptyText = "Khong co du lieu.",
  debounceMs = 300,
  minSearchLength = 0,
  searchable = true,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const normalizedOptions = useMemo(
    () =>
      normalizeSelectOptions(options, {
        valueKeys: ["value", "_id", "id", "code", "key"],
        labelKeys: ["label", "name", "title", "fullName", "displayName"],
      }),
    [options],
  );

  const selectedOption = useMemo(() => {
    const matched = normalizedOptions.find((option) => String(option.value) === String(value));
    if (matched) return matched;
    if (value === null || value === undefined || value === "") return null;
    return { value, label: String(value) };
  }, [normalizedOptions, value]);

  useEffect(() => {
    const shouldLoad = (open || (!searchable && normalizedOptions.length === 0)) && typeof loadOptions === "function";
    if (!shouldLoad) return undefined;
    const term = query.trim();
    if (term.length < minSearchLength) {
      if (minSearchLength > 0) {
        setOptions([]);
        setLoading(false);
        return undefined;
      }
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const items = await loadOptions(term);
        setOptions(Array.isArray(items) ? items : []);
        if (import.meta.env.DEV && Array.isArray(items) && items.length === 0) {
          // eslint-disable-next-line no-console
          console.warn("[AsyncSelect] loadOptions returned empty list.", { placeholder, term });
        }
      } catch {
        setOptions([]);
      } finally {
        setLoading(false);
        setActiveIndex(0);
      }
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [open, query, loadOptions, debounceMs, minSearchLength, searchable, normalizedOptions.length]);

  useEffect(() => {
    if (!open || !searchable) return;
    if (!query) {
      setQuery(selectedOption?.label || "");
    }
  }, [open, searchable, query, selectedOption]);

  const visibleValue = searchable ? query : selectedOption?.label || "";
  const showMenu = open && (loading || normalizedOptions.length > 0 || query.length >= minSearchLength);

  return (
    <div className={`relative min-w-0 ${className}`}>
      <input
        className={`w-full rounded-xl border border-admin-border px-3 py-2 text-sm outline-none focus:border-admin-primary focus:ring-1 focus:ring-admin-primary/20 disabled:bg-slate-100 ${inputClassName}`}
        disabled={disabled}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onChange={(event) => {
          if (!searchable) return;
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => {
          if (searchable) {
            setQuery((prev) => prev || selectedOption?.label || "");
          }
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
            return;
          }
          if (!showMenu) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((prev) =>
              normalizedOptions.length ? Math.min(prev + 1, normalizedOptions.length - 1) : 0,
            );
            return;
          }
          if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((prev) => Math.max(prev - 1, 0));
            return;
          }
          if (event.key === "Enter") {
            event.preventDefault();
            const nextOption = normalizedOptions[activeIndex];
            if (!nextOption) return;
            onChange?.(nextOption.value, nextOption);
            setQuery(nextOption.label);
            setOpen(false);
          }
        }}
        placeholder={placeholder}
        readOnly={!searchable}
        value={visibleValue}
      />

      {showMenu && (
        <div className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-admin-border bg-white shadow-sm">
          {loading && <p className="px-3 py-2 text-xs text-slate-500">{loadingText}</p>}
          {!loading && normalizedOptions.length === 0 && (
            <p className="px-3 py-2 text-xs text-slate-500">{emptyText}</p>
          )}
          {!loading &&
            normalizedOptions.map((option, index) => (
              <button
                className={`block w-full px-3 py-2 text-left text-sm ${
                  index === activeIndex ? "bg-slate-100 text-slate-800" : "text-slate-700 hover:bg-slate-50"
                } ${optionClassName}`}
                key={`${option.value}-${index}`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  onChange?.(option.value, option);
                  setQuery(option.label);
                  setOpen(false);
                }}
                type="button"
              >
                {option.label}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
