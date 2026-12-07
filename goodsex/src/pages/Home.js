import React, { useState } from "react";
import { Stars, Cover, Avatar, Progress, PersonLink, ratingLabel } from "../components/ui";
import { Satin } from "../components/Satin";
import { setGoal } from "../data";
import { fmtDate, relTime, tsMillis, href, go, avg, today } from "../utils";
import { spotlightYear } from "../yir";

export default function Home({ ctx }) {
  const { entries, me, partner, name, wants, space, loading, comments, activity } = ctx;
  const year = new Date().getFullYear();
  const thisYear = entries.filter((e) => (e.date || "").startsWith(String(year)));
  const goal = space.goals?.[String(year)];
  const awaiting = entries.filter((e) => !(e.reviewedBy || {})[me]);

  const byId = Object.fromEntries(entries.map((e) => [e.id, e]));
  const events = [
    ...entries.flatMap((e) => [
      { ts: tsMillis(e.createdAt), who: e.createdBy, kind: "logged", e },
      ...Object.entries(e.reviewedBy || {}).map(([uid, ts]) => ({ ts, who: uid, kind: "reviewed", e })),
    ]),
    ...comments.filter((c) => byId[c.entryId]).map((c) => ({ ts: c.ts, who: c.by, kind: "commented", e: byId[c.entryId], c })),
    ...activity.map((a) => ({ ts: a.ts, who: a.by, kind: a.kind, a })),
  ]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 40);

  // "On this day" — same month/day in an earlier year
  const md = today().slice(5);
  const onThisDay = entries.filter((e) => e.date && e.date.slice(5) === md && !e.date.startsWith(String(year)));

  const openWants = wants.filter((w) => w.status !== "tried").slice(0, 6);

  return (
    <div className="cols-home">
      {/* ---------------- left ---------------- */}
      <aside>
        <ChallengeBox year={year} count={thisYear.length} goal={goal} />

        <h3 className="section-title mt24">
          Awaiting your review
          {awaiting.length > 5 && <a className="see-all" href={href("/sessions?shelf=unreviewed")}>See all</a>}
        </h3>
        {awaiting.length === 0 ? (
          <p className="muted small">All caught up.</p>
        ) : (
          awaiting.slice(0, 5).map((e) => (
            <div key={e.id} className="row mb16" style={{ alignItems: "flex-start" }}>
              <Cover entry={e} w={40} />
              <div>
                <a className="link-brown" href={href(`/s/${e.id}`)}>{e.title}</a>
                <div className="muted small">{fmtDate(e.date)}</div>
                {partner && (e.reviewedBy || {})[partner] && (
                  <div className="small" style={{ color: "var(--star)" }}>{name(partner)} already reviewed</div>
                )}
              </div>
            </div>
          ))
        )}
      </aside>

      {/* ---------------- center ---------------- */}
      <section>
        <YirTeaser entries={entries} />
        <h3 className="section-title">Updates</h3>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : events.length === 0 ? (
          <EmptyState />
        ) : (
          events.map((ev, i) => <FeedItem key={i} ev={ev} ctx={ctx} />)
        )}
      </section>

      {/* ---------------- right ---------------- */}
      <aside>
        <h3 className="section-title">
          Want to try <a className="see-all" href={href("/want")}>See all</a>
        </h3>
        {openWants.length === 0 ? (
          <p className="muted small">Nothing on the list yet. <a href={href("/want")}>Add something</a>.</p>
        ) : (
          <ul className="side-list">
            {openWants.map((w) => (
              <li key={w.id}>
                <a href={href("/want")}>{w.title}</a>
                <span className="muted small">{w.kind}</span>
              </li>
            ))}
          </ul>
        )}

        {onThisDay.length > 0 && (
          <>
            <h3 className="section-title mt24">On this day</h3>
            {onThisDay.map((e) => (
              <div key={e.id} className="row mb8">
                <Cover entry={e} w={30} />
                <div>
                  <a href={href(`/s/${e.id}`)}>{e.title}</a>
                  <div className="muted small">{e.date.slice(0, 4)}</div>
                </div>
              </div>
            ))}
          </>
        )}

        <QuickStats ctx={ctx} />
      </aside>
    </div>
  );
}

function ChallengeBox({ year, count, goal }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(goal || 52);

  return (
    <div className="box-tint">
      <div className="small bold" style={{ color: "var(--brown)", letterSpacing: "0.05em" }}>
        {year} CHALLENGE
      </div>
      <div className="serif mt8" style={{ fontSize: 30, fontWeight: 900, lineHeight: 1 }}>{count}</div>
      <div className="muted small">sessions logged this year</div>

      {goal && !editing ? (
        <>
          <div className="mt8"><Progress value={count} max={goal} /></div>
          <div className="small mt8">
            {count} of {goal} ({Math.min(100, Math.round((count / goal) * 100))}%)
            {" · "}
            <button className="link small" onClick={() => setEditing(true)}>edit</button>
          </div>
          <PaceNote count={count} goal={goal} year={year} />
        </>
      ) : editing || !goal ? (
        <form
          className="mt8"
          onSubmit={(e) => {
            e.preventDefault();
            setGoal(year, Math.max(1, Number(val) || 1));
            setEditing(false);
          }}
        >
          <div className="small mb8">{goal ? "New goal:" : "Set a goal for the year:"}</div>
          <div className="row">
            <input className="input" type="number" min={1} value={val} onChange={(e) => setVal(e.target.value)} style={{ width: 80 }} />
            <button className="btn btn-green btn-sm">Save</button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

function PaceNote({ count, goal, year }) {
  const now = new Date();
  if (now.getFullYear() !== year) return null;
  const start = new Date(year, 0, 1);
  const end = new Date(year + 1, 0, 1);
  const expected = Math.floor(goal * ((now - start) / (end - start)));
  const diff = count - expected;
  if (diff === 0) return <div className="muted small">Right on schedule.</div>;
  return (
    <div className="muted small">
      {diff > 0 ? `${diff} ahead of schedule` : `${-diff} behind schedule`}
    </div>
  );
}

function FeedItem({ ev, ctx }) {
  const { me, name, rating } = ctx;
  const { e, who, kind, ts } = ev;
  const isMe = who === me;
  const who_ = <PersonLink uid={who}>{isMe ? "You" : name(who)}</PersonLink>;

  if (kind === "deleted-log") {
    return (
      <div className="feed-item">
        <Avatar name={name(who)} who={isMe ? "me" : "them"} />
        <div className="feed-body">
          <div>
            {who_} <span className="feed-note">deleted the log “{ev.a.title}”</span>
            <span className="muted small" style={{ float: "right" }}>{relTime(ts)}</span>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "commented") {
    return (
      <div className="feed-item">
        <Avatar name={name(who)} who={isMe ? "me" : "them"} />
        <div className="feed-body">
          <div>
            {who_} commented on <a className="link-brown" href={href(`/s/${e.id}`)}>{e.title}</a>
            <span className="muted small" style={{ float: "right" }}>{relTime(ts)}</span>
          </div>
          <div className="comment-quote pre">{ev.c.text}</div>
        </div>
      </div>
    );
  }

  if (kind === "logged") {
    return (
      <div className="feed-item">
        <Avatar name={name(who)} who={isMe ? "me" : "them"} />
        <div className="feed-body">
          <div>
            {who_} logged <a className="link-brown" href={href(`/s/${e.id}`)}>{e.title}</a>
            <span className="muted small" style={{ float: "right" }}>{relTime(ts)}</span>
          </div>
          <div className="feed-card">
            <Cover entry={e} w={50} />
            <div style={{ minWidth: 0 }}>
              <a className="serif bold" style={{ color: "var(--brown)" }} href={href(`/s/${e.id}`)}>{e.title}</a>
              <div className="muted small">
                {fmtDate(e.date)}{e.location ? ` · ${e.location}` : ""}{e.duration ? ` · ${e.duration} min` : ""}
              </div>
              {(e.tags || []).length > 0 && (
                <div className="small mt8 muted">{e.tags.slice(0, 6).join(" · ")}{e.tags.length > 6 ? " …" : ""}</div>
              )}
              {!(e.reviewedBy || {})[me] && (
                <button className="btn btn-outline-green btn-sm mt8" onClick={() => go(`/s/${e.id}`)}>Rate it</button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // reviewed
  const r = isMe ? rating(e.id, me) : rating(e.id, who);
  const locked = !isMe && !(e.reviewedBy || {})[me];
  return (
    <div className="feed-item">
      <Avatar name={name(who)} who={isMe ? "me" : "them"} />
      <div className="feed-body">
        <div>
          {who_} {r?.stars ? "rated" : "reviewed"}{" "}
          <a className="link-brown" href={href(`/s/${e.id}`)}>{e.title}</a>{" "}
          {r?.stars ? <Stars value={r.stars} size={14} /> : null}
          {r?.cuddles ? <> <Stars kind="hearts" value={r.cuddles} size={14} /></> : null}
          <span className="muted small" style={{ float: "right" }}>{relTime(ts)}</span>
        </div>
        {locked ? (
          <div className="locked-note mt8">
            Their review is sealed until you write yours. <a href={href(`/s/${e.id}`)}>Write yours</a>
          </div>
        ) : r ? (
          <>
            {r.stars ? <div className="muted small">{ratingLabel(r.stars)}</div> : null}
            {r.body && (
              <div className="mt8 pre" style={{ maxHeight: 88, overflow: "hidden" }}>
                {r.body}
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}

function QuickStats({ ctx }) {
  const { entries, me, partner, rating, name } = ctx;
  const mine = avg(entries.map((e) => rating(e.id, me)?.stars));
  const theirs = partner ? avg(entries.map((e) => rating(e.id, partner)?.stars)) : null;
  const myCuddles = avg(entries.map((e) => rating(e.id, me)?.cuddles));
  const theirCuddles = partner ? avg(entries.map((e) => rating(e.id, partner)?.cuddles)) : null;
  const fmt = (n) => (n ? n.toFixed(2) : "—");
  return (
    <>
      <h3 className="section-title mt24">All time</h3>
      <ul className="side-list">
        <li><span>Sessions</span><span className="bold">{entries.length}</span></li>
        <li><span>Your avg ★ / ♥</span><span className="bold">{fmt(mine)} / {fmt(myCuddles)}</span></li>
        {partner && <li><span>{name(partner)}'s avg ★ / ♥</span><span className="bold">{fmt(theirs)} / {fmt(theirCuddles)}</span></li>}
      </ul>
    </>
  );
}

function EmptyState() {
  return (
    <div className="box" style={{ textAlign: "center", padding: 36 }}>
      <h2>Your shelf is empty</h2>
      <p className="muted mt8">Log your first session and it'll show up here, along with both your reviews.</p>
      <button className="btn btn-green mt16" onClick={() => go("/log")}>+ New log</button>
    </div>
  );
}

function YirTeaser({ entries }) {
  const spot = spotlightYear();
  if (!spot) return null;
  const n = entries.filter((e) => (e.date || "").startsWith(String(spot))).length;
  if (!n) return null;
  return (
    <div className="yir-teaser">
      <Satin />
      <div style={{ fontSize: 28 }}>✦</div>
      <div style={{ flex: 1 }}>
        <div className="small" style={{ letterSpacing: "0.1em", opacity: 0.8 }}>IT'S HERE</div>
        <h2>Your {spot} in Sex</h2>
        <div className="small" style={{ opacity: 0.85 }}>{n} sessions, both your ratings, top tags and more.</div>
      </div>
      <button className="btn" onClick={() => go(`/stats/${spot}`)}>See your year</button>
    </div>
  );
}
