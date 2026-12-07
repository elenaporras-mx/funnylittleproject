import React, { useContext, useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import { useDoc, useCollection, useRatings, useAllComments, useSyncStatus } from "./data";
import { useRoute, go, href } from "./utils";
import { Splash, Login, NotAllowed, NameSetup, PinGate, LockContext, Wordmark } from "./components/Gates";
import { Toast } from "./components/ui";
import { Satin } from "./components/Satin";
import Profile from "./pages/Profile";
import Home from "./pages/Home";
import Sessions from "./pages/Sessions";
import Entry from "./pages/Entry";
import LogForm from "./pages/LogForm";
import WantToTry from "./pages/WantToTry";
import YearInReview from "./pages/YearInReview";
import Settings from "./pages/Settings";
import Requests from "./pages/Requests";
import { spotlightYear, revealedYears } from "./yir";

export default function App() {
  const [user, setUser] = useState(undefined);
  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u || null)), []);

  if (user === undefined) return <Splash />;
  if (!user) return <Login />;
  return <Authed key={user.uid} me={user.uid} />;
}

function Authed({ me }) {
  // Every fresh sign-in or page load starts on Home, wherever you left off.
  // (Unlocking the PIN after an auto-lock keeps you where you were.)
  useState(() => {
    if (window.location.hash && window.location.hash !== "#/") {
      window.history.replaceState(null, "", window.location.pathname + window.location.search + "#/");
    }
  });
  const space = useDoc(["meta", "space"]);
  const userDoc = useDoc(["users", me]);

  if (space.error || userDoc.error) return <NotAllowed />;
  if (space.data === undefined || userDoc.data === undefined) return <Splash />;
  if (!space.data?.members?.[me]?.name) return <NameSetup me={me} />;

  return (
    <PinGate me={me} userDoc={userDoc.data}>
      <Shell me={me} space={space.data} userDoc={userDoc.data} />
    </PinGate>
  );
}

function Shell({ me, space, userDoc }) {
  const route = useRoute();
  const [syncKey, setSyncKey] = useState(0);
  // "Synced" shows the last time you hit refresh (or opened/unlocked the app).
  const [refreshedAt, setRefreshedAt] = useState(() => Date.now());
  const entriesRaw = useCollection("entries", "date", "desc", syncKey);
  const wantsRaw = useCollection("wants", "createdAt", "desc", syncKey);
  const wishlistRaw = useCollection("wishlist", "createdAt", "desc", syncKey);
  const requestsRaw = useCollection("requests", "createdAt", "desc", syncKey);
  const activityRaw = useCollection("activity", "ts", "desc", syncKey);
  const comments = useAllComments(syncKey);
  const [toast, setToast] = useState("");

  const members = space.members || {};
  const partner = pickPartner(me, members, userDoc);
  const entries = entriesRaw || [];
  const rating = useRatings(entries, me, partner, syncKey);

  const name = (uid) =>
    uid === "both" ? "both of you" : members[uid]?.name || (uid === me ? "you" : "your partner");

  const toastTimer = useRef(null);
  const notify = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  };

  // Re-subscribe to everything without reloading the page (so no PIN prompt).
  const refresh = () => {
    setSyncKey((k) => k + 1);
    setRefreshedAt(Date.now());
    notify("Refreshed");
  };

  const ctx = {
    me, partner, members, name, space, userDoc,
    entries, wants: wantsRaw || [], wishlist: wishlistRaw || [], requests: requestsRaw || [],
    activity: activityRaw || [], comments,
    rating, notify, refresh, refreshedAt,
    loading: entriesRaw === undefined,
    myName: name(me),
    partnerName: partner ? name(partner) : "your partner",
  };

  const { parts, q } = route;
  let page;
  if (!parts.length) page = <Home ctx={ctx} />;
  else if (parts[0] === "sessions") page = <Sessions ctx={ctx} q={q} />;
  else if (parts[0] === "s" && parts[1] && parts[2] === "edit") page = <LogForm ctx={ctx} editId={parts[1]} />;
  else if (parts[0] === "s" && parts[1]) page = <Entry key={parts[1]} ctx={ctx} id={parts[1]} />;
  else if (parts[0] === "log") page = <LogForm key={q.toString()} ctx={ctx} wantId={q.get("want")} />;
  else if (parts[0] === "want") page = <WantToTry ctx={ctx} tab={q.get("tab")} />;
  else if (parts[0] === "stats") page = <YearInReview ctx={ctx} year={parts[1]} />;
  else if (parts[0] === "settings") page = <Settings ctx={ctx} />;
  else if (parts[0] === "requests") page = <Requests ctx={ctx} />;
  else if (parts[0] === "u" && parts[1]) page = <Profile key={parts[1]} ctx={ctx} uid={parts[1]} />;
  else page = <div className="muted">Page not found. <a href={href("/")}>Go home</a></div>;

  return (
    <>
      <Header ctx={ctx} active={parts[0] || "home"} />
      <main className="page">{page}</main>
      <Footer ctx={ctx} />
      <Toast message={toast} />
    </>
  );
}

// Which member is "your partner": your choice in Settings, otherwise the other
// member — skipping any old account that has your own name.
function pickPartner(me, members, userDoc) {
  const others = Object.keys(members).filter((u) => u !== me);
  if (userDoc?.partner && members[userDoc.partner] && userDoc.partner !== me) return userDoc.partner;
  const myName = (members[me]?.name || "").trim().toLowerCase();
  return others.find((u) => (members[u]?.name || "").trim().toLowerCase() !== myName) || others[0] || null;
}

function useNow(ms = 30000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function SyncChip({ onRefresh, at }) {
  const { error } = useSyncStatus();
  const now = useNow();
  const s = at ? Math.max(0, Math.floor((now - at) / 1000)) : null;
  const ago = s === null ? "syncing…" : s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)}m ago` : `${Math.floor(s / 3600)}h ago`;
  return (
    <button className={"sync-chip" + (error ? " err" : "")} onClick={onRefresh}
      title="Last refreshed. Click to refresh now (no PIN needed).">
      <span className="sync-icon">↻</span>
      <span className="sync-text">{error ? "Offline · retry" : `Synced ${ago}`}</span>
    </button>
  );
}

function Header({ ctx, active }) {
  const lock = useContext(LockContext);
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState(false);
  const pending = ctx.entries.filter((e) => !(e.reviewedBy || {})[ctx.me]).length;
  const spot = spotlightYear();
  const openRequests = ctx.requests.filter((r) => r.status === "open" && r.by !== ctx.me).length;

  // Close the phone menu whenever the page changes
  useEffect(() => {
    const close = () => setMenu(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    go(`/sessions?q=${encodeURIComponent(search.trim())}`);
  };

  const links = [
    ["home", "/", "Home"],
    ["sessions", "/sessions", pending ? `My Sessions (${pending})` : "My Sessions"],
    ["want", "/want", "Want to Try"],
  ];
  const spotLink = spot && (
    <a href={href(`/stats/${spot}`)} className={"nav-spotlight" + (active === "stats" ? " active" : "")}>
      ✦ Your {spot} in Sex
    </a>
  );
  const searchForm = (cls) => (
    <form onSubmit={onSearch} className={cls}>
      <input className="gs-search" placeholder="Search logs, tags, places…" value={search} onChange={(e) => setSearch(e.target.value)} />
    </form>
  );

  return (
    <header className="gs-header">
      <Satin className="header-satin" />
      <div className="gs-header-inner">
        <Wordmark onClick={() => go("/")} />
        <nav className="gs-nav hide-mobile">
          {links.map(([k, p, l]) => <a key={k} href={href(p)} className={active === k ? "active" : ""}>{l}</a>)}
          {spotLink}
        </nav>
        <div className="spacer" />
        <span className="hide-mobile"><SyncChip onRefresh={ctx.refresh} at={ctx.refreshedAt} /></span>
        <button className="btn btn-ivory btn-sm" onClick={() => go("/log")}>+ New log</button>
        <div className="header-icons hide-mobile">
          <button className={"icon-btn" + (active === "requests" ? " on" : "")} onClick={() => go("/requests")} title="Request a feature">
            Requests{openRequests ? ` (${openRequests})` : ""}
          </button>
          <button className={"icon-btn" + (active === "settings" ? " on" : "")} onClick={() => go("/settings")}>Settings</button>
          <button className="icon-btn" onClick={lock} title="Lock now (or press Esc twice)">Lock</button>
        </div>
        <button className="menu-btn show-mobile" onClick={() => setMenu((m) => !m)} aria-label="Menu" aria-expanded={menu}>
          {menu ? "✕" : "☰"}
        </button>
      </div>
      {menu && (
        <div className="mobile-menu show-mobile">
          {searchForm("search-mobile")}
          {links.map(([k, p, l]) => <a key={k} href={href(p)} className={active === k ? "active" : ""}>{l}</a>)}
          {spotLink}
          <a href={href("/requests")} className={active === "requests" ? "active" : ""}>Requests{openRequests ? ` (${openRequests})` : ""}</a>
          <a href={href("/settings")} className={active === "settings" ? "active" : ""}>Settings</a>
          <div className="row mt8" style={{ justifyContent: "space-between" }}>
            <SyncChip onRefresh={ctx.refresh} at={ctx.refreshedAt} />
            <button className="btn btn-sm" onClick={lock}>Lock</button>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer({ ctx }) {
  const spot = spotlightYear();
  const past = revealedYears(ctx.entries).filter((y) => Number(y) !== spot);
  return (
    <footer className="footer">
      goodsex · a reading list for two · private, members only
      {past.length > 0 && (
        <div className="mt8">
          Past years in review:{" "}
          {past.map((y, i) => (
            <span key={y}>{i > 0 && " · "}<a href={href(`/stats/${y}`)}>{y}</a></span>
          ))}
        </div>
      )}
    </footer>
  );
}
