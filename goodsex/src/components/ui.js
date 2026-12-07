import React, { useState } from "react";
import { RATING_LABELS } from "../constants";
import { fmtDate, hashHue, href } from "../utils";

// kind="hearts" draws ♥ in pink for the cuddles rating.
export function Stars({ value = 0, size = 16, onChange, showLabel = false, kind }) {
  const [hover, setHover] = useState(0);
  const v = hover || value || 0;
  const filled = Math.round(v);
  return (
    <span className={"stars" + (onChange ? " interactive" : "") + (kind === "hearts" ? " hearts" : "")} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={"s" + (i <= filled ? " on" : "")}
          style={{ fontSize: size }}
          onMouseEnter={onChange ? () => setHover(i) : undefined}
          onClick={onChange ? () => onChange(i === value ? 0 : i) : undefined}
          role={onChange ? "button" : undefined}
          aria-label={onChange ? `${i} star${i > 1 ? "s" : ""}` : undefined}
        >
          {kind === "hearts" ? "♥" : "★"}
        </span>
      ))}
      {showLabel && filled > 0 && <span className="star-label">{RATING_LABELS[filled]}</span>}
    </span>
  );
}

export function Cover({ entry, w = 60, h }) {
  const height = h || Math.round(w * 1.5);
  const hue = hashHue(entry.title || entry.id);
  const hue2 = (hue + 40) % 360;
  const big = w >= 120;
  return (
    <a
      href={href(`/s/${entry.id}`)}
      className="cover"
      style={{
        width: w, height, padding: big ? 14 : 5,
        background: `linear-gradient(160deg, hsl(${hue},42%,40%), hsl(${hue2},48%,22%))`,
        textDecoration: "none",
      }}
      title={entry.title}
    >
      <div className="cover-title" style={{ fontSize: big ? 17 : Math.max(8, w / 7) }}>
        {entry.title || "Untitled"}
      </div>
      {big && (
        <div className="cover-foot" style={{ fontSize: 10 }}>
          {fmtDate(entry.date, { month: "short", year: "numeric" })}
        </div>
      )}
    </a>
  );
}

export function Avatar({ name, who, size = 32 }) {
  const color = who === "me" ? "var(--me)" : "var(--them)";
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.45, background: color }}>
      {(name || "?").trim().charAt(0).toUpperCase()}
    </span>
  );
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
