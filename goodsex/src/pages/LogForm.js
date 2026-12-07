import React, { useMemo, useState } from "react";
import { createEntry, updateEntry, updateWant, saveReview } from "../data";
import { Stars, CoverPicker } from "../components/ui";
import { DEFAULT_SHELVES, tagGroups, allTags, shelfLabel, slugify, FINISHED } from "../constants";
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
  const [expanded, setExpanded] = useState({});
  const [cover, setCover] = useState(existing?.cover || {});
  const [showCover, setShowCover] = useState(false);
  // Your review, posted together with a new session (optional)
  const [stars, setStars] = useState(0);
  const [cuddles, setCuddles] = useState(0);
  const [finished, setFinished] = useState("");
  const [body, setBody] = useState("");
  const [moreOf, setMoreOf] = useState("");
  const [lessOf, setLessOf] = useState("");
  const [customTag, setCustomTag] = useState("");
  const [customShelf, setCustomShelf] = useState("");
  const [busy, setBusy] = useState(false);

  const a = name(me);
  const b = partner ? name(partner) : "partner";
  const groups = tagGroups(a, b);

  // Custom tags/shelves you've used before show up as options too.
  const knownTags = useMemo(() => {
    const preset = new Set(groups.flatMap(allTags));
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
      tags, shelves,
      cover: { palette: cover.palette || null, pattern: cover.pattern || "satin" },
    };
    if (existing) {
      await updateEntry(existing.id, data);
      notify("Saved");
      go(`/s/${existing.id}`);
    } else {
      const id = await createEntry(data, me);
      if (stars) {
        await saveReview(id, me, { stars, cuddles, sub: {}, finished, body: body.trim(), moreOf: moreOf.trim(), lessOf: lessOf.trim() });
      }
      if (want) await updateWant(want.id, { status: "tried", entryId: id, triedAt: Date.now() });
      notify(stars ? "Logged and reviewed" : "Logged. Rate it whenever you're ready.");
      go(`/s/${id}`);
    }
  };

  const placeholders = ["Sunday Morning, Unhurried", "The One Before Dinner", "Hotel Room, Round Two", "Couldn't Wait Til We Got Home"];

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="small muted mb8">
        <a href={href(existing ? `/s/${existing.id}` : "/sessions")}>‹ {existing ? "Back to session" : "My Sessions"}</a>
      </div>
      <h1 className="mb16">{existing ? "Edit session" : want ? `New log: ${want.title}` : "New log"}</h1>

      <form onSubmit={submit} className="box">
        <div className="field">
          <label className="label">Title</label>
          <input className="input" autoFocus={!existing} value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder={placeholders[new Date().getDate() % placeholders.length]} maxLength={80} />
          <button type="button" className="link small mt8" onClick={() => setShowCover((v) => !v)}>
            {showCover ? "Hide cover options" : "Choose a cover"}
          </button>
          {showCover && (
            <div className="mt8">
              <CoverPicker entry={{ id: existing?.id || "new", title: title || "Untitled", date }} value={cover} onChange={setCover} />
            </div>
          )}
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
          {groups.map((g) => {
            const open = expanded[g.label];
            // Hidden tags still show if they're selected
            const shown = open ? allTags(g) : [...g.tags, ...g.more.filter((t) => tags.includes(t))];
            const hiddenCount = allTags(g).length - shown.length;
            return (
              <div key={g.label} className="mb8">
                <div className="small muted" style={{ marginBottom: 4 }}>{g.label}</div>
                <div className="row-wrap">
                  {shown.map((t) => (
                    <button type="button" key={t} className={"chip" + (tags.includes(t) ? " on" : "")} onClick={() => toggle(tags, setTags, t)}>{t}</button>
                  ))}
                  {(hiddenCount > 0 || open) && (
                    <button type="button" className="link small" style={{ padding: "3px 6px" }}
                      onClick={() => setExpanded((x) => ({ ...x, [g.label]: !open }))}>
                      {open ? "fewer" : `+ ${hiddenCount} more`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {(knownTags.length > 0 || tags.some((t) => !groups.some((g) => allTags(g).includes(t)))) && (
            <div className="mb8">
              <div className="small muted" style={{ marginBottom: 4 }}>Yours</div>
              <div className="row-wrap">
                {Array.from(new Set([...knownTags, ...tags.filter((t) => !groups.some((g) => allTags(g).includes(t)))])).map((t) => (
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

        {!existing && (
          <>
            <hr className="form-divider" />
            <div className="row mb8">
              <h3>Your review</h3>
              <span className="muted small">optional, you can also add it later</span>
            </div>
            <div className="row">
              <span className="small bold" style={{ width: 90 }}>Sex</span>
              <Stars value={stars} size={26} onChange={setStars} showLabel />
            </div>
            <div className="row mt8">
              <span className="small bold" style={{ width: 90 }}>Cuddles</span>
              <Stars kind="hearts" value={cuddles} size={26} onChange={setCuddles} showLabel />
            </div>
            <div className="row mt8">
              <span className="small bold" style={{ width: 90 }}>Did you?</span>
              {FINISHED.map((f) => (
                <button type="button" key={f.id} className={"chip" + (finished === f.id ? " on" : "")} onClick={() => setFinished(finished === f.id ? "" : f.id)}>
                  {f.label}
                </button>
              ))}
            </div>
            <div className="field mt16">
              <textarea className="textarea" rows={4} value={body} onChange={(e) => setBody(e.target.value)}
                placeholder="What did you think? Be honest. Be specific. Be filthy if you want." />
            </div>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label className="label">More of this</label>
                <input className="input" value={moreOf} onChange={(e) => setMoreOf(e.target.value)} placeholder="what to keep doing" />
              </div>
              <div className="field">
                <label className="label">Less of this</label>
                <input className="input" value={lessOf} onChange={(e) => setLessOf(e.target.value)} placeholder="what to change or skip" />
              </div>
            </div>
            {!stars && (cuddles || body || moreOf || lessOf || finished) && (
              <div className="small mb8" style={{ color: "var(--star)" }}>Add a sex rating to post your review with it.</div>
            )}
          </>
        )}

        <div className="row">
          <button className="btn btn-green" disabled={!title.trim() || busy}>
            {busy ? "Saving…" : existing ? "Save changes" : stars ? "Add to shelf & post review" : "Add to shelf"}
          </button>
          <button type="button" className="btn" onClick={() => window.history.back()}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
