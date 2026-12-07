// Year in Review, Spotify Wrapped-style.
//
// - The current year's review stays sealed until REVEAL (Dec 1).
// - It's front and center (nav + home banner) from the reveal through the end
//   of January, so the year you just finished is still easy to find.
// - Past years are always viewable, just tucked away (footer, home sidebar).
//
// Change the reveal date here. Month is 0-indexed: 11 = December.
export const REVEAL = { month: 11, day: 1 };

const revealDate = (year) => new Date(year, REVEAL.month, REVEAL.day);

export function isRevealed(year, now = new Date()) {
  const y = Number(year);
  return y < now.getFullYear() || (y === now.getFullYear() && now >= revealDate(y));
}

// The year to show off right now, or null outside the spotlight window.
export function spotlightYear(now = new Date()) {
  const y = now.getFullYear();
  if (now >= revealDate(y)) return y;
  if (now.getMonth() === 0) return y - 1;
  return null;
}

export function daysUntilReveal(year, now = new Date()) {
  return Math.max(0, Math.ceil((revealDate(Number(year)) - now) / 86400000));
}

export function revealLabel(year) {
  return revealDate(Number(year)).toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

// Years that have sessions and have been revealed, newest first.
export function revealedYears(entries, now = new Date()) {
  return Array.from(new Set(entries.map((e) => (e.date || "").slice(0, 4)).filter(Boolean)))
    .filter((y) => isRevealed(y, now))
    .sort()
    .reverse();
}
