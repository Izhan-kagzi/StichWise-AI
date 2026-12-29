import { useCallback, useEffect, useMemo, useState } from "react";
import { E, MODEL } from "../lib/calc.js";
import { blankState, clone, loadStored, storeState } from "../lib/calcState.js";
import { getPreferredUnit, setPreferredUnit } from "./useLocalStore.js";

// Holds the calculator state, derives the engine's analysis from it, and remembers it in this browser.
export function useCalculator() {
  const [state, setState] = useState(() => loadStored() || blankState(getPreferredUnit()));
  const analysis = useMemo(() => E.computeAll(state, MODEL), [state]);
  useEffect(() => { storeState(state); }, [state]);
  useEffect(() => { setPreferredUnit(state.unit); }, [state.unit]);

  // act(fn): clone the state, let fn change the copy, and use the copy.
  const act = useCallback((fn) => setState((prev) => { const s = clone(prev); fn(s); return s; }), []);
  const replace = useCallback((next) => setState(next), []);
  return { state, analysis, act, replace };
}
