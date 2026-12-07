import React, { useState } from "react";
import { Stars, Cover, Avatar, ratingLabel, fmtRating } from "../components/ui";
import { FINISHED } from "../constants";
import { fmtDate, relTime, href, avg } from "../utils";

// One person's shelf: every review of theirs you're allowed to see, and their comments.
export default function Profile({ ctx, uid }) {
  const { entries, me, partner, name, rating, comments, members, loading } = ctx;
  const [tab, setTab] = useState("reviews");
  const isMe = uid === me;

  if (loading) return <p className="muted">Loading…</p>;
  if (!members[uid]) return <p className="muted">No one by that link. <a href={href("/")}>Go home</a></p>;

  const reviewed = entries.filter((e) => (e.reviewedBy || {})[uid]);
  const visible = reviewed
    .map((e) => ({ e, r: rating(e.id, uid) }))
    .filter((x) => x.r)
    .sort((a, b) => (b.r.updatedAt || 0) - (a.r.updatedAt || 0));
  const sealed = uid === partner ? reviewed.filter((e) => !(e.reviewedBy || {})[me]).length : 0;
  const started = entries.filter((e) => e.createdBy === uid).length;
  const avgS = avg(visible.map((x) => x.r.stars));
  const avgC = avg(visible.map((x) => x.r.cuddles));
  const theirComments = comments.filter((c) => c.by === uid && entries.some((e) => e.id === c.entryId));
  const entryById = Object.fromEntries(entries.map((e) => [e.id, e]));
  const canSee = isMe || uid === partner;

  return (
    <div style={{ maxWidth: 820 }}>
      <div className="profile-head">
        <Avatar name={name(uid)} who={isMe ? "me" : "them"} size={72} />
        <div>
          <h1>{name(uid)}</h1>
          <div className="muted">{isMe ? "That's you." : uid === partner ? "Your partner." : "An old account (pick your partner in Settings)."}</div>
        </div>
      </div>

      <div className="profile-stats">
        <div className="box"><div className="n">{reviewed.length}</div><div className="l">reviews written</div></div>
        <div className="box"><div className="n">{avgS ? fmtRating(Math.round(avgS * 10) / 10) : "—"}</div><div className="l">★ avg sex rating</div></div>
        <div className="box"><div className="n">{avgC ? fmtRating(Math.round(avgC * 10) / 10) : "—"}</div><div className="l">♥ avg cuddles rating</div></div>
        <div className="box"><div className="n">{started}</div><div className="l">logs started</div></div>
      </div>

      {sealed > 0 && (
        <div className="lock-card mb16">
          <span style={{ fontSize: 20 }}>🔒</span>
          <div className="small">
            {sealed} of {name(uid)}'s reviews {sealed === 1 ? "is" : "are"} sealed until you write yours.{" "}
            <a href={href("/sessions?shelf=unreviewed")}>See which</a>
          </div>
        </div>
      )}

      <div className="tabs">
        <a href={href(`/u/${uid}`)} className={tab === "reviews" ? "active" : ""} onClick={(e) => { e.preventDefault(); setTab("reviews"); }}>
          Reviews ({visible.length})
        </a>
        <a href={href(`/u/${uid}`)} className={tab === "comments" ? "active" : ""} onClick={(e) => { e.preventDefault(); setTab("comments"); }}>
          Comments ({theirComments.length})
        </a>
      </div>

      {tab === "reviews" && (
        !canSee ? <p className="muted">Reviews from this account aren't shown.</p>
        : visible.length === 0 ? <p className="muted">No reviews to show yet.</p>
        : visible.map(({ e, r }) => {
          const fin = FINISHED.find((f) => f.id === r.finished);
          return (
            <div key={e.id} className="review">
              <Cover entry={e} w={54} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <a className="link-brown serif" style={{ fontSize: 19 }} href={href(`/s/${e.id}`)}>{e.title}</a>
                <div className="muted small">{fmtDate(e.date)}{r.updatedAt ? ` · reviewed ${relTime(r.updatedAt)}` : ""}</div>
                <div className="row mt8" style={{ flexWrap: "wrap", gap: "4px 14px" }}>
                  <span className="small"><Stars value={r.stars} size={15} /> <span className="muted">{ratingLabel(r.stars)}</span></span>
                  {r.cuddles ? <span className="small"><Stars kind="hearts" value={r.cuddles} size={15} /></span> : null}
                  {fin && <span className="small muted">{fin.label}</span>}
                </div>
                {r.body && <div className="mt8 pre" style={{ lineHeight: 1.55 }}>{r.body}</div>}
                {r.moreOf && <div className="callout"><b>More of:</b> {r.moreOf}</div>}
                {r.lessOf && <div className="callout less"><b>Less of:</b> {r.lessOf}</div>}
              </div>
            </div>
          );
        })
      )}

      {tab === "comments" && (
        theirComments.length === 0 ? <p className="muted">No comments yet.</p>
        : theirComments.map((c) => (
          <div key={c.entryId + c.id} className="feed-item">
            <div className="feed-body">
              <div className="small muted">
                on <a className="link-brown" href={href(`/s/${c.entryId}`)}>{entryById[c.entryId]?.title}</a> · {relTime(c.ts)}
              </div>
              <div className="comment-quote pre">{c.text}</div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
