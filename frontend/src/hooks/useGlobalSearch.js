import { useEffect, useMemo, useState } from "react";
import { readQueryState, writeQueryState } from "../utils/adminQuery";

export function useGlobalSearch(defaults = {}) {
  const initial = useMemo(() => readQueryState(defaults), []); // eslint-disable-line
  const [query, setQuery] = useState(initial);
  const [debouncedSearch, setDebouncedSearch] = useState(initial.search || "");

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(query.search || ""), 350);
    return () => clearTimeout(timeout);
  }, [query.search]);

  useEffect(() => {
    writeQueryState(query);
  }, [query]);

  const setFilter = (key, value) => {
    setQuery((prev) => {
      const nextValue = value ?? "";
      if (String(prev[key] ?? "") === String(nextValue)) return prev;
      return { ...prev, [key]: nextValue, page: "1" };
    });
  };

  const setPage = (page) => {
    setQuery((prev) => {
      const nextPage = String(page);
      if (String(prev.page ?? "1") === nextPage) return prev;
      return { ...prev, page: nextPage };
    });
  };

  return { query, setQuery, setFilter, setPage, debouncedSearch };
}
