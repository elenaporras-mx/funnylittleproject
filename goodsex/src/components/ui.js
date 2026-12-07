import React, { useState } from "react";
import { RATING_LABELS, COVER_PALETTES, COVER_PATTERNS } from "../constants";
import { fmtDate, hashHue, href } from "../utils";

// ---------------------------------------------------------------------------
//  STARS / HEARTS — half steps. kind="hearts" draws ♥ for the cuddles rating.
// ---------------------------------------------------------------------------

export const ratingLabel = (v) => RATING_LABELS[Math.round(v)] || "";
export const fmtRating = (v) => (v ? (Number.isInteger(v) ? String(v) : v.toFixed(1)) : "");

export function Stars({ value = 0, size = 16, onChange, showLabel = false, kind }) {
  const [hover, setHover] = useState(0);
  const v = hover || value || 0;
  const glyph = kind === "hearts" ? "♥" : "★";

  // Left half of a glyph = .5, right half = whole
  const pick = (e, i) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.touches?.[0]?.clientX ?? e.clientX) - r.left;
    return x < r.width / 2 ? i - 0.5 : i;
  };

  return (
    <span
      className={"stars" + (onChange ? " interactive" : "") + (kind === "hearts" ? " hearts" : "")}
      onMouseLeave={() => setHover(0)}
    >
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, v - (i - 1)));
        return (
          <span
            key={i}
            className="s"
            style={{ fontSize: size }}
            onMouseMove={onChange ? (e) => setHover(pick(e, i)) : undefined}
            onClick={onChange ? (e) => { const n = pick(e, i); onChange(n === value ? 0 : n); } : undefined}
            role={onChange ? "button" : undefined}
            aria-label={onChange ? `${i} ${kind === "hearts" ? "heart" : "star"}${i > 1 ? "s" : ""}` : undefined}
          >
            <span className="s-base">{glyph}</span>
            {fill > 0 && (
              <span className="s-fill" style={{ width: `${fill * 100}%` }}>{glyph}</span>
            )}
          </span>
        );
      })}
      {showLabel && v > 0 && (
        <span className="star-label">{fmtRating(v)} · {ratingLabel(v)}</span>
      )}
    </span>
  );
}

// ---------------------------------------------------------------------------
//  COVERS
// ---------------------------------------------------------------------------

export function coverBackground(entry) {
  const c = entry.cover;
  const pal = c && COVER_PALETTES.find((p) => p.id === c.palette);
  let base;
  if (pal) {
    base = `linear-gradient(160deg, ${pal.a}, ${pal.b})`;
  } else {
    const hue = hashHue(entry.title || entry.id || "");
    base = `linear-gradient(160deg, hsl(${hue},42%,40%), hsl(${(hue + 40) % 360},48%,22%))`;
  }
  const pattern = COVER_PATTERNS.find((p) => p.id === (c?.pattern || "satin"));
  return pattern?.css ? `${pattern.css}, ${base}` : base;
}

export function Cover({ entry, w = 60, h, link = true }) {
  const height = h || Math.round(w * 1.5);
  const big = w >= 110;
  const Tag = link ? "a" : "div";
  return (
    <Tag
      href={link ? href(`/s/${entry.id}`) : undefined}
      className={"cover" + (entry.cover?.pattern === "frame" ? " cover-frame" : "")}
      style={{ width: w, height, padding: big ? 14 : 5, background: coverBackground(entry), textDecoration: "none" }}
      title={entry.title}
    >
      <div className="cover-title" style={{ fontSize: big ? 18 : Math.max(8, w / 7) }}>
        {entry.title || "Untitled"}
      </div>
      {big && (
        <div className="cover-foot" style={{ fontSize: 10 }}>
          {fmtDate(entry.date, { month: "short", year: "numeric" })}
        </div>
      )}
    </Tag>
  );
}

export function CoverPicker({ entry, value, onChange }) {
  const cur = value || {};
  const preview = { ...entry, cover: { palette: cur.palette, pattern: cur.pattern || "satin" } };
  return (
    <div className="cover-picker">
      <Cover entry={preview} w={84} link={false} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="small muted mb8">Color</div>
        <div className="row-wrap">
          {COVER_PALETTES.map((p) => (
            <button
              type="button" key={p.id} title={p.label}
              className={"swatch" + (cur.palette === p.id ? " on" : "")}
              style={{ background: `linear-gradient(160deg, ${p.a}, ${p.b})` }}
              onClick={() => onChange({ ...cur, palette: p.id })}
            />
          ))}
        </div>
        <div className="small muted mb8 mt16">Pattern</div>
        <div className="row-wrap">
          {COVER_PATTERNS.map((p) => (
            <button type="button" key={p.id}
              className={"chip" + ((cur.pattern || "satin") === p.id ? " on" : "")}
              onClick={() => onChange({ ...cur, pattern: p.id })}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
//  PEOPLE
// ---------------------------------------------------------------------------

export function Avatar({ name, who, size = 32 }) {
  const color = who === "me" ? "var(--me)" : "var(--them)";
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.45, background: color }}>
      {(name || "?").trim().charAt(0).toUpperCase()}
    </span>
  );
}

// A name that links to that person's profile page.
export function PersonLink({ uid, children, className = "" }) {
  if (!uid || uid === "both") return <span className={className}>{children}</span>;
  return <a className={"person-link " + className} href={href(`/u/${uid}`)}>{children}</a>;
}

export function Toast({ message }) {
  if (!message) return null;
  return <div className="toast">{message}</div>;
}

export function Progress({ value, max }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="progress" title={`${pct}%`}>
      <div style={{ width: `${pct}%` }} />
    </div>
  );
}
