import { saveUserSettings } from "./data";

const toHex = (buf) =>
  Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");

export async function hashPin(uid, salt, pin) {
  const data = new TextEncoder().encode(`${uid}:${salt}:${pin}`);
  return toHex(await crypto.subtle.digest("SHA-256", data));
}

function newSalt() {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return toHex(a);
}

export async function setPin(uid, pin) {
  const salt = newSalt();
  await saveUserSettings(uid, {
    pinSalt: salt,
    pinHash: await hashPin(uid, salt, pin),
    pinLength: pin.length,
  });
}

export async function checkPin(uid, userDoc, pin) {
  if (!userDoc?.pinHash) return false;
  return (await hashPin(uid, userDoc.pinSalt, pin)) === userDoc.pinHash;
}
