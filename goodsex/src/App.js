import React, { useContext, useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import { useDoc, useCollection, useRatings } from "./data";
import { useRoute, go, href } from "./utils";
import { Splash, Login, NotAllowed, NameSetup, PinGate, LockContext, Wordmark } from "./components/Gates";
import { Toast } from "./components/ui";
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
  const entriesRaw = useCollection("entries", "date", "desc");
  const wantsRaw = useCollection("wants", "createdAt", "desc");
  const wishlistRaw = useCollection("wishlist", "createdAt", "desc");
  const requestsRaw = useCollection("requests", "createdAt", "desc");
  const [toast, setToast] = useState("");

  const members = space.members || {};
  const partner = Object.keys(members).find((u) => u !== me) || null;
  const entries = entriesRaw || [];
  const rating = useRatings(entries, me, partner);

  const name = (uid) =>
    uid === "both" ? "both of you" : members[uid]?.name || (uid === me ? "you" : "your partner");

  const toastTimer = useRef(null);
  const notify = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  };

  const ctx = {
    me, partner, members, name, space, userDoc,
    entries, wants: wantsRaw || [], wishlist: wishlistRaw || [], requests: requestsRaw || [],
    rating, notify,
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

function Header({ ctx, active }) {
  const lock = useContext(LockContext);
  const [search, setSearch] = useState("");
  const pending = ctx.entries.filter((e) => !(e.reviewedBy || {})[ctx.me]).length;
  const spot = spotlightYear();
  const openRequests = ctx.requests.filter((r) => r.status === "open" && r.by !== ctx.me).length;

  const onSearch = (e) => {
    e.preventDefault();
    go(`/sessions?q=${encodeURIComponent(search.trim())}`);
  };

  const navLink = (key, path, label) => (
    <a href={href(path)} className={active === key ? "active" : ""}>{label}</a>
  );

  return (
    <header className="gs-header">
      <div className="gs-header-inner">
        <Wordmark onClick={() => go("/")} />
        <nav className="gs-nav">
          {navLink("home", "/", "Home")}
          {navLink("sessions", "/sessions", pending ? `My Sessions (${pending})` : "My Sessions")}
          {navLink("want", "/want", "Want to Try")}
          {spot && (
            <a href={href(`/stats/${spot}`)} className={"nav-spotlight" + (active === "stats" ? " active" : "")}>
              ✦ Your {spot} in Sex
            </a>
          )}
        </nav>
        <form onSubmit={onSearch} style={{ flex: 1, display: "flex" }}>
          <input
            className="gs-search"
            placeholder="Search sessions, tags, places…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
        <button className="btn btn-green btn-sm" onClick={() => go("/log")}>+ Log a session</button>
        <button className={"icon-btn" + (active === "requests" ? " on" : "")} onClick={() => go("/requests")} title="Request a feature">
          Requests{openRequests ? ` (${openRequests})` : ""}
        </button>
        <button className="icon-btn" onClick={() => go("/settings")} title="Settings">Settings</button>
        <button className="icon-btn" onClick={lock} title="Lock now (or press Esc twice)">Lock</button>
      </div>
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
