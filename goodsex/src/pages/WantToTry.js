import React, { useState } from "react";
import { addWant, updateWant, deleteWant } from "../data";
import { WANT_KINDS, INTEREST } from "../constants";
import Wishlist from "./Wishlist";
import { href, go, relTime } from "../utils";
import { Avatar } from "../components/ui";

export default function WantToTry({ ctx, tab }) {
  const isWish = tab === "wishlist";
  const openTries = ctx.wants.filter((w) => w.status !== "tried").length;
  const openWishes = ctx.wishlist.filter((w) => w.status !== "got").length;
  return (
    <>
      <h1 className="mb16">Want to Try</h1>
      <div className="tabs">
        <a href={href("/want")} className={!isWish ? "active" : ""}>Things to try ({openTries})</a>
        <a href={href("/want?tab=wishlist")} className={isWish ? "active" : ""}>Wishlist ({openWishes})</a>
      </div>
      {isWish ? <Wishlist ctx={ctx} /> : <TryList ctx={ctx} />}
    </>
  );
}

function TryList({ ctx }) {
  const { wants, me, partner, name, notify } = ctx;
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("act");
  const [notes, setNotes] = useState("");
  const [filter, setFilter] = useState("all");

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addWant(me, { title: title.trim(), kind, notes: notes.trim() });
    setTitle("");
    setNotes("");
    notify("Added to Want to Try");
  };

  const open = wants.filter((w) => w.status !== "tried" && (filter === "all" || w.kind === filter));
  const tried = wants.filter((w) => w.status === "tried");

  // Things you've both said yes to float to the top
  const score = (w) => Object.values(w.interest || {}).reduce((s, v) => s + (v === "yes" ? 2 : v === "maybe" ? 1 : -3), 0);
  open.sort((a, b) => score(b) - score(a));

  return (
    <div className="cols-side">
      <aside>
        <h3 className="section-title">Filter</h3>
        <ul className="side-list">
          {["all", ...WANT_KINDS].map((k) => (
            <li key={k} className={filter === k ? "active" : ""}>
              <a href={href("/want")} onClick={(e) => { e.preventDefault(); setFilter(k); }}>{k === "all" ? "Everything" : `${k}s`}</a>
              <span className="muted">({k === "all" ? wants.filter((w) => w.status !== "tried").length : wants.filter((w) => w.status !== "tried" && w.kind === k).length})</span>
            </li>
          ))}
        </ul>
        <p className="muted small">
          Each of you marks Yes, Maybe or Not for me. Mutual yeses rise to the top. When you try one, log it and it moves to the Tried shelf.
        </p>
      </aside>

      <section>

        <form className="box mb16" onSubmit={add}>
          <div className="row" style={{ alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add something you want to try…" maxLength={80} />
              <input className="input mt8" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="details, a link to what you saw, why (optional)" />
            </div>
            <select className="select" style={{ width: 120 }} value={kind} onChange={(e) => setKind(e.target.value)}>
              {WANT_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <button className="btn btn-green" disabled={!title.trim()}>Add</button>
          </div>
        </form>

        {open.length === 0 && <p className="muted">Nothing here yet.</p>}
        {open.map((w) => <WantRow key={w.id} w={w} me={me} partner={partner} name={name} />)}

        {tried.length > 0 && (
          <>
            <h3 className="section-title mt32">Tried ({tried.length})</h3>
            {tried.map((w) => (
              <div key={w.id} className="feed-item">
                <div className="feed-body">
                  <span className="bold" style={{ color: "var(--brown)" }}>{w.title}</span>
                  <span className="muted small"> · {w.kind} · tried {relTime(w.triedAt)}</span>
                  {w.entryId && <> · <a className="small" href={href(`/s/${w.entryId}`)}>see the session</a></>}
                </div>
                <button className="link small" onClick={() => updateWant(w.id, { status: "want", entryId: null })}>back on the list</button>
              </div>
            ))}
          </>
        )}
      </section>
    </div>
  );
}

function WantRow({ w, me, partner, name }) {
  const interest = w.interest || {};
  const both = partner && interest[me] === "yes" && interest[partner] === "yes";
  return (
    <div className="feed-item">
      <Avatar name={name(w.addedBy)} who={w.addedBy === me ? "me" : "them"} size={30} />
      <div className="feed-body">
        <div>
          <span className="serif bold" style={{ color: "var(--brown)", fontSize: 15 }}>{w.title}</span>
          <span className="muted small"> · {w.kind} · added by {w.addedBy === me ? "you" : name(w.addedBy)}</span>
          {both && <span className="chip static on" style={{ marginLeft: 8 }}>mutual yes</span>}
        </div>
        {w.notes && <div className="mt8 pre small">{w.notes}</div>}

        <div className="row mt8" style={{ flexWrap: "wrap" }}>
          <span className="small muted" style={{ width: 40 }}>You:</span>
          {INTEREST.map((i) => (
            <button key={i.id} className={"chip" + (interest[me] === i.id ? " on" : "")}
              onClick={() => updateWant(w.id, { [`interest.${me}`]: interest[me] === i.id ? null : i.id })}>
              {i.label}
            </button>
          ))}
          {partner && (
            <span className="small muted" style={{ marginLeft: 12 }}>
              {name(partner)}: <b>{INTEREST.find((i) => i.id === interest[partner])?.label || "hasn't answered"}</b>
            </span>
          )}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end" }}>
        <button className="btn btn-green btn-sm" onClick={() => go(`/log?want=${w.id}`)}>We tried it</button>
        <button className="link small" style={{ color: "var(--muted)" }}
          onClick={() => { if (window.confirm(`Remove "${w.title}"?`)) deleteWant(w.id); }}>remove</button>
      </div>
    </div>
  );
}
