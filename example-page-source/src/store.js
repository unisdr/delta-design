/* Tiny shared store so prototype pages keep their data when you switch pages. */
import { useSyncExternalStore } from 'react';
export function createStore(init) {
  let s = init; const ls = new Set();
  return { get: () => s, set: (f) => { s = typeof f === 'function' ? f(s) : f; ls.forEach((l) => l()); }, sub: (l) => { ls.add(l); return () => ls.delete(l); } };
}
export const useStore = (st) => [useSyncExternalStore(st.sub, st.get), st.set];
