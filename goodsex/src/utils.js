import { useEffect, useState } from "react";

// ---- routing (hash-based, so Firebase Hosting needs no extra config) ------

export function useRoute() {
  const [hash, setHash] = useState(window.location.hash || "#/");
  useEffect(() => {
    const f = () => {
      setHash(window.location.hash || "#/");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  const [path, qs] = hash.replace(/^#/, "").split("?");
  return { parts: path.split("/").filter(Boolean), q: new URLSearchParams(qs || "") };
}

export const go = (path) => { window.location.hash = path; };
export const href = (path) => `#${path}`;

// ---- dates -----------------------------------------------------------------

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function parseDate(s) {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function fmtDate(s, opts = { month: "short", day: "numeric", year: "numeric" }) {
  const d = parseDate(s);
  return d ? d.toLocaleDateString("en-US", opts) : "";
}

export function relTime(ts) {
  if (!ts) return "";
  const t = typeof ts === "number" ? ts : ts.toMillis ? ts.toMillis() : 0;
  const s = Math.floor((Date.now() - t) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d`;
  return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export const tsMillis = (ts) =>
  typeof ts === "number" ? ts : ts && ts.toMillis ? ts.toMillis() : 0;

// ---- numbers -----------------------------------------------------------------

export function avg(nums) {
  const v = nums.filter((n) => typeof n === "number" && n > 0);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

export function countBy(list, keyFn) {
  const m = new Map();
  list.forEach((x) => {
    const ks = keyFn(x);
    (Array.isArray(ks) ? ks : [ks]).forEach((k) => {
      if (k === undefined || k === null || k === "") return;
      m.set(k, (m.get(k) || 0) + 1);
    });
  });
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export function hashHue(str) {
  let h = 0;
  for (let i = 0; i < (str || "").length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
  return h;
}
