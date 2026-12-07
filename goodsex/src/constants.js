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
