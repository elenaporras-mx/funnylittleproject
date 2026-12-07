export const RATING_LABELS = [
  "",
  "didn't do it for me",
  "it was ok",
  "liked it",
  "really liked it",
  "it was amazing",
];

export const DEFAULT_SHELVES = [
  { id: "do-again", label: "Do Again" },
  { id: "favorites", label: "Favorites" },
  { id: "firsts", label: "Firsts" },
  { id: "quickies", label: "Quickies" },
  { id: "never-again", label: "Never Again" },
];

export const shelfLabel = (id) =>
  DEFAULT_SHELVES.find((s) => s.id === id)?.label ||
  id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const slugify = (s) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Tags that involve a specific person use your display names, so nothing
// assumes anyone's anatomy. `tags` show by default; `more` sits behind a
// "+ more" button. Anything else can be added as a custom tag.
export function tagGroups(a, b) {
  return [
    {
      label: "Acts",
      tags: [`oral on ${a}`, `oral on ${b}`, "penetration", "hands", "toys", "69"],
      more: [
        "anal", "vibrator", "mutual masturbation", "edging", "rimming",
        "dirty talk", "roleplay", "restraints", "spanking", "massage",
      ],
    },
    {
      label: "Positions",
      tags: ["missionary", `${a} on top`, `${b} on top`, "from behind", "spooning"],
      more: ["standing", "sitting", "prone", "legs up", "edge of the bed"],
    },
    {
      label: "Setting",
      tags: ["bed", "shower", "couch", "car", "hotel"],
      more: ["kitchen", "outdoors", "morning", "middle of the night", "quickie", "all-nighter"],
    },
    {
      label: "Mood",
      tags: ["tender", "rough", "playful", "lazy", "intense"],
      more: ["spontaneous", "planned", "makeup sex", "celebratory", "tipsy"],
    },
    {
      label: "Extras",
      tags: ["lube", "condom", "lingerie", "blindfold"],
      more: ["mirror", "music", "candles"],
    },
  ];
}

export const allTags = (g) => [...g.tags, ...(g.more || [])];

// Each review has two headline ratings: sex (stored as `stars`, ★) and
// cuddles (stored as `cuddles`, ♥). These sub-ratings break down the sex one.
export const SUBRATINGS = [
  { id: "chemistry", label: "Chemistry" },
  { id: "foreplay", label: "Foreplay" },
  { id: "main", label: "Main event" },
];

export const FINISHED = [
  { id: "no", label: "Didn't finish" },
  { id: "yes", label: "Finished" },
  { id: "multiple", label: "Multiple" },
];

export const WANT_KINDS = ["position", "act", "toy", "place", "scenario", "other"];

export const WISH_KINDS = ["toy", "lingerie", "outfit", "accessory", "other"];

export const REQUEST_STATUS = [
  { id: "open", label: "Open" },
  { id: "in-progress", label: "In progress" },
  { id: "done", label: "Done" },
  { id: "wont", label: "Won't do" },
];

export const INTEREST = [
  { id: "yes", label: "Yes" },
  { id: "maybe", label: "Maybe" },
  { id: "no", label: "Not for me" },
];

// ---- covers -----------------------------------------------------------------

export const COVER_PALETTES = [
  { id: "emerald", label: "Emerald", a: "#24795a", b: "#0b2e22" },
  { id: "sage", label: "Sage", a: "#8fae8c", b: "#3d5a40" },
  { id: "wine", label: "Wine", a: "#8a2a40", b: "#3a0e19" },
  { id: "rose", label: "Rose", a: "#d58f98", b: "#94505c" },
  { id: "plum", label: "Plum", a: "#6a3470", b: "#2a0f2c" },
  { id: "midnight", label: "Midnight", a: "#2c3f6e", b: "#0d1530" },
  { id: "sky", label: "Sky", a: "#5a91b0", b: "#1d3c52" },
  { id: "gold", label: "Gold", a: "#cfa557", b: "#6e4f1c" },
  { id: "rust", label: "Rust", a: "#bf5d34", b: "#5a2410" },
  { id: "ink", label: "Ink", a: "#463d39", b: "#141010" },
];

export const COVER_PATTERNS = [
  { id: "plain", label: "Plain", css: "" },
  {
    id: "satin", label: "Satin",
    css: "linear-gradient(115deg, transparent 18%, rgba(255,255,255,0.20) 32%, transparent 46%, rgba(255,255,255,0.10) 62%, transparent 76%)",
  },
  { id: "stripes", label: "Pinstripe", css: "repeating-linear-gradient(90deg, rgba(255,255,255,0.09) 0 2px, transparent 2px 9px)" },
  { id: "dots", label: "Polka", css: "radial-gradient(rgba(255,255,255,0.22) 1.6px, transparent 1.8px) 0 0 / 10px 10px" },
  { id: "waves", label: "Waves", css: "repeating-radial-gradient(circle at 0 100%, transparent 0 7px, rgba(255,255,255,0.10) 7px 9px)" },
  { id: "frame", label: "Framed", css: "" },
];
