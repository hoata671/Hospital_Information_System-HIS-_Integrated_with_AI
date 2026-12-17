export function readQueryState(defaults = {}) {
  const params = new URLSearchParams(window.location.search);
  const state = { ...defaults };
  Object.keys(defaults).forEach((key) => {
    const value = params.get(key);
    if (value !== null && value !== "") state[key] = value;
  });
  return state;
}

export function writeQueryState(state) {
  const params = new URLSearchParams();
  Object.entries(state).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  const next = query ? `${window.location.pathname}?${query}` : window.location.pathname;
  const current = `${window.location.pathname}${window.location.search}`;
  if (current !== next) {
    window.history.replaceState({}, "", next);
  }
}
