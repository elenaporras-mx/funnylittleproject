import React, { useState } from "react";
import { addRequest, updateRequest, deleteRequest } from "../data";
import { REQUEST_STATUS } from "../constants";
import { relTime } from "../utils";
import { Avatar } from "../components/ui";

// Feature requests for the site itself: either of you can ask for something,
// +1 the other's ideas, and move them along as they get built.
export default function Requests({ ctx }) {
  const { requests, me, name, notify } = ctx;
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [filter, setFilter] = useState("active");

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addRequest(me, { title: title.trim(), details: details.trim() });
    setTitle("");
    setDetails("");
    notify("Request added");
  };

  const active = (r) => r.status === "open" || r.status === "in-progress";
  const shown = requests.filter((r) =>
    filter === "active" ? active(r) : filter === "mine" ? r.by === me : r.status === filter
  );
  // In progress first, then most +1s, then newest
  const plus = (r) => Object.values(r.plusOnes || {}).filter(Boolean).length;
  shown.sort((a, b) =>
    (b.status === "in-progress") - (a.status === "in-progress") || plus(b) - plus(a) || b.createdAt - a.createdAt
  );

  const count = (f) =>
    requests.filter((r) => (f === "active" ? active(r) : f === "mine" ? r.by === me : r.status === f)).length;

  return (
    <div className="cols-side">
      <aside>
        <h3 className="section-title">Show</h3>
        <ul className="side-list">
          {[["active", "Open & in progress"], ["mine", "Mine"], ["done", "Done"], ["wont", "Won't do"]].map(([k, label]) => (
            <li key={k} className={filter === k ? "active" : ""}>
              <button className="link" onClick={() => setFilter(k)}>{label}</button>
              <span className="muted">({count(k)})</span>
            </li>
          ))}
        </ul>
        <p className="muted small">
          Ideas for goodsex itself: features, fixes, things that bug you. +1 the ones you want too.
        </p>
      </aside>

      <section>
        <h1 className="mb16">Feature requests</h1>

        <form className="box mb16" onSubmit={add}>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="I wish goodsex could…" maxLength={100} />
          <textarea className="textarea mt8" style={{ minHeight: 60 }} rows={2} value={details}
            onChange={(e) => setDetails(e.target.value)} placeholder="More detail (optional)" />
          <button className="btn btn-green mt8" disabled={!title.trim()}>Add request</button>
        </form>

        {shown.length === 0 && <p className="muted">Nothing here.</p>}
        {shown.map((r) => <RequestRow key={r.id} r={r} me={me} name={name} />)}
      </section>
    </div>
  );
}

function RequestRow({ r, me, name }) {
  const mine = r.by === me;
  const plusOnes = Object.entries(r.plusOnes || {}).filter(([, v]) => v).map(([u]) => u);
  const iPlussed = plusOnes.includes(me);
  const status = REQUEST_STATUS.find((s) => s.id === r.status) || REQUEST_STATUS[0];

  return (
    <div className="feed-item">
      <Avatar name={name(r.by)} who={mine ? "me" : "them"} size={30} />
      <div className="feed-body">
        <div className="row" style={{ flexWrap: "wrap" }}>
          <span className="serif bold" style={{ color: "var(--brown)", fontSize: 15 }}>{r.title}</span>
          <span className={"status-pill " + status.id}>{status.label}</span>
        </div>
        <div className="muted small">
          {mine ? "you" : name(r.by)} · {relTime(r.createdAt)}
          {plusOnes.length > 0 && ` · +1 from ${plusOnes.map((u) => (u === me ? "you" : name(u))).join(" & ")}`}
        </div>
        {r.details && <div className="mt8 pre">{r.details}</div>}
        <div className="row mt8" style={{ flexWrap: "wrap" }}>
          {!mine && (
            <button className={"chip" + (iPlussed ? " on" : "")} onClick={() => updateRequest(r.id, { [`plusOnes.${me}`]: !iPlussed })}>
              +1
            </button>
          )}
          <select className="select" style={{ width: 140, padding: "3px 6px", fontSize: 12 }} value={r.status}
            onChange={(e) => updateRequest(r.id, { status: e.target.value })}>
            {REQUEST_STATUS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          {mine && (
            <button className="link small" style={{ color: "var(--muted)" }}
              onClick={() => { if (window.confirm(`Delete "${r.title}"?`)) deleteRequest(r.id); }}>delete</button>
          )}
        </div>
      </div>
    </div>
  );
}
