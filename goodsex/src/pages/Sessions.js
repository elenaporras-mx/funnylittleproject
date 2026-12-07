import React, { useMemo, useState } from "react";
import { Stars, Cover } from "../components/ui";
import { DEFAULT_SHELVES, shelfLabel } from "../constants";
import { fmtDate, href, go, avg, countBy, tsMillis } from "../utils";

export default function Sessions({ ctx, q }) {
  const { entries, me, partner, name, rating, loading } = ctx;
  const shelf = q.get("shelf") || "all";
  const tag = q.get("tag");
  const search = (q.get("q") || "").toLowerCase();
  const [sort, setSort] = useState({ key: "date", dir: -1 });
  const [searchText, setSearchText] = useState(q.get("q") || "");

  const allShelves = useMemo(() => {
    const ids = new Set(DEFAULT_SHELVES.map((s) => s.id));
    entries.forEach((e) => (e.shelves || []).forEach((s) => ids.add(s)));
    return [...ids];
  }, [entries]);

  const topTags = useMemo(() => countBy(entries, (e) => e.tags || []).slice(0, 20), [entries]);

  const ratingsFor = (e) => {
    const a = rating(e.id, me);
    const b = partner ? rating(e.id, partner) : null;
    const mine = a?.stars || 0;
    const theirs = b?.stars || 0;
    return {
      mine, theirs, mineC: a?.cuddles || 0, theirsC: b?.cuddles || 0,
      avg: avg([mine, theirs]) || 0,
      cuddles: avg([a?.cuddles, b?.cuddles]) || 0,
    };
  };

  let list = entries;
  if (shelf === "unreviewed") list = list.filter((e) => !(e.reviewedBy || {})[me]);
  else if (shelf !== "all") list = list.filter((e) => (e.shelves || []).includes(shelf));
  if (tag) list = list.filter((e) => (e.tags || []).includes(tag));
  if (search) {
    list = list.filter((e) =>
      [e.title, e.location, e.notes, ...(e.tags || [])].join(" ").toLowerCase().includes(search)
    );
  }

  const keyFns = {
    title: (e) => (e.title || "").toLowerCase(),
    date: (e) => e.date || "",
    location: (e) => (e.location || "").toLowerCase(),
    avg: (e) => ratingsFor(e).avg,
    cuddles: (e) => ratingsFor(e).cuddles,
    mine: (e) => ratingsFor(e).mine,
    theirs: (e) => ratingsFor(e).theirs,
    added: (e) => tsMillis(e.createdAt),
  };
  list = [...list].sort((a, b) => {
    const ka = keyFns[sort.key](a), kb = keyFns[sort.key](b);
    return ka < kb ? -sort.dir : ka > kb ? sort.dir : 0;
  });

  const th = (key, label) => (
    <th onClick={() => setSort((s) => ({ key, dir: s.key === key ? -s.dir : key === "title" || key === "location" ? 1 : -1 }))}>
      {label}{sort.key === key ? (sort.dir === 1 ? " ▲" : " ▼") : ""}
    </th>
  );

  const shelfHref = (s) => href(`/sessions${s === "all" ? "" : `?shelf=${s}`}`);
  const count = (s) =>
    s === "all" ? entries.length
    : s === "unreviewed" ? entries.filter((e) => !(e.reviewedBy || {})[me]).length
    : entries.filter((e) => (e.shelves || []).includes(s)).length;

  let heading = "All";
  if (shelf === "unreviewed") heading = "Awaiting your review";
  else if (shelf !== "all") heading = shelfLabel(shelf);

  return (
    <div className="cols-side">
      <aside>
        <h3 className="section-title">Bookshelves</h3>
        <ul className="side-list">
          {["all", "unreviewed", ...allShelves].map((s) => (
            <li key={s} className={shelf === s && !tag ? "active" : ""}>
              <a href={shelfHref(s)}>{s === "all" ? "All" : s === "unreviewed" ? "Awaiting your review" : shelfLabel(s)}</a>
              <span className="muted">({count(s)})</span>
            </li>
          ))}
        </ul>

        {topTags.length > 0 && (
          <>
            <h3 className="section-title">Tags</h3>
            <div className="row-wrap">
              {topTags.map(([t, n]) => (
                <a key={t} className={"chip" + (tag === t ? " on" : "")} href={href(tag === t ? "/sessions" : `/sessions?tag=${encodeURIComponent(t)}`)}>
                  {t} <span style={{ opacity: 0.6 }}>{n}</span>
                </a>
              ))}
            </div>
          </>
        )}
      </aside>

      <section>
        <div className="row mb16" style={{ flexWrap: "wrap", justifyContent: "space-between" }}>
          <h1>
            My Sessions <span className="muted" style={{ fontWeight: 300 }}>›</span> {heading}
          </h1>
          <form className="hide-mobile" onSubmit={(ev) => { ev.preventDefault(); go(`/sessions?q=${encodeURIComponent(searchText.trim())}`); }}>
            <input className="input" style={{ width: 240, borderRadius: 18 }} placeholder="Search logs, tags, places…"
              value={searchText} onChange={(ev) => setSearchText(ev.target.value)} />
          </form>
        </div>
        {(tag || search) && (
          <div className="row mb16 small">
            {tag && <span className="chip static">tag: {tag}</span>}
            {search && <span className="chip static">search: "{q.get("q")}"</span>}
            <a href={href("/sessions")}>clear</a>
          </div>
        )}

        {loading ? (
          <p className="muted">Loading…</p>
        ) : list.length === 0 ? (
          <p className="muted">Nothing here yet. <a href={href("/log")}>Add a new log</a>.</p>
        ) : (
          <table className="gs-table">
            <thead>
              <tr>
                <th style={{ cursor: "default" }}>cover</th>
                {th("title", "title")}
                {th("date", "date")}
                {th("location", "where")}
                {th("avg", "sex ★")}
                {th("cuddles", "cuddles ♥")}
                {th("mine", "my rating")}
                {partner && th("theirs", `${name(partner).toLowerCase()}'s rating`)}
                <th style={{ cursor: "default" }}>shelves</th>
              </tr>
            </thead>
            <tbody>
              {list.map((e) => {
                const r = ratingsFor(e);
                const theyReviewed = partner && (e.reviewedBy || {})[partner];
                const iReviewed = (e.reviewedBy || {})[me];
                return (
                  <tr key={e.id}>
                    <td><Cover entry={e} w={34} /></td>
                    <td><a className="link-brown" href={href(`/s/${e.id}`)}>{e.title}</a></td>
                    <td className="muted" style={{ whiteSpace: "nowrap" }}>{fmtDate(e.date)}</td>
                    <td>{e.location}</td>
                    <td>{r.avg ? r.avg.toFixed(1) : <span className="muted">—</span>}</td>
                    <td>{r.cuddles ? r.cuddles.toFixed(1) : <span className="muted">—</span>}</td>
                    <td>
                      {r.mine ? <RatingPair s={r.mine} c={r.mineC} />
                        : <button className="link small" onClick={() => go(`/s/${e.id}`)}>rate</button>}
                    </td>
                    {partner && (
                      <td>
                        {r.theirs ? <RatingPair s={r.theirs} c={r.theirsC} />
                          : theyReviewed && !iReviewed ? <span className="muted small">sealed</span>
                          : <span className="muted small">—</span>}
                      </td>
                    )}
                    <td className="small">
                      {(e.shelves || []).map((s) => (
                        <a key={s} className="tag-link" href={href(`/sessions?shelf=${s}`)}>{shelfLabel(s).toLowerCase()}</a>
                      ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {/* phones: cards instead of the table */}
        {!loading && list.length > 0 && (
          <div className="session-cards">
            {list.map((e) => {
              const r = ratingsFor(e);
              const sealed = partner && (e.reviewedBy || {})[partner] && !(e.reviewedBy || {})[me];
              return (
                <div key={e.id} className="session-card">
                  <Cover entry={e} w={52} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <a className="link-brown serif" style={{ fontSize: 18 }} href={href(`/s/${e.id}`)}>{e.title}</a>
                    <div className="muted small">{fmtDate(e.date)}{e.location ? ` · ${e.location}` : ""}</div>
                    <div className="row mt8" style={{ flexWrap: "wrap", gap: "4px 14px" }}>
                      <span className="small">
                        <span className="muted">You </span>
                        {r.mine ? <><Stars value={r.mine} size={13} />{r.mineC ? <> <Stars kind="hearts" value={r.mineC} size={13} /></> : null}</>
                          : <a href={href(`/s/${e.id}`)}>rate it</a>}
                      </span>
                      {partner && (
                        <span className="small">
                          <span className="muted">{name(partner)} </span>
                          {r.theirs ? <><Stars value={r.theirs} size={13} />{r.theirsC ? <> <Stars kind="hearts" value={r.theirsC} size={13} /></> : null}</>
                            : <span className="muted">{sealed ? "sealed" : "—"}</span>}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function RatingPair({ s, c }) {
  return (
    <div style={{ whiteSpace: "nowrap", lineHeight: 1.3 }}>
      <Stars value={s} size={13} />
      {c ? <div><Stars kind="hearts" value={c} size={13} /></div> : null}
    </div>
  );
}
