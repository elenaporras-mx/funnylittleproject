import React, { useMemo, useState } from "react";
import { createEntry, updateEntry, updateWant } from "../data";
import { DEFAULT_SHELVES, tagGroups, shelfLabel, slugify } from "../constants";
import { today, go, href, countBy } from "../utils";

const TIMES = ["morning", "afternoon", "evening", "late night"];

export default function LogForm({ ctx, editId, wantId }) {
  const { entries, wants, me, partner, name, notify, loading } = ctx;
  const existing = editId ? entries.find((e) => e.id === editId) : null;
  const want = wantId ? wants.find((w) => w.id === wantId) : null;

  if (editId && loading) return <p className="muted">Loading…</p>;
  if (editId && !existing) return <p className="muted">Session not found.</p>;

  return (
    <Form
      key={existing?.id || want?.id || "new"}
      ctx={ctx} existing={existing} want={want}
      me={me} partner={partner} name={name} notify={notify} entries={entries}
    />
  );
}

function Form({ existing, want, me, partner, name, notify, entries }) {
  const [title, setTitle] = useState(existing?.title || (want ? want.title : ""));
  const [date, setDate] = useState(existing?.date || today());
  const [timeOfDay, setTimeOfDay] = useState(existing?.timeOfDay || "");
  const [location, setLocation] = useState(existing?.location || "");
  const [duration, setDuration] = useState(existing?.duration || "");
  const [initiatedBy, setInitiatedBy] = useState(existing?.initiatedBy || "");
  const [tags, setTags] = useState(existing?.tags || []);
  const [shelves, setShelves] = useState(existing?.shelves || (want ? ["firsts"] : []));
  const [notes, setNotes] = useState(existing?.notes || (want?.notes ? `Tried from the list: ${want.notes}` : ""));
  const [customTag, setCustomTag] = useState("");
  const [customShelf, setCustomShelf] = useState("");
  const [busy, setBusy] = useState(false);

  const a = name(me);
  const b = partner ? name(partner) : "partner";
  const groups = tagGroups(a, b);

  // Custom tags/shelves you've used before show up as options too.
  const knownTags = useMemo(() => {
    const preset = new Set(groups.flatMap((g) => g.tags));
    return countBy(entries, (e) => e.tags || []).map(([t]) => t).filter((t) => !preset.has(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, a, b]);
  const knownShelves = useMemo(() => {
    const ids = new Set(DEFAULT_SHELVES.map((s) => s.id));
    entries.forEach((e) => (e.shelves || []).forEach((s) => ids.add(s)));
    shelves.forEach((s) => ids.add(s));
    return [...ids];
  }, [entries, shelves]);
  const pastLocations = useMemo(() => countBy(entries, (e) => e.location).map(([l]) => l).slice(0, 8), [entries]);

  const toggle = (list, set, v) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const addCustomTag = () => {
    const t = customTag.trim().toLowerCase();
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setCustomTag("");
  };
  const addCustomShelf = () => {
    const s = slugify(customShelf);
    if (s && !shelves.includes(s)) setShelves([...shelves, s]);
    setCustomShelf("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    const data = {
      title: title.trim(), date, timeOfDay, location: location.trim(),
      duration: duration ? Number(duration) : null, initiatedBy,
      tags, shelves, notes: notes.trim(),
    };
    if (existing) {
      await updateEntry(existing.id, data);
      notify("Saved");
      go(`/s/${existing.id}`);
    } else {
      const id = await createEntry(data, me);
      if (want) await updateWant(want.id, { status: "tried", entryId: id, triedAt: Date.now() });
      notify("Logged. Now rate it.");
      go(`/s/${id}`);
    }
  };

  const placeholders = ["Sunday Morning, Unhurried", "The One Before Dinner", "Hotel Room, Round Two", "Couldn't Wait Til We Got Home"];

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="small muted mb8">
        <a href={href(existing ? `/s/${existing.id}` : "/sessions")}>‹ {existing ? "Back to session" : "My Sessions"}</a>
      </div>
      <h1 className="mb16">{existing ? "Edit session" : want ? `Log it: ${want.title}` : "Log a session"}</h1>

      <form onSubmit={submit} className="box">
        <div className="field">
          <label className="label">Title</label>
          <input className="input" autoFocus={!existing} value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder={placeholders[new Date().getDate() % placeholders.length]} maxLength={80} />
          <div className="hint">Name it like a book. You'll thank yourselves at Year in Review.</div>
        </div>

        <div className="grid-3" style={{ gap: 12 }}>
          <div className="field">
            <label className="label">Date</label>
            <input className="input" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field">
            <label className="label">Time of day</label>
            <select className="select" value={timeOfDay} onChange={(e) => setTimeOfDay(e.target.value)}>
              <option value="">—</option>
              {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="label">Minutes (roughly)</label>
            <input className="input" type="number" min={1} value={duration} onChange={(e) => setDuration(e.target.value)} />
          </div>
        </div>

        <div className="grid-2" style={{ gap: 12 }}>
          <div className="field">
            <label className="label">Where</label>
            <input className="input" list="gs-locations" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="his place, my place, the Airbnb…" />
            <datalist id="gs-locations">{pastLocations.map((l) => <option key={l} value={l} />)}</datalist>
          </div>
          <div className="field">
            <label className="label">Who started it</label>
            <div className="row-wrap">
              {[me, partner, "both"].filter(Boolean).map((u) => (
                <button type="button" key={u} className={"chip" + (initiatedBy === u ? " on" : "")} onClick={() => setInitiatedBy(initiatedBy === u ? "" : u)}>
                  {u === "both" ? "mutual" : name(u)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="field">
          <label className="label">Tags</label>
          {groups.map((g) => (
            <div key={g.label} className="mb8">
              <div className="small muted mb8" style={{ marginBottom: 4 }}>{g.label}</div>
              <div className="row-wrap">
                {g.tags.map((t) => (
                  <button type="button" key={t} className={"chip" + (tags.includes(t) ? " on" : "")} onClick={() => toggle(tags, setTags, t)}>{t}</button>
                ))}
              </div>
            </div>
          ))}
          {(knownTags.length > 0 || tags.some((t) => !groups.some((g) => g.tags.includes(t)))) && (
            <div className="mb8">
              <div className="small muted" style={{ marginBottom: 4 }}>Yours</div>
              <div className="row-wrap">
                {Array.from(new Set([...knownTags, ...tags.filter((t) => !groups.some((g) => g.tags.includes(t)))])).map((t) => (
                  <button type="button" key={t} className={"chip" + (tags.includes(t) ? " on" : "")} onClick={() => toggle(tags, setTags, t)}>{t}</button>
                ))}
              </div>
            </div>
          )}
          <div className="row mt8">
            <input className="input" style={{ maxWidth: 260 }} value={customTag} onChange={(e) => setCustomTag(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomTag(); } }} placeholder="add your own tag" />
            <button type="button" className="btn btn-sm" onClick={addCustomTag} disabled={!customTag.trim()}>Add</button>
          </div>
        </div>

        <div className="field">
          <label className="label">Shelves</label>
          <div className="row-wrap">
            {knownShelves.map((s) => (
              <button type="button" key={s} className={"chip" + (shelves.includes(s) ? " on" : "")} onClick={() => toggle(shelves, setShelves, s)}>{shelfLabel(s)}</button>
            ))}
          </div>
          <div className="row mt8">
            <input className="input" style={{ maxWidth: 260 }} value={customShelf} onChange={(e) => setCustomShelf(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomShelf(); } }} placeholder="new shelf" />
            <button type="button" className="btn btn-sm" onClick={addCustomShelf} disabled={!customShelf.trim()}>Add</button>
          </div>
        </div>

        <div className="field">
          <label className="label">Synopsis</label>
          <textarea className="textarea" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)}
            placeholder="The shared facts: what happened, how it started. Opinions go in your review." />
        </div>

        <div className="row">
          <button className="btn btn-green" disabled={!title.trim() || busy}>{busy ? "Saving…" : existing ? "Save changes" : "Add to shelf"}</button>
          <button type="button" className="btn" onClick={() => window.history.back()}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
