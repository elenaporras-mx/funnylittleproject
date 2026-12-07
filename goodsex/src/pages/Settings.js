import React, { useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { setMemberName, setGoal, saveUserSettings, selfDestruct, removeMember } from "../data";
import { setPin, checkPin } from "../pin";
import { changePassword, sendReset, authMessage } from "../account";

const CONFIRM_PHRASE = "delete everything";

export default function Settings({ ctx }) {
  const { me, partner, name, space, userDoc, notify } = ctx;
  const year = new Date().getFullYear();

  return (
    <div style={{ maxWidth: 640 }}>
      <h1 className="mb16">Settings</h1>

      <Section title="Profile">
        <NameForm me={me} current={name(me)} notify={notify} />
      </Section>

      <Section title="Your partner">
        <PartnerPicker ctx={ctx} />
      </Section>

      <Section title={`${year} challenge`}>
        <GoalForm year={year} current={space.goals?.[String(year)]} notify={notify} />
      </Section>

      <Section title="PIN & auto-lock">
        <LockPrefs me={me} userDoc={userDoc} notify={notify} />
        <ChangePin me={me} userDoc={userDoc} notify={notify} />
        <p className="muted small mt16">
          Tip: press <b>Esc</b> twice anywhere to lock instantly.
        </p>
      </Section>

      <Section title="Account">
        <p className="small mb16">Signed in as <b>{auth.currentUser?.email}</b></p>
        <ChangePassword notify={notify} />
        <button className="btn mt24" onClick={() => signOut(auth)}>Sign out</button>
      </Section>

      <SelfDestruct me={me} partner={partner} others={Object.keys(ctx.members).filter((u) => u !== me)} userDoc={userDoc} partnerName={partner ? name(partner) : "your partner"} />
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mb16 mt24">
      <h3 className="section-title">{title}</h3>
      {children}
    </div>
  );
}

function NameForm({ me, current, notify }) {
  const [v, setV] = useState(current);
  return (
    <form className="row" onSubmit={async (e) => { e.preventDefault(); if (!v.trim()) return; await setMemberName(me, v.trim()); notify("Name updated"); }}>
      <input className="input" style={{ maxWidth: 240 }} value={v} onChange={(e) => setV(e.target.value)} maxLength={24} />
      <button className="btn btn-sm" disabled={!v.trim() || v.trim() === current}>Save</button>
    </form>
  );
}

function GoalForm({ year, current, notify }) {
  const [v, setV] = useState(current || 52);
  return (
    <form className="row" onSubmit={async (e) => { e.preventDefault(); await setGoal(year, Math.max(1, Number(v) || 1)); notify("Goal saved"); }}>
      <input className="input" type="number" min={1} style={{ width: 100 }} value={v} onChange={(e) => setV(e.target.value)} />
      <span className="muted small">sessions this year</span>
      <button className="btn btn-sm">Save</button>
    </form>
  );
}

function LockPrefs({ me, userDoc, notify }) {
  const minutes = userDoc?.lockMinutes ?? 5;
  const onBlur = userDoc?.lockOnBlur ?? true;
  return (
    <div>
      <div className="row mb8">
        <span className="small" style={{ width: 170 }}>Lock after idle for</span>
        <select className="select" style={{ width: 130 }} value={minutes}
          onChange={async (e) => { await saveUserSettings(me, { lockMinutes: Number(e.target.value) }); notify("Saved"); }}>
          {[1, 2, 5, 10, 15, 30].map((n) => <option key={n} value={n}>{n} minute{n > 1 ? "s" : ""}</option>)}
        </select>
      </div>
      <label className="row small" style={{ cursor: "pointer" }}>
        <input type="checkbox" checked={onBlur}
          onChange={async (e) => { await saveUserSettings(me, { lockOnBlur: e.target.checked }); notify("Saved"); }} />
        Lock when I switch tabs or minimize the window
      </label>
    </div>
  );
}

function ChangePin({ me, userDoc, notify }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!(await checkPin(me, userDoc, cur))) { setErr("Current PIN is wrong."); return; }
    if (!/^\d{4,6}$/.test(next)) { setErr("New PIN must be 4–6 digits."); return; }
    await setPin(me, next);
    setCur(""); setNext("");
    notify("PIN changed");
  };

  return (
    <form className="mt16" onSubmit={submit}>
      <div className="small bold mb8" style={{ color: "var(--brown)" }}>Change PIN</div>
      <div className="row">
        <input className="input" style={{ width: 130 }} type="password" inputMode="numeric" placeholder="current" value={cur} onChange={(e) => setCur(e.target.value.replace(/\D/g, "").slice(0, 6))} />
        <input className="input" style={{ width: 130 }} type="password" inputMode="numeric" placeholder="new (4–6)" value={next} onChange={(e) => setNext(e.target.value.replace(/\D/g, "").slice(0, 6))} />
        <button className="btn btn-sm" disabled={!cur || !next}>Change</button>
      </div>
      {err && <div className="error">{err}</div>}
    </form>
  );
}

function SelfDestruct({ me, partner, others, userDoc, partnerName }) {
  const [open, setOpen] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [pin, setPinVal] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const armed = phrase.trim().toLowerCase() === CONFIRM_PHRASE && pin.length >= 4;

  const go = async (e) => {
    e.preventDefault();
    setErr("");
    if (!(await checkPin(me, userDoc, pin))) { setErr("Wrong PIN."); return; }
    setBusy(true);
    try {
      await selfDestruct([me, ...others.filter(Boolean)]);
      try { sessionStorage.clear(); localStorage.clear(); } catch (_) {}
      window.location.hash = "";
      await signOut(auth);
    } catch (ex) {
      setBusy(false);
      setErr("Something failed partway through. Run it again to finish the job.");
    }
  };

  return (
    <div className="mt32">
      <h3 className="section-title" style={{ color: "var(--danger)", borderColor: "#e5b3ae" }}>Danger zone</h3>
      <div className="danger-zone">
        <div className="bold" style={{ color: "var(--danger)" }}>Self-destruct</div>
        <p className="small mt8">
          Permanently deletes <b>everything</b> for both of you: every session, review, comment, Want to Try and
          wishlist item, feature request, goal, name, and both PINs. {partnerName} won't be notified; next time they open goodsex it'll just be empty.
          Your logins still work. There is no undo.
        </p>
        {!open ? (
          <button className="btn btn-danger mt8" onClick={() => setOpen(true)}>Self-destruct…</button>
        ) : (
          <form onSubmit={go} className="mt8">
            <div className="field">
              <label className="label">Type <code>{CONFIRM_PHRASE}</code></label>
              <input className="input" value={phrase} onChange={(e) => setPhrase(e.target.value)} autoComplete="off" />
            </div>
            <div className="field">
              <label className="label">Your PIN</label>
              <input className="input" style={{ width: 140 }} type="password" inputMode="numeric" value={pin}
                onChange={(e) => setPinVal(e.target.value.replace(/\D/g, "").slice(0, 6))} />
            </div>
            <div className="row">
              <button className="btn btn-danger" disabled={!armed || busy}>{busy ? "Deleting…" : "Delete everything, permanently"}</button>
              <button type="button" className="btn" onClick={() => { setOpen(false); setPhrase(""); setPinVal(""); }}>Cancel</button>
            </div>
            {err && <div className="error">{err}</div>}
          </form>
        )}
      </div>
    </div>
  );
}

function ChangePassword({ notify }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (next.length < 6) { setErr("New password must be at least 6 characters."); return; }
    if (next !== confirm) { setErr("The new passwords don't match."); return; }
    setBusy(true);
    try {
      await changePassword(cur, next);
      setCur(""); setNext(""); setConfirm("");
      notify("Password changed");
    } catch (ex) {
      setErr(authMessage(ex));
    }
    setBusy(false);
  };

  const emailLink = async () => {
    try {
      await sendReset(auth.currentUser.email);
      setSent(true);
    } catch (ex) {
      setErr(authMessage(ex));
    }
  };

  return (
    <form onSubmit={submit}>
      <div className="small bold mb8" style={{ color: "var(--brown)" }}>Change password</div>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <input className="input" style={{ width: 170 }} type="password" autoComplete="current-password" placeholder="current password" value={cur} onChange={(e) => setCur(e.target.value)} />
        <input className="input" style={{ width: 170 }} type="password" autoComplete="new-password" placeholder="new password" value={next} onChange={(e) => setNext(e.target.value)} />
        <input className="input" style={{ width: 170 }} type="password" autoComplete="new-password" placeholder="new password again" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <button className="btn btn-sm" disabled={busy || !cur || !next || !confirm}>{busy ? "Saving…" : "Change"}</button>
      </div>
      {err && <div className="error">{err}</div>}
      <div className="hint mt8">
        {sent ? "Reset link sent to your email." : (
          <>Don't remember your current one? <button type="button" className="link small" onClick={emailLink}>Email me a reset link</button></>
        )}
      </div>
    </form>
  );
}

// Pick which member is your partner. Also clean up old/duplicate accounts
// (e.g. after re-creating a login), which otherwise show up as "Elena".
function PartnerPicker({ ctx }) {
  const { me, partner, members, entries, notify } = ctx;
  const others = Object.keys(members).filter((u) => u !== me);

  const activity = (u) => {
    const logged = entries.filter((e) => e.createdBy === u).length;
    const reviewed = entries.filter((e) => (e.reviewedBy || {})[u]).length;
    return `${logged} logged · ${reviewed} reviewed`;
  };

  const choose = async (u) => {
    await saveUserSettings(me, { partner: u });
    notify(`${members[u]?.name || "They"}'s your partner now`);
  };

  const remove = async (u) => {
    const n = members[u]?.name || "this account";
    if (!window.confirm(`Remove "${n}" (…${u.slice(-6)}) from the members list? Their old reviews stay in the database but won't show. This doesn't delete the login.`)) return;
    await removeMember(u);
    notify("Removed");
  };

  if (others.length === 0) return <p className="muted small">No one else has signed in yet.</p>;

  return (
    <div>
      {others.map((u) => (
        <div key={u} className="member-row">
          <input type="radio" name="partner" checked={partner === u} onChange={() => choose(u)} id={`p-${u}`} />
          <label htmlFor={`p-${u}`} style={{ flex: 1, cursor: "pointer" }}>
            <b>{members[u]?.name || "(no name)"}</b>
            <span className="muted small"> · …{u.slice(-6)} · {activity(u)}</span>
          </label>
          {partner !== u && <button className="link small" style={{ color: "var(--danger)" }} onClick={() => remove(u)}>remove</button>}
        </div>
      ))}
      {others.length > 1 && (
        <p className="hint mt8">
          Seeing two of the same name? One is probably an old login. Pick the real one as your partner and remove the other.
        </p>
      )}
    </div>
  );
}
