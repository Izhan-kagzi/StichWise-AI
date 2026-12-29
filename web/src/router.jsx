// A small History-API router (links, active links, :params, query strings).
// Kept in-house so the app needs no routing dependency.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const RouterCtx = createContext(null);
const ParamsCtx = createContext({});

const clean = (p) => (p.length > 1 ? p.replace(/\/+$/, "") : p) || "/";
const read = () => ({ path: clean(window.location.pathname), search: window.location.search });

export function Router({ children }) {
  const [loc, setLoc] = useState(read);
  useEffect(() => {
    const on = () => setLoc(read());
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }, [loc.path]);
  const navigate = useCallback((to, opts = {}) => {
    const url = new URL(to, window.location.origin);
    const next = clean(url.pathname) + url.search;
    if (opts.replace) window.history.replaceState({}, "", next);
    else window.history.pushState({}, "", next);
    setLoc({ path: clean(url.pathname), search: url.search });
  }, []);
  const value = useMemo(() => ({ ...loc, navigate }), [loc, navigate]);
  return <RouterCtx.Provider value={value}>{children}</RouterCtx.Provider>;
}

export const useRouter = () => useContext(RouterCtx);
export const useNavigate = () => useContext(RouterCtx).navigate;
export const useLocation = () => { const r = useContext(RouterCtx); return { path: r.path, search: r.search }; };
export const useSearchParams = () => { const { search } = useLocation(); return useMemo(() => new URLSearchParams(search), [search]); };
export const useParams = () => useContext(ParamsCtx);

function match(pattern, path) {
  if (pattern === "*") return {};
  const a = pattern.split("/").filter(Boolean), b = path.split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(":")) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

export function Routes({ routes }) {
  const { path } = useLocation();
  for (const r of routes) {
    const params = match(r.path, path);
    if (params) return <ParamsCtx.Provider value={params}>{r.element}</ParamsCtx.Provider>;
  }
  return null;
}

function onClick(e, navigate, to, target, extra) {
  if (extra) extra(e);
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (target && target !== "_self")) return;
  e.preventDefault();
  navigate(to);
}

export function Link({ to, children, onClick: extra, target, ...rest }) {
  const { navigate } = useRouter();
  return <a href={to} target={target} onClick={(e) => onClick(e, navigate, to, target, extra)} {...rest}>{children}</a>;
}

export function NavLink({ to, end, className = "", children, onClick: extra, ...rest }) {
  const { path, navigate } = useRouter();
  const base = to.split("?")[0];
  const active = end ? path === base : path === base || path.startsWith(base + "/");
  return (
    <a href={to} className={className + (active ? " active" : "")} aria-current={active ? "page" : undefined} onClick={(e) => onClick(e, navigate, to, null, extra)} {...rest}>
      {children}
    </a>
  );
}

export function usePageTitle(title) {
  useEffect(() => { document.title = title ? title + " | StitchWise AI" : "StitchWise AI"; }, [title]);
}
