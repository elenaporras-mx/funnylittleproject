import {
  sendPasswordResetEmail, reauthenticateWithCredential, updatePassword, EmailAuthProvider,
} from "firebase/auth";
import { doc, updateDoc, deleteField } from "firebase/firestore";
import { auth, db } from "./firebase";

// Emails a password-reset link. Firebase doesn't reveal whether the email has
// an account, so the UI shouldn't either.
export const sendReset = (email) => sendPasswordResetEmail(auth, email.trim());

// Confirms the signed-in person knows their current password.
export async function reauth(password) {
  const user = auth.currentUser;
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
}

export async function changePassword(current, next) {
  await reauth(current);
  await updatePassword(auth.currentUser, next);
}

// Forgot PIN: after a password check, remove the PIN so the app asks for a new one.
export async function clearPinWithPassword(uid, password) {
  await reauth(password);
  await updateDoc(doc(db, "users", uid), {
    pinHash: deleteField(), pinSalt: deleteField(), pinLength: deleteField(),
  });
}

export function authMessage(err) {
  const code = err?.code || "";
  if (code.includes("wrong-password") || code.includes("invalid-credential") || code.includes("invalid-login"))
    return "That password isn't right.";
  if (code.includes("weak-password")) return "Pick a longer password (at least 6 characters).";
  if (code.includes("too-many-requests")) return "Too many tries. Wait a few minutes and try again.";
  if (code.includes("invalid-email")) return "That doesn't look like an email address.";
  if (code.includes("network")) return "Couldn't reach the server. Check your connection.";
  return "Something went wrong. Try again.";
}
