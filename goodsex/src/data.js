import { useEffect, useState, useMemo, useCallback } from "react";
import {
  collection, doc, onSnapshot, query, orderBy, addDoc, setDoc, updateDoc,
  getDocs, writeBatch, serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

// ============================================================================
//  LIVE HOOKS
// ============================================================================

// Subscribe to one document. `path` is an array of segments, or null to skip.
// data: undefined = loading, null = missing / not allowed.
export function useDoc(path) {
  const key = path ? path.join("/") : null;
  const [state, setState] = useState({ data: undefined, error: null, key: null });

  useEffect(() => {
    if (!key) return;
    return onSnapshot(
      doc(db, key),
      (s) => setState({ data: s.exists() ? { id: s.id, ...s.data() } : null, error: null, key }),
      (err) => setState({ data: null, error: err, key })
    );
  }, [key]);

  if (!key) return { data: null, error: null };
  if (state.key !== key) return { data: undefined, error: null };
  return state;
}

// Subscribe to a whole top-level collection. undefined while loading.
export function useCollection(name, orderField, direction = "desc") {
  const [items, setItems] = useState(undefined);
  useEffect(() => {
    const q = orderField
      ? query(collection(db, name), orderBy(orderField, direction))
      : collection(db, name);
    return onSnapshot(
      q,
      (s) => setItems(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => setItems([])
    );
  }, [name, orderField, direction]);
  return items;
}

// Ratings across all entries, respecting blind reviews: we only subscribe to
// the partner's review when we've written ours (the rules enforce the same).
// Returns a getter: rating(entryId, uid) -> review | null
export function useRatings(entries, me, partner) {
  const targets = useMemo(() => {
    const t = [];
    (entries || []).forEach((e) => {
      const rb = e.reviewedBy || {};
      if (rb[me]) {
        t.push([e.id, me]);
        if (partner && rb[partner]) t.push([e.id, partner]);
      }
    });
    return t;
  }, [entries, me, partner]);

  const sig = targets.map((t) => t.join(":")).join("|");
  const [map, setMap] = useState({});

  useEffect(() => {
    const unsubs = targets.map(([eid, uid]) =>
      onSnapshot(
        doc(db, "entries", eid, "reviews", uid),
        (s) => setMap((m) => ({ ...m, [`${eid}:${uid}`]: s.exists() ? s.data() : null })),
        () => {}
      )
    );
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  return useCallback((eid, uid) => map[`${eid}:${uid}`] || null, [map]);
}

// ============================================================================
//  WRITES
// ============================================================================

export async function createEntry(data, me) {
  const ref = await addDoc(collection(db, "entries"), {
    ...data,
    createdBy: me,
    createdAt: serverTimestamp(),
    reviewedBy: {},
  });
  return ref.id;
}

export const updateEntry = (id, data) => updateDoc(doc(db, "entries", id), data);

export async function deleteEntry(id, uids) {
  const b = writeBatch(db);
  uids.filter(Boolean).forEach((u) => b.delete(doc(db, "entries", id, "reviews", u)));
  const cs = await getDocs(collection(db, "entries", id, "comments"));
  cs.forEach((c) => b.delete(c.ref));
  b.delete(doc(db, "entries", id));
  await b.commit();
}

// Review doc + the "reviewedBy" flag are written atomically, so the moment
// the flag appears, the review it points to exists.
export async function saveReview(entryId, me, review) {
  const now = Date.now();
  const b = writeBatch(db);
  b.set(doc(db, "entries", entryId, "reviews", me), { ...review, uid: me, updatedAt: now });
  b.update(doc(db, "entries", entryId), { [`reviewedBy.${me}`]: now });
  await b.commit();
}

export const addComment = (entryId, me, text) =>
  addDoc(collection(db, "entries", entryId, "comments"), { by: me, text, ts: Date.now() });

export const addWant = (me, data) =>
  addDoc(collection(db, "wants"), {
    ...data, addedBy: me, createdAt: Date.now(), status: "want", interest: { [me]: "yes" },
  });
export const updateWant = (id, data) => updateDoc(doc(db, "wants", id), data);
export const deleteWant = (id) => writeBatch(db).delete(doc(db, "wants", id)).commit();

// Wishlist: things one of you wants to buy (toys, lingerie, etc.)
export const addWish = (me, data) =>
  addDoc(collection(db, "wishlist"), { ...data, addedBy: me, createdAt: Date.now(), status: "wanted" });
export const updateWish = (id, data) => updateDoc(doc(db, "wishlist", id), data);
export const deleteWish = (id) => writeBatch(db).delete(doc(db, "wishlist", id)).commit();

// Feature requests for the site itself
export const addRequest = (me, data) =>
  addDoc(collection(db, "requests"), { ...data, by: me, createdAt: Date.now(), status: "open", plusOnes: {} });
export const updateRequest = (id, data) => updateDoc(doc(db, "requests", id), data);
export const deleteRequest = (id) => writeBatch(db).delete(doc(db, "requests", id)).commit();

export const setMemberName = (uid, name) =>
  setDoc(doc(db, "meta", "space"), { members: { [uid]: { name } } }, { merge: true });

export const setGoal = (year, n) =>
  setDoc(doc(db, "meta", "space"), { goals: { [String(year)]: n } }, { merge: true });

export const saveUserSettings = (uid, data) =>
  setDoc(doc(db, "users", uid), data, { merge: true });

// ============================================================================
//  SELF-DESTRUCT
//  Permanently deletes every entry, review, comment, want, wishlist item,
//  feature request, setting and PIN for
//  both people. There is no undo and no backup (unless one was turned on in
//  the Firebase console — see README).
// ============================================================================

export async function selfDestruct(uids) {
  const refs = [];
  const entries = await getDocs(collection(db, "entries"));
  for (const e of entries.docs) {
    uids.forEach((u) => refs.push(doc(db, "entries", e.id, "reviews", u)));
    const cs = await getDocs(collection(db, "entries", e.id, "comments"));
    cs.forEach((c) => refs.push(c.ref));
    refs.push(e.ref);
  }
  for (const name of ["wants", "wishlist", "requests"]) {
    try {
      const snap = await getDocs(collection(db, name));
      snap.forEach((d) => refs.push(d.ref));
    } catch (_) {
      // Collection not readable (e.g. rules not updated yet), so there's nothing in it to delete.
    }
  }
  refs.push(doc(db, "meta", "space"));
  // Your own user doc goes last so your permissions hold until the end.
  const me = uids[0];
  uids.slice(1).forEach((u) => refs.push(doc(db, "users", u)));
  refs.push(doc(db, "users", me));

  for (let i = 0; i < refs.length; i += 400) {
    const b = writeBatch(db);
    refs.slice(i, i + 400).forEach((r) => b.delete(r));
    await b.commit();
  }
}
