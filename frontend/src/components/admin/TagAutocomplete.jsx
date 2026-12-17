import React, { useEffect, useMemo, useState } from "react";

function normalizeTag(value) {
  return String(value || "").trim().toLowerCase();
}

function TagPill({ label, onRemove, disabled }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
      <span className="truncate">{label}</span>
      <button
        className="rounded-full px-1 text-slate-500 transition hover:bg-slate-200 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled}
        onClick={onRemove}
        type="button"
      >
        x
      </button>
    </span>
  );
}

export default function TagAutocomplete({
  value = [],
  onChange,
  placeholder = "Nhap tags...",
  fetchSuggestions,
  disabled = false,
  className = "",
  inputClassName = "",
  suggestionLimit = 12,
}) {
  const [inputValue, setInputValue] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedTags = useMemo(
    () => (Array.isArray(value) ? value.map(normalizeTag).filter(Boolean) : []),
    [value],
  );
  const selectedTagSet = useMemo(() => new Set(selectedTags), [selectedTags]);

  const visibleSuggestions = useMemo(
    () => suggestions.filter((tag) => !selectedTagSet.has(tag)),
    [selectedTagSet, suggestions],
  );

  const commitTags = (nextTags) => {
    const normalized = [...new Set(nextTags.map(normalizeTag).filter(Boolean))];
    onChange?.(normalized);
  };

  const addTag = (tag) => {
    const nextTag = normalizeTag(tag);
    if (!nextTag || selectedTagSet.has(nextTag)) {
      setInputValue("");
      return;
    }
    commitTags([...selectedTags, nextTag]);
    setInputValue("");
    setOpen(false);
  };

  const removeTag = (tag) => {
    commitTags(selectedTags.filter((item) => item !== tag));
  };

  useEffect(() => {
    const keyword = inputValue.trim();
    if (!open || !keyword || typeof fetchSuggestions !== "function") {
      setSuggestions([]);
      setLoading(false);
      setActiveIndex(0);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const result = await fetchSuggestions(keyword, suggestionLimit);
        const normalized = [...new Set((result || []).map(normalizeTag).filter(Boolean))];
        setSuggestions(normalized);
      } catch {
        setSuggestions([]);
      } finally {
        setLoading(false);
        setActiveIndex(0);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [fetchSuggestions, inputValue, open, suggestionLimit]);

  const handleKeyDown = (event) => {
    if (disabled) return;

    if (event.key === "Backspace" && !inputValue.trim() && selectedTags.length > 0) {
      event.preventDefault();
      removeTag(selectedTags[selectedTags.length - 1]);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((prev) =>
        visibleSuggestions.length > 0 ? Math.min(prev + 1, visibleSuggestions.length - 1) : 0,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((prev) => Math.max(prev - 1, 0));
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
      return;
    }

    if (event.key !== "Enter" && event.key !== "Tab") {
      return;
    }

    const keyword = inputValue.trim();
    if (!keyword) return;

    if (open && visibleSuggestions.length > 0) {
      event.preventDefault();
      addTag(visibleSuggestions[activeIndex] || visibleSuggestions[0]);
      return;
    }

    event.preventDefault();
    addTag(keyword);
  };

  return (
    <div className={`relative min-w-0 ${className}`}>
      <div className="flex min-h-[44px] w-full flex-wrap items-center gap-2 rounded-xl border border-admin-border bg-white px-2.5 py-2">
        {selectedTags.map((tag) => (
          <TagPill
            disabled={disabled}
            key={tag}
            label={tag}
            onRemove={() => removeTag(tag)}
          />
        ))}
        <input
          className={`min-w-[120px] flex-1 bg-transparent text-sm outline-none ${inputClassName}`}
          disabled={disabled}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onChange={(event) => {
            setInputValue(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          value={inputValue}
        />
      </div>

      {open && (loading || visibleSuggestions.length > 0) && (
        <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-admin-border bg-white shadow-sm">
          {loading && <p className="px-3 py-2 text-xs text-slate-500">Dang tim tags...</p>}
          {!loading &&
            visibleSuggestions.map((tag, index) => (
              <button
                className={`block w-full px-3 py-2 text-left text-sm ${
                  index === activeIndex ? "bg-slate-100 text-slate-800" : "text-slate-700 hover:bg-slate-50"
                }`}
                key={tag}
                onMouseDown={(event) => {
                  event.preventDefault();
                  addTag(tag);
                }}
                type="button"
              >
                {tag}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
