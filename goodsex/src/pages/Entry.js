import React, { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
import { useDoc, saveReview, updateEntry, deleteEntry, addComment } from "../data";
import { Stars, Cover, Avatar, CoverPicker, PersonLink, ratingLabel, fmtRating } from "../components/ui";
import { DEFAULT_SHELVES, SUBRATINGS, FINISHED, shelfLabel } from "../constants";
import { fmtDate, relTime, href, go, avg } from "../utils";

export default function Entry({ ctx, id }) {
  const { entries, me, partner, name, loading, notify } = ctx;
  const e = entries.find((x) => x.id === id);

  const rb = e?.reviewedBy || {};
  const iReviewed = !!rb[me];
  const theyReviewed = !!(partner && rb[partner]);

  const [coverOpen, setCoverOpen] = useState(false);
  const [coverDraft, setCoverDraft] = useState(null);
  const mine = useDoc(e ? ["entries", id, "reviews", me] : null);
  const theirs = useDoc(e && iReviewed && theyReviewed ? ["entries", id, "reviews", partner] : null);

  if (loading) return <p className="muted">Loading…</p>;
  if (!e) return <p className="muted">This session doesn't exist (anymore). <a href={href("/sessions")}>Back to My Sessions</a></p>;

  const myR = mine.data;
  const theirR = theirs.data;
  const visibleStars = [myR?.stars, theirR?.stars].filter(Boolean);
  const avgStars = avg(visibleStars);
  const avgCuddles = avg([myR?.cuddles, theirR?.cuddles]);
  const hiddenCount = theyReviewed && !iReviewed ? 1 : 0;

  const toggleShelf = async (s) => {
    const cur = e.shelves || [];
    const next = cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s];
    await updateEntry(id, { shelves: next });
  };

  const onDelete = async () => {
    if (!window.confirm(`Delete "${e.title}" and both reviews? This can't be undone.`)) return;
    await deleteEntry(id, Array.from(new Set([me, partner, ...Object.keys(ctx.members)])), me, e.title);
    notify("Session deleted");
    go("/sessions");
  };

  const saveCover = async () => {
    await updateEntry(id, { cover: { palette: coverDraft?.palette || null, pattern: coverDraft?.pattern || "satin" } });
    setCoverOpen(false);
    notify("Cover updated");
  };

  const shelves = Array.from(new Set([...DEFAULT_SHELVES.map((s) => s.id), ...(e.shelves || [])]));
  const doAgain = (e.shelves || []).includes("do-again");

  return (
    <div className="cols-entry">
      {/* ---------------- left ---------------- */}
      <aside className="entry-aside">
        <div>
          <Cover entry={coverOpen && coverDraft ? { ...e, cover: coverDraft } : e} w={210} />
          <button className="link small mt8" onClick={() => { setCoverDraft(e.cover || {}); setCoverOpen((o) => !o); }}>
            {coverOpen ? "Close cover editor" : "Change cover"}
          </button>
        </div>
        <div>
        <button
          className={"btn btn-block mt16 " + (doAgain ? "btn-outline-green" : "btn-green")}
          onClick={() => toggleShelf("do-again")}
        >
          {doAgain ? "✓ On “Do Again”" : "Do Again"}
        </button>

        <div className="mt16 small bold" style={{ color: "var(--brown)" }}>Shelves</div>
        <div className="row-wrap mt8">
          {shelves.filter((s) => s !== "do-again").map((s) => (
            <button key={s} className={"chip" + ((e.shelves || []).includes(s) ? " on" : "")} onClick={() => toggleShelf(s)}>
              {shelfLabel(s)}
            </button>
          ))}
        </div>

        <div className="mt24 row small">
          <a href={href(`/s/${id}/edit`)}>Edit details</a>
          <span className="muted">·</span>
          <button className="link small" style={{ color: "var(--danger)" }} onClick={onDelete}>Delete</button>
        </div>
        </div>
      </aside>

      {/* ---------------- main ---------------- */}
      <section>
        {coverOpen && (
          <div className="box mb16">
            <h3 className="mb8">Cover</h3>
            <CoverPicker entry={e} value={coverDraft} onChange={setCoverDraft} />
            <div className="row mt16">
              <button className="btn btn-green btn-sm" onClick={saveCover}>Save cover</button>
              <button className="btn btn-sm" onClick={() => setCoverOpen(false)}>Cancel</button>
            </div>
          </div>
        )}
        <h1>{e.title}</h1>
        <div className="muted mt8">
          logged by <PersonLink uid={e.createdBy}>{name(e.createdBy)}</PersonLink>
        </div>

        <div className="row mt16" style={{ gap: 28, flexWrap: "wrap" }}>
          <div className="row" style={{ gap: 10 }}>
            <span className="small bold muted" style={{ width: 54 }}>Sex</span>
            <Stars value={avgStars || 0} size={22} />
            <span className="serif" style={{ fontSize: 22, fontWeight: 700 }}>{avgStars ? fmtRating(Math.round(avgStars * 100) / 100) : "—"}</span>
          </div>
          <div className="row" style={{ gap: 10 }}>
            <span className="small bold muted" style={{ width: 54 }}>Cuddles</span>
            <Stars kind="hearts" value={avgCuddles || 0} size={22} />
            <span className="serif" style={{ fontSize: 22, fontWeight: 700 }}>{avgCuddles ? fmtRating(Math.round(avgCuddles * 100) / 100) : "—"}</span>
          </div>
        </div>
        <div className="muted small mt8">
          {visibleStars.length} review{visibleStars.length === 1 ? "" : "s"}
          {hiddenCount ? ` · ${hiddenCount} sealed` : ""}
        </div>

        {e.notes && <p className="mt16 pre" style={{ fontSize: 15, lineHeight: 1.6 }}>{e.notes}</p>}

        <dl className="details mt24">
          <dt>Date</dt><dd>{fmtDate(e.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}{e.timeOfDay ? ` · ${e.timeOfDay}` : ""}</dd>
          {e.location && (<><dt>Where</dt><dd>{e.location}</dd></>)}
          {e.duration ? (<><dt>How long</dt><dd>{e.duration} minutes</dd></>) : null}
          {e.initiatedBy && (<><dt>Initiated by</dt><dd>{name(e.initiatedBy)}</dd></>)}
        </dl>

        {(e.tags || []).length > 0 && (
          <div className="mt16">
            <span className="small bold" style={{ color: "var(--brown)", marginRight: 8 }}>Tags</span>
            {e.tags.map((t) => (
              <a key={t} className="tag-link" href={href(`/sessions?tag=${encodeURIComponent(t)}`)}>{t}</a>
            ))}
          </div>
        )}

        {/* ---------- reviews ---------- */}
        <h3 className="section-title mt32">Ratings &amp; Reviews</h3>
        <ReviewsBlock
          ctx={ctx} entryId={id} myR={myR} myLoading={mine.data === undefined}
          theirR={theirR} iReviewed={iReviewed} theyReviewed={theyReviewed}
        />

        {/* ---------- discussion ---------- */}
        <h3 className="section-title mt32">Discussion</h3>
        <Discussion ctx={ctx} entryId={id} />
      </section>
    </div>
  );
}

// ============================================================================
//  REVIEWS
// ============================================================================

function ReviewsBlock({ ctx, entryId, myR, myLoading, theirR, iReviewed, theyReviewed }) {
  const { me, partner, name } = ctx;
  const [editing, setEditing] = useState(false);

  if (myLoading) return <p className="muted">Loading…</p>;

  return (
    <>
      {/* yours */}
      {!myR || editing ? (
        <ReviewForm
          ctx={ctx} entryId={entryId} initial={myR}
          partnerWaiting={theyReviewed && !iReviewed}
          onDone={() => setEditing(false)}
          onCancel={myR ? () => setEditing(false) : null}
        />
      ) : (
        <ReviewCard r={myR} uid={me} who="me" displayName={name(me)} onEdit={() => setEditing(true)} />
      )}

      {/* theirs */}
      {partner && (
        theyReviewed && !iReviewed ? (
          <div className="lock-card mt16">
            <span style={{ fontSize: 22 }}>🔒</span>
            <div>
              <div className="bold" style={{ color: "var(--brown)" }}>{name(partner)} reviewed this.</div>
              <div className="muted small">Their review stays sealed until you post yours, so neither of you is swayed.</div>
            </div>
          </div>
        ) : !theyReviewed ? (
          iReviewed && (
            <div className="lock-card mt16">
              <span style={{ fontSize: 22 }}>⏳</span>
              <div>
                <div className="bold" style={{ color: "var(--brown)" }}>Waiting on {name(partner)}.</div>
                <div className="muted small">They'll see yours once they post theirs.</div>
              </div>
            </div>
          )
        ) : theirR ? (
          <>
            <ReviewCard r={theirR} uid={partner} who="them" displayName={name(partner)} />
            {myR && <Compare a={myR} b={theirR} nameA={name(me)} nameB={name(partner)} />}
          </>
        ) : (
          <p className="muted">Loading…</p>
        )
      )}
    </>
  );
}

function ReviewForm({ ctx, entryId, initial, partnerWaiting, onDone, onCancel }) {
  const { me, partner, name, notify } = ctx;
  const [stars, setStars] = useState(initial?.stars || 0);
  const [cuddles, setCuddles] = useState(initial?.cuddles || 0);
  const [sub, setSub] = useState(initial?.sub || {});
  const [finished, setFinished] = useState(initial?.finished || "");
  const [body, setBody] = useState(initial?.body || "");
  const [moreOf, setMoreOf] = useState(initial?.moreOf || "");
  const [lessOf, setLessOf] = useState(initial?.lessOf || "");
  const [busy, setBusy] = useState(false);

  const submit = async (ev) => {
    ev.preventDefault();
    if (!stars) return;
    setBusy(true);
    await saveReview(entryId, me, {
      stars, cuddles, sub, finished, body: body.trim(), moreOf: moreOf.trim(), lessOf: lessOf.trim(),
    });
    setBusy(false);
    notify(partnerWaiting ? `Posted. ${name(partner)}'s review is unsealed.` : "Review posted");
    onDone();
  };

  return (
    <form className="box" onSubmit={submit}>
      <div className="row">
        <Avatar name={name(me)} who="me" size={36} />
        <div>
          <div className="bold" style={{ color: "var(--brown)" }}>{initial ? "Edit your review" : "What did you think?"}</div>
          {partnerWaiting && <div className="small" style={{ color: "var(--star)" }}>Post yours to unseal {name(partner)}'s.</div>}
        </div>
      </div>

      <div className="mt16 row">
        <span className="small bold" style={{ width: 90 }}>Sex</span>
        <Stars value={stars} size={28} onChange={setStars} showLabel />
      </div>

      <div className="mt8">
        {SUBRATINGS.map((s) => (
          <div key={s.id} className="row" style={{ marginTop: 4 }}>
            <span className="small muted" style={{ width: 90, paddingLeft: 12 }}>{s.label}</span>
            <Stars value={sub[s.id] || 0} size={16} onChange={(v) => setSub((x) => ({ ...x, [s.id]: v }))} />
          </div>
        ))}
      </div>

      <div className="mt16 row">
        <span className="small bold" style={{ width: 90 }}>Cuddles</span>
        <Stars kind="hearts" value={cuddles} size={28} onChange={setCuddles} showLabel />
      </div>

      <div className="mt16 row">
        <span className="small bold" style={{ width: 90 }}>Did you?</span>
        {FINISHED.map((f) => (
          <button type="button" key={f.id} className={"chip" + (finished === f.id ? " on" : "")} onClick={() => setFinished(finished === f.id ? "" : f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="field mt16">
        <label className="label">Review</label>
        <textarea className="textarea" rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Be honest. Be specific. Be filthy if you want." />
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

      <div className="row">
        <button className="btn btn-green" disabled={!stars || busy}>{busy ? "Posting…" : initial ? "Save" : "Post review"}</button>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
        {!stars && <span className="muted small">Give it a sex rating to post. Cuddles is optional.</span>}
      </div>
    </form>
  );
}

function ReviewCard({ r, uid, who, displayName, onEdit }) {
  const fin = FINISHED.find((f) => f.id === r.finished);
  const subs = SUBRATINGS.filter((s) => r.sub?.[s.id]);
  return (
    <div className="review">
      <Avatar name={displayName} who={who} size={44} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="review-meta">
          <PersonLink uid={uid}>{displayName}</PersonLink>
          <span className="muted"> · sex </span>
          <Stars value={r.stars} size={14} />
          <span className="muted small" style={{ marginLeft: 6 }}>{ratingLabel(r.stars)}</span>
          {r.cuddles ? (
            <>
              <span className="muted"> · cuddles </span>
              <Stars kind="hearts" value={r.cuddles} size={14} />
            </>
          ) : null}
          <span className="muted small" style={{ float: "right" }}>
            {relTime(r.updatedAt)}
            {onEdit && <> · <button className="link small" onClick={onEdit}>edit</button></>}
          </span>
        </div>
        {(subs.length > 0 || fin) && (
          <div className="subratings">
            {subs.map((s) => (
              <span key={s.id}>{s.label} <Stars value={r.sub[s.id]} size={11} /></span>
            ))}
            {fin && <span>· {fin.label}</span>}
          </div>
        )}
        {r.body && <div className="mt8 pre" style={{ fontSize: 15, lineHeight: 1.6 }}>{r.body}</div>}
        {r.moreOf && <div className="callout"><b>More of:</b> {r.moreOf}</div>}
        {r.lessOf && <div className="callout less"><b>Less of:</b> {r.lessOf}</div>}
      </div>
    </div>
  );
}

function Compare({ a, b, nameA, nameB }) {
  const diff = Math.abs((a.stars || 0) - (b.stars || 0));
  const verdict = diff === 0 ? "You agreed exactly." : diff <= 1 ? "Basically on the same page." : `${fmtRating(diff)} stars apart. Worth a conversation.`;
  const rows = [
    { id: "_sex", label: "Sex", a: a.stars, b: b.stars },
    { id: "_cuddles", label: "Cuddles", a: a.cuddles, b: b.cuddles, hearts: true },
    ...SUBRATINGS.map((s) => ({ id: s.id, label: s.label, a: a.sub?.[s.id], b: b.sub?.[s.id] })),
  ].filter((r) => r.a || r.b);
  return (
    <div className="box-tint mt16">
      <div className="bold" style={{ color: "var(--brown)" }}>{verdict}</div>
      {rows.length > 0 && (
        <div className="compare mt8">
          <span />
          <span className="small bold">{nameA}</span>
          <span className="small bold">{nameB}</span>
          {rows.map((r) => (
            <React.Fragment key={r.id}>
              <span className="muted">{r.label}</span>
              <span>{r.a ? <Stars kind={r.hearts ? "hearts" : undefined} value={r.a} size={12} /> : "—"}</span>
              <span>{r.b ? <Stars kind={r.hearts ? "hearts" : undefined} value={r.b} size={12} /> : "—"}</span>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
//  DISCUSSION
// ============================================================================

function Discussion({ ctx, entryId }) {
  const { me, name } = ctx;
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");

  useEffect(() => {
    const q = query(collection(db, "entries", entryId, "comments"), orderBy("ts", "asc"));
    return onSnapshot(q, (s) => setComments(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {});
  }, [entryId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    await addComment(entryId, me, text.trim());
    setText("");
  };

  return (
    <div>
      {comments.length === 0 && <p className="muted small">No comments yet. Follow-ups, requests, inside jokes: they go here.</p>}
      {comments.map((c) => (
        <div key={c.id} className="feed-item">
          <Avatar name={name(c.by)} who={c.by === me ? "me" : "them"} size={28} />
          <div className="feed-body">
            <PersonLink uid={c.by}>{name(c.by)}</PersonLink>
            <span className="muted small" style={{ marginLeft: 8 }}>{relTime(c.ts)}</span>
            <div className="pre">{c.text}</div>
          </div>
        </div>
      ))}
      <form onSubmit={submit} className="mt16">
        <textarea className="textarea" style={{ minHeight: 60 }} rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment…"
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(e); }} />
        <div className="row mt8">
          <button className="btn btn-sm" disabled={!text.trim()}>Comment</button>
          <span className="muted small">⌘/Ctrl + Enter</span>
        </div>
      </form>
    </div>
  );
}
