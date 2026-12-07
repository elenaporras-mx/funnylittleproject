import React from "react";
import { Stars, Cover } from "../components/ui";
import { avg, countBy, parseDate, href, go } from "../utils";
import { FINISHED } from "../constants";
import { Satin } from "../components/Satin";
import { isRevealed, revealedYears, daysUntilReveal, revealLabel } from "../yir";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function YearInReview({ ctx, year: yearParam }) {
  const { entries, me, partner, name, rating, space, loading } = ctx;
  const years = revealedYears(entries);
  const thisYear = String(new Date().getFullYear());
  const year = yearParam || years[0] || thisYear;

  if (loading) return <p className="muted">Loading…</p>;
  if (!isRevealed(year)) return <Sealed year={year} years={years} />;

  const list = entries.filter((e) => (e.date || "").startsWith(year));
  const goal = space.goals?.[year];

  const mineR = (e) => rating(e.id, me);
  const theirsR = (e) => (partner ? rating(e.id, partner) : null);
  const entryAvg = (e) => avg([mineR(e)?.stars, theirsR(e)?.stars]);

  const myAvg = avg(list.map((e) => mineR(e)?.stars));
  const theirAvg = avg(list.map((e) => theirsR(e)?.stars));
  const myCuddles = avg(list.map((e) => mineR(e)?.cuddles));
  const theirCuddles = avg(list.map((e) => theirsR(e)?.cuddles));
  const sexAvg = avg(list.flatMap((e) => [mineR(e)?.stars, theirsR(e)?.stars]));
  const cuddleAvg = avg(list.flatMap((e) => [mineR(e)?.cuddles, theirsR(e)?.cuddles]));
  const entryCuddles = (e) => avg([mineR(e)?.cuddles, theirsR(e)?.cuddles]);
  const coziest = list.filter((e) => entryCuddles(e)).sort((a, b) => entryCuddles(b) - entryCuddles(a))[0];
  const f1 = (n) => (n ? n.toFixed(1) : "—");
  const minutes = list.reduce((s, e) => s + (e.duration || 0), 0);

  const byMonth = MONTHS.map((_, i) => list.filter((e) => parseDate(e.date).getMonth() === i).length);
  const byDay = DAYS.map((_, i) => list.filter((e) => parseDate(e.date).getDay() === i).length);
  const maxMonth = Math.max(1, ...byMonth);
  const maxDay = Math.max(1, ...byDay);
  const busiest = byMonth.indexOf(Math.max(...byMonth));

  const topTags = countBy(list, (e) => e.tags || []).slice(0, 10);
  const topPlaces = countBy(list, (e) => e.location).slice(0, 5);
  const initiated = countBy(list, (e) => e.initiatedBy);
  const maxTag = topTags[0]?.[1] || 1;

  const ranked = list.filter((e) => entryAvg(e)).sort((a, b) => entryAvg(b) - entryAvg(a));
  const best = ranked.slice(0, 5);
  const longest = [...list].filter((e) => e.duration).sort((a, b) => b.duration - a.duration)[0];

  const finishedRate = (getR) => {
    const rs = list.map(getR).filter((r) => r?.finished);
    if (!rs.length) return null;
    const yes = rs.filter((r) => r.finished !== "no").length;
    const multi = rs.filter((r) => r.finished === "multiple").length;
    return { pct: Math.round((yes / rs.length) * 100), multi, n: rs.length };
  };
  const myFin = finishedRate(mineR);
  const theirFin = partner ? finishedRate(theirsR) : null;

  // biggest disagreements (only where both are visible)
  const splits = list
    .map((e) => ({ e, a: mineR(e)?.stars, b: theirsR(e)?.stars }))
    .filter((x) => x.a && x.b && Math.abs(x.a - x.b) >= 2)
    .sort((x, y) => Math.abs(y.a - y.b) - Math.abs(x.a - x.b))
    .slice(0, 3);

  return (
    <div>
      <YearChips years={years} year={year} />

      <div className="yir-banner">
        <Satin />
        <div className="small" style={{ letterSpacing: "0.1em", opacity: 0.8 }}>GOODSEX · YEAR IN REVIEW</div>
        <h1 className="mt8">Your {year} in Sex</h1>
        <div className="big-stats">
          <div className="big-stat"><div className="n">{list.length}</div><div className="l">sessions{goal ? ` of ${goal}` : ""}</div></div>
          <div className="big-stat"><div className="n">{minutes ? Math.round(minutes / 60) : "—"}</div><div className="l">hours, roughly</div></div>
          <div className="big-stat"><div className="n">{f1(sexAvg)}</div><div className="l">★ avg sex rating</div></div>
          <div className="big-stat"><div className="n">{f1(cuddleAvg)}</div><div className="l">♥ avg cuddles rating</div></div>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="box" style={{ textAlign: "center", padding: 36 }}>
          <p className="muted">Nothing logged in {year} yet.</p>
          <button className="btn btn-green mt8" onClick={() => go("/log")}>+ New log</button>
        </div>
      ) : (
        <>
          <div className="grid-2">
            <div>
              <h3 className="section-title">By month {busiest >= 0 && byMonth[busiest] > 0 && <span className="see-all muted">busiest: {MONTHS[busiest]}</span>}</h3>
              <div className="bars">
                {byMonth.map((n, i) => (
                  <div key={i} className="bar">
                    <span className="val">{n || ""}</span>
                    <div className="fill" style={{ height: `${(n / maxMonth) * 100}%` }} />
                    <span className="lbl">{MONTHS[i][0]}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="section-title">By day of the week</h3>
              <div className="bars">
                {byDay.map((n, i) => (
                  <div key={i} className="bar">
                    <span className="val">{n || ""}</span>
                    <div className="fill" style={{ height: `${(n / maxDay) * 100}%`, background: "var(--star)" }} />
                    <span className="lbl">{DAYS[i]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <h3 className="section-title mt32">Highest rated sex</h3>
          {best.length === 0 ? (
            <p className="muted small">Rate a few sessions and your top shelf shows up here.</p>
          ) : (
            <div className="row" style={{ gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
              {best.map((e, i) => (
                <div key={e.id} style={{ width: 120 }}>
                  <Cover entry={e} w={120} />
                  <div className="mt8 small bold">#{i + 1} <a className="link-brown" href={href(`/s/${e.id}`)}>{e.title}</a></div>
                  <Stars value={entryAvg(e)} size={13} /> <span className="small muted">{entryAvg(e).toFixed(1)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="grid-2 mt32">
            <div>
              <h3 className="section-title">Most-used tags</h3>
              {topTags.length === 0 ? <p className="muted small">No tags yet.</p> : topTags.map(([t, n]) => (
                <div key={t} className="hbar">
                  <a href={href(`/sessions?tag=${encodeURIComponent(t)}`)}>{t}</a>
                  <div className="track"><div style={{ width: `${(n / maxTag) * 100}%` }} /></div>
                  <span className="muted">{n}</span>
                </div>
              ))}
            </div>
            <div>
              <h3 className="section-title">The fine print</h3>
              <dl className="details">
                {(myAvg || myCuddles) && (<><dt>Your ratings</dt><dd>★ {f1(myAvg)} sex · ♥ {f1(myCuddles)} cuddles</dd></>)}
                {partner && (theirAvg || theirCuddles) && (<><dt>{name(partner)}'s ratings</dt><dd>★ {f1(theirAvg)} sex · ♥ {f1(theirCuddles)} cuddles</dd></>)}
                {coziest && (<><dt>Coziest</dt><dd><a href={href(`/s/${coziest.id}`)}>{coziest.title}</a> · ♥ {entryCuddles(coziest).toFixed(1)}</dd></>)}
                {myFin && (<><dt>You finished</dt><dd>{myFin.pct}% of the time{myFin.multi ? `, multiples ${myFin.multi}×` : ""}</dd></>)}
                {theirFin && (<><dt>{name(partner)} finished</dt><dd>{theirFin.pct}% of the time{theirFin.multi ? `, multiples ${theirFin.multi}×` : ""}</dd></>)}
                {longest && (<><dt>Longest</dt><dd><a href={href(`/s/${longest.id}`)}>{longest.title}</a> · {longest.duration} min</dd></>)}
                {topPlaces.length > 0 && (<><dt>Top spots</dt><dd>{topPlaces.map(([p, n]) => `${p} (${n})`).join(", ")}</dd></>)}
                {initiated.length > 0 && (<><dt>Who started it</dt><dd>{initiated.map(([u, n]) => `${u === "both" ? "mutual" : name(u)} ${n}`).join(" · ")}</dd></>)}
                {goal && (<><dt>Goal</dt><dd>{list.length >= goal ? `Hit it. ${list.length - goal} over.` : `${goal - list.length} to go`}</dd></>)}
              </dl>
              {!myFin && !theirFin && <p className="muted small mt8">Fill in "Did you?" on your reviews to see finish rates. ({FINISHED.map((f) => f.label.toLowerCase()).join(" / ")})</p>}
            </div>
          </div>

          {splits.length > 0 && (
            <>
              <h3 className="section-title mt32">Where you disagreed</h3>
              {splits.map(({ e, a, b }) => (
                <div key={e.id} className="row mb8">
                  <a className="link-brown" style={{ minWidth: 220 }} href={href(`/s/${e.id}`)}>{e.title}</a>
                  <span className="small">{name(me)} <Stars value={a} size={12} /></span>
                  <span className="small" style={{ marginLeft: 12 }}>{name(partner)} <Stars value={b} size={12} /></span>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}

function YearChips({ years, year }) {
  if (!years.length) return null;
  return (
    <div className="row mb16">
      <span className="small muted">Year:</span>
      {years.map((y) => (
        <a key={y} className={"chip" + (y === year ? " on" : "")} href={href(`/stats/${y}`)}>{y}</a>
      ))}
    </div>
  );
}

function Sealed({ year, years }) {
  const days = daysUntilReveal(year);
  return (
    <div>
      <YearChips years={years} year={year} />
      <div className="box yir-sealed">
        <div style={{ fontSize: 30 }}>🔒</div>
        <h1 className="mt8">Your {year} in Sex is still being written</h1>
        <p className="muted mt8">It unlocks on {revealLabel(year)}. Keep logging.</p>
        <div className="n mt24">{days}</div>
        <div className="muted small">day{days === 1 ? "" : "s"} to go</div>
        {years.length > 0 && <p className="small mt24">In the meantime, look back at {years.map((y, i) => (
          <span key={y}>{i > 0 && ", "}<a href={href(`/stats/${y}`)}>{y}</a></span>
        ))}.</p>}
      </div>
    </div>
  );
}
