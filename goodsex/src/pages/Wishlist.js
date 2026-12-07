import React, { useState } from "react";
import { addWish, updateWish, deleteWish } from "../data";
import { WISH_KINDS } from "../constants";
import { relTime } from "../utils";
import { Avatar } from "../components/ui";

// Only real web links become clickable (no javascript: or other schemes).
function safeUrl(s) {
  try {
    const u = new URL(s.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch (_) {
    return null;
  }
}

const hostOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch (_) { return ""; }
};

export default function Wishlist({ ctx }) {
  const { wishlist, me, name, notify } = ctx;
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("toy");
  const [link, setLink] = useState("");
  const [price, setPrice] = useState("");
  const [notes, setNotes] = useState("");
  const [filter, setFilter] = useState("all");
  const [who, setWho] = useState("all");

  const linkOk = !link.trim() || !!safeUrl(link);

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim() || !linkOk) return;
    await addWish(me, {
      title: title.trim(), kind,
      link: link.trim() ? safeUrl(link) : "",
      price: price.trim(), notes: notes.trim(),
    });
    setTitle(""); setLink(""); setPrice(""); setNotes("");
    notify("Added to the wishlist");
  };

  const matches = (w) =>
    (filter === "all" || w.kind === filter) &&
    (who === "all" || (who === "me" ? w.addedBy === me : w.addedBy !== me));
  const wanted = wishlist.filter((w) => w.status !== "got" && matches(w));
  const got = wishlist.filter((w) => w.status === "got");
  const openOf = (k) => wishlist.filter((w) => w.status !== "got" && (k === "all" || w.kind === k)).length;

  return (
    <div className="cols-side">
      <aside>
        <h3 className="section-title">Whose list</h3>
        <ul className="side-list">
          {[["all", "Both"], ["me", "Mine"], ["them", ctx.partnerName + "'s"]].map(([k, label]) => (
            <li key={k} className={who === k ? "active" : ""}>
              <button className="link" onClick={() => setWho(k)}>{label}</button>
            </li>
          ))}
        </ul>
        <h3 className="section-title">Kind</h3>
        <ul className="side-list">
          {["all", ...WISH_KINDS].map((k) => (
            <li key={k} className={filter === k ? "active" : ""}>
              <button className="link" onClick={() => setFilter(k)}>{k === "all" ? "Everything" : k}</button>
              <span className="muted">({openOf(k)})</span>
            </li>
          ))}
        </ul>
        <p className="muted small">
          Things you'd like to buy. Add a link and price if you have one. When it arrives, mark it "Got it".
        </p>
      </aside>

      <section>
        <form className="box mb16" onSubmit={add}>
          <div className="row" style={{ alignItems: "flex-start" }}>
            <input className="input" style={{ flex: 1 }} value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="Something you'd like to buy…" maxLength={80} />
            <select className="select" style={{ width: 120 }} value={kind} onChange={(e) => setKind(e.target.value)}>
              {WISH_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <div className="row mt8">
            <input className="input" style={{ flex: 1 }} value={link} onChange={(e) => setLink(e.target.value)} placeholder="link (optional)" />
            <input className="input" style={{ width: 120 }} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="price" maxLength={20} />
          </div>
          <div className="row mt8">
            <input className="input" style={{ flex: 1 }} value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder="size, color, why you want it (optional)" />
            <button className="btn btn-green" disabled={!title.trim() || !linkOk}>Add</button>
          </div>
          {!linkOk && <div className="error">That link doesn't look right. It should start with https://</div>}
        </form>

        {wanted.length === 0 && <p className="muted">Nothing on the wishlist{filter !== "all" || who !== "all" ? " for this filter" : ""} yet.</p>}
        {wanted.map((w) => <WishRow key={w.id} w={w} me={me} name={name} />)}

        {got.length > 0 && (
          <>
            <h3 className="section-title mt32">Got it ({got.length})</h3>
            {got.map((w) => (
              <div key={w.id} className="feed-item">
                <div className="feed-body">
                  <span className="bold" style={{ color: "var(--brown)" }}>{w.title}</span>
                  <span className="muted small">
                    {" "}· {w.kind} · {w.addedBy === me ? "yours" : `${name(w.addedBy)}'s`}
                    {w.gotBy ? ` · got by ${w.gotBy === me ? "you" : name(w.gotBy)}` : ""} {w.gotAt ? relTime(w.gotAt) : ""}
                  </span>
                </div>
                <button className="link small" onClick={() => updateWish(w.id, { status: "wanted", gotBy: null, gotAt: null })}>
                  back on the list
                </button>
              </div>
            ))}
          </>
        )}
      </section>
    </div>
  );
}

function WishRow({ w, me, name }) {
  const url = w.link ? safeUrl(w.link) : null;
  return (
    <div className="feed-item">
      <Avatar name={name(w.addedBy)} who={w.addedBy === me ? "me" : "them"} size={30} />
      <div className="feed-body">
        <div>
          <span className="serif bold" style={{ color: "var(--brown)", fontSize: 15 }}>{w.title}</span>
          {w.price && <span className="bold" style={{ marginLeft: 8 }}>{w.price}</span>}
          <span className="muted small"> · {w.kind} · {w.addedBy === me ? "you want this" : `${name(w.addedBy)} wants this`}</span>
        </div>
        {url && (
          <div className="small mt8">
            <a href={url} target="_blank" rel="noopener noreferrer">{hostOf(url)} ↗</a>
          </div>
        )}
        {w.notes && <div className="small mt8 pre">{w.notes}</div>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end" }}>
        <button className="btn btn-green btn-sm" onClick={() => updateWish(w.id, { status: "got", gotBy: me, gotAt: Date.now() })}>
          Got it
        </button>
        <button className="link small" style={{ color: "var(--muted)" }}
          onClick={() => { if (window.confirm(`Remove "${w.title}"?`)) deleteWish(w.id); }}>remove</button>
      </div>
    </div>
  );
}
