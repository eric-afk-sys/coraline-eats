import '@testing-library/jest-dom'

// Node 25+ exposes a built-in localStorage that lacks .clear() when no
// --localstorage-file is provided. Jsdom's implementation does not override it
// because vitest's populateGlobal skips keys already present in globalThis
// unless they are in its hardcoded KEYS list. Patch here so all tests get a
// proper in-memory localStorage/sessionStorage.
function makeStorage() {
  const store = Object.create(null)
  return {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v) },
    removeItem: (k) => { delete store[k] },
    clear: () => { Object.keys(store).forEach((k) => delete store[k]) },
    get length() { return Object.keys(store).length },
    key: (i) => Object.keys(store)[i] ?? null,
  }
}

Object.defineProperty(globalThis, 'localStorage', {
  value: makeStorage(),
  writable: true,
  configurable: true,
})
Object.defineProperty(globalThis, 'sessionStorage', {
  value: makeStorage(),
  writable: true,
  configurable: true,
})
