import React, { useEffect, useRef, useState, createContext } from "react";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "../firebase";
import { setMemberName } from "../data";
import { setPin, checkPin } from "../pin";
import { sendReset, clearPinWithPassword, authMessage } from "../account";
import { Satin, InkWordmark } from "./Satin";

export const LockContext = createContext(() => {});

export function Wordmark({ onClick }) {
  return <InkWordmark size="sm" onClick={onClick} />;
}

// Page-load intro: the satin billows and settles like a blanket being shaken
// out over a bed, THEN the wordmark writes itself in and the card rises.
// Timed from the first gate screen shown, so it carries on smoothly when the
// loading screen hands over to sign-in or the PIN lock.
const INTRO_MS = { logo: 2000, card: 2700, total: 4200 };
let introStart = null;

function Gate({ children }) {
  const [since] = useState(() => {
    if (introStart === null) introStart = performance.now();
    return Math.round(performance.now() - introStart);
  });
  const intro = since < INTRO_MS.total;
  return (
    <div className={"gate" + (intro ? " intro" : "")} style={{ "--since": `${-since}ms` }}>
      <Satin animated />
      <div className="gate-inner">
        <InkWordmark size="lg" delayMs={intro ? INTRO_MS.logo - since : 0} />
        {children}
      </div>
    </div>
  );
}

export function Splash() {
  return <Gate />;
}

// ---------------------------------------------------------------------------
//  LOGIN — sign-in only. Accounts are created by hand in the Firebase console.
// ---------------------------------------------------------------------------

export function Login() {
  const [mode, setMode] = useState("signin"); // signin | reset | sent
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (_) {
      setErr("That didn't work. Check your email and password.");
    }
    setBusy(false);
  };

  const reset = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await sendReset(email);
      setMode("sent");
    } catch (ex) {
      setErr(authMessage(ex));
    }
    setBusy(false);
  };

  const back = () => { setMode("signin"); setErr(""); };

  if (mode === "sent") {
    return (
      <Gate>
        <div className="gate-card">
          <h2 className="mb8">Check your email</h2>
          <p className="muted">
            If {email.trim()} has an account here, a link to reset your password is on its way.
            It can take a minute, and it sometimes lands in spam.
          </p>
          <button className="btn btn-green btn-block mt16" onClick={back}>Back to sign in</button>
        </div>
      </Gate>
    );
  }

  if (mode === "reset") {
    return (
      <Gate>
        <form className="gate-card" onSubmit={reset}>
          <h2 className="mb8">Reset your password</h2>
          <p className="muted small mb16">We'll email you a link to choose a new one.</p>
          <div className="field">
            <label className="label">Email</label>
            <input className="input" type="email" autoComplete="username" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button className="btn btn-green btn-block" disabled={busy || !email.trim()}>
            {busy ? "Sending…" : "Send reset link"}
          </button>
          {err && <div className="error">{err}</div>}
          <button type="button" className="link small mt16" onClick={back}>‹ Back to sign in</button>
        </form>
      </Gate>
    );
  }

  return (
    <Gate>
      <form className="gate-card" onSubmit={submit}>
        <h2 className="mb16">Sign in</h2>
        <div className="field">
          <label className="label">Email</label>
          <input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <label className="label">Password</label>
            <button type="button" className="link small" onClick={() => { setMode("reset"); setErr(""); }}>Forgot password?</button>
          </div>
          <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn btn-green btn-block" disabled={busy || !email || !password}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        {err && <div className="error">{err}</div>}
        <p className="muted small mt16">Members only. There's a waitlist of two and it's full.</p>
      </form>
    </Gate>
  );
}

export function NotAllowed() {
  return (
    <Gate>
      <div className="gate-card">
        <h2 className="mb8">Not on the list</h2>
        <p className="muted">This account isn't allowed in. If it should be, add its UID to firestore.rules and redeploy.</p>
        <button className="btn mt16" onClick={() => signOut(auth)}>Sign out</button>
      </div>
    </Gate>
  );
}

export function NameSetup({ me }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    await setMemberName(me, name.trim());
  };
  return (
    <Gate>
      <form className="gate-card" onSubmit={submit}>
        <h2 className="mb8">Welcome</h2>
        <p className="muted mb16">What should we call you? This name shows up on your reviews and in tags.</p>
        <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={24} />
        <button className="btn btn-green btn-block mt16" disabled={busy || !name.trim()}>Continue</button>
      </form>
    </Gate>
  );
}

// ---------------------------------------------------------------------------
//  PIN
// ---------------------------------------------------------------------------

const isTouch = () => window.matchMedia?.("(pointer: coarse)").matches;

// PIN entry: type with the keyboard, or tap the on-screen keypad (phones).
function PinPad({ length, onComplete, shake }) {
  const [val, setVal] = useState("");
  const ref = useRef(null);
  const max = length || 6;
  // On phones, don't pop the system keyboard over the keypad.
  useEffect(() => { if (!isTouch()) ref.current?.focus(); }, []);
  useEffect(() => { if (shake) setVal(""); }, [shake]);

  const update = (v) => {
    v = v.replace(/\D/g, "").slice(0, max);
    setVal(v);
    if (length && v.length === length) {
      onComplete(v);
      setTimeout(() => setVal(""), 50);
    }
  };
  const onKey = (e) => {
    if (e.key === "Enter" && !length && val.length >= 4) {
      onComplete(val);
      setVal("");
    }
  };

  const slots = length || Math.max(4, val.length);
  return (
    <div style={{ position: "relative" }}>
      <input
        ref={ref}
        className="pin-input"
        type="password"
        inputMode="numeric"
        autoComplete="off"
        value={val}
        onChange={(e) => update(e.target.value)}
        onKeyDown={onKey}
        onBlur={() => { if (!isTouch()) setTimeout(() => ref.current?.focus(), 0); }}
      />
      <div className={"pin-dots" + (shake ? " shake" : "")} onClick={() => !isTouch() && ref.current?.focus()}>
        {Array.from({ length: slots }).map((_, i) => (
          <span key={i} className={i < val.length ? "on" : ""} />
        ))}
      </div>
      <div className="pin-hint">Type your PIN</div>
      <div className="keypad">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) =>
          k === "" ? <span key={i} /> : (
            <button
              key={i} type="button" className="key"
              aria-label={k === "⌫" ? "Delete" : k}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => update(k === "⌫" ? val.slice(0, -1) : val + k)}
            >
              {k}
            </button>
          )
        )}
      </div>
    </div>
  );
}

function PinSetup({ me }) {
  const [first, setFirst] = useState(null);
  const [len, setLen] = useState(4);
  const [err, setErr] = useState("");
  const [shake, setShake] = useState(0);

  const done = async (pin) => {
    if (!first) {
      setFirst(pin);
      return;
    }
    if (pin !== first) {
      setErr("Those didn't match. Start over.");
      setFirst(null);
      setShake((s) => s + 1);
      return;
    }
    await setPin(me, pin);
  };

  return (
    <Gate>
      <div className="gate-card" style={{ textAlign: "center" }}>
        <h2>{first ? "Confirm your PIN" : "Choose a PIN"}</h2>
        <p className="muted small mt8">Asked every time you open goodsex, step away, or switch tabs.</p>
        {!first && (
          <div className="row mt16" style={{ justifyContent: "center" }}>
            {[4, 5, 6].map((n) => (
              <button key={n} className={"chip" + (len === n ? " on" : "")} onClick={() => setLen(n)}>{n} digits</button>
            ))}
          </div>
        )}
        <PinPad key={`${first ? "c" : "f"}-${len}-${shake}`} length={len} onComplete={done} shake={shake} />
        {err && <div className="error">{err}</div>}
      </div>
    </Gate>
  );
}

const MAX_TRIES = 5;

function PinLock({ me, userDoc, onUnlock }) {
  const [forgot, setForgot] = useState(false);
  const [shake, setShake] = useState(0);
  const [tries, setTries] = useState(() => Number(sessionStorage.getItem("gs-tries") || 0));

  const done = async (pin) => {
    if (await checkPin(me, userDoc, pin)) {
      sessionStorage.removeItem("gs-tries");
      onUnlock();
      return;
    }
    const t = tries + 1;
    setTries(t);
    sessionStorage.setItem("gs-tries", String(t));
    setShake((s) => s + 1);
    if (t >= MAX_TRIES) {
      sessionStorage.removeItem("gs-tries");
      signOut(auth);
    }
  };

  if (forgot) return <ForgotPin me={me} onCancel={() => setForgot(false)} />;

  return (
    <Gate>
      <div className="gate-card" style={{ textAlign: "center" }}>
        <h2>Enter PIN</h2>
        <PinPad length={userDoc.pinLength} onComplete={done} shake={shake} />
        {tries > 0 && (
          <div className="error">
            Wrong PIN. {MAX_TRIES - tries} {MAX_TRIES - tries === 1 ? "try" : "tries"} left before you're signed out.
          </div>
        )}
        <div className="row mt16" style={{ justifyContent: "center", gap: 14 }}>
          <button className="link small" onClick={() => setForgot(true)}>Forgot PIN?</button>
          <span className="muted small">·</span>
          <button className="link small" onClick={() => signOut(auth)}>Sign out</button>
        </div>
      </div>
    </Gate>
  );
}

// Forgot PIN: prove it's you with your account password, then pick a new PIN.
// Forgot the password too? Sign out and use "Forgot password?" first.
function ForgotPin({ me, onCancel }) {
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await clearPinWithPassword(me, password);
      sessionStorage.removeItem("gs-tries");
      // The PIN is gone, so the app switches to "Choose a PIN" on its own.
    } catch (ex) {
      setErr(authMessage(ex));
      setBusy(false);
    }
  };

  return (
    <Gate>
      <form className="gate-card" onSubmit={submit}>
        <h2 className="mb8">Forgot your PIN?</h2>
        <p className="muted small mb16">Enter your account password and you'll pick a new PIN.</p>
        <div className="field">
          <label className="label">Password</label>
          <input className="input" type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn btn-green btn-block" disabled={busy || !password}>{busy ? "Checking…" : "Reset PIN"}</button>
        {err && <div className="error">{err}</div>}
        <div className="row mt16" style={{ justifyContent: "space-between" }}>
          <button type="button" className="link small" onClick={onCancel}>‹ Back</button>
          <button type="button" className="link small" onClick={() => signOut(auth)}>Forgot password too? Sign out</button>
        </div>
      </form>
    </Gate>
  );
}

// Wraps the whole app. Nothing inside renders (or stays in the DOM) while locked.
// Locks on: page load, idle timeout, tab switch (optional), or Esc pressed twice.
export function PinGate({ me, userDoc, children }) {
  const [unlocked, setUnlocked] = useState(false);
  const lockMinutes = userDoc?.lockMinutes ?? 5;
  const lockOnBlur = userDoc?.lockOnBlur ?? true;
  const hasPin = !!userDoc?.pinHash;

  // A freshly created PIN counts as unlocking.
  const prevHasPin = useRef(hasPin);
  useEffect(() => {
    if (!prevHasPin.current && hasPin) setUnlocked(true);
    prevHasPin.current = hasPin;
  }, [hasPin]);

  useEffect(() => {
    if (!unlocked) return;
    let timer;
    const lock = () => setUnlocked(false);
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(lock, lockMinutes * 60000);
    };
    const evs = ["mousemove", "mousedown", "keydown", "wheel", "scroll"];
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();

    let lastEsc = 0;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      const now = Date.now();
      if (now - lastEsc < 600) lock();
      lastEsc = now;
    };
    window.addEventListener("keydown", onKey);

    const onVis = () => {
      if (lockOnBlur && document.visibilityState === "hidden") lock();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      clearTimeout(timer);
      evs.forEach((e) => window.removeEventListener(e, reset));
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [unlocked, lockMinutes, lockOnBlur]);

  if (!hasPin) return <PinSetup me={me} />;
  if (!unlocked) return <PinLock me={me} userDoc={userDoc} onUnlock={() => setUnlocked(true)} />;
  return <LockContext.Provider value={() => setUnlocked(false)}>{children}</LockContext.Provider>;
}
