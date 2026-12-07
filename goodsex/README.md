# goodsex

A private, two-person Goodreads parody for logging, rating and reviewing your sex life.
React (Create React App) + Firebase Auth + Firestore + Firebase Hosting, same stack as the game hub.

## What's in it

- **Home**: yearly challenge with pace, sessions awaiting your review, an updates feed, Want to Try preview, "on this day". Every fresh sign-in or page load lands here.
- **My Sessions**: Goodreads-style table with shelves (Do Again, Favorites, Firsts, Quickies, Never Again, plus your own), tag filters, sortable columns, search.
- **Session page**: generated cover, details, tags, shelves, **blind dual reviews** (a ★ sex rating with chemistry / foreplay / main event breakdown, a ♥ cuddles rating, did-you-finish, review, "more of / less of"), side-by-side comparison, and a discussion thread.
- **New log**: details, tags (a short default set per category, "+ more" for the rest), shelves, and your review in the same form.
- **Want to Try**: two tabs. *Things to try* is the shared bucket list: each of you marks Yes / Maybe / Not for me, mutual yeses float up, "We tried it" turns it into a logged session. *Wishlist* is things you'd like to buy (toys, lingerie…) with link, price and a "Got it" button.
- **Year in Review**: Spotify Wrapped-style. The current year stays sealed until **Dec 1**, then gets a highlighted nav button and home banner through **Jan 31**. Past years are always available from the footer. Change the date in `src/yir.js`.
- **Profiles**: click anyone's name to see every review of theirs you're allowed to see, plus their comments.
- **Updates feed**: new logs, reviews, comments, and deleted logs. The "Synced" chip in the header shows when data last arrived; clicking it refreshes everything without reloading (so no PIN prompt).
- **Covers**: pick a color and pattern for any log (Change cover on the log page, or when logging).
- **Ratings**: ★ sex and ♥ cuddles, both in half steps.
- **Partner**: Settings → Your partner picks who counts as your partner, and removes old duplicate accounts.
- **Requests**: either of you can request features for the site, +1 the other's, and track status (open, in progress, done, won't do).
- **Settings**: names, yearly goal, PIN, auto-lock, **self-destruct**.

## Privacy & safety model

| Layer | What it does |
|---|---|
| Firebase Auth | Email/password sign-in. No sign-up screen; you create both accounts by hand. |
| `firestore.rules` | **The real lock.** Only your two UIDs can read or write anything. |
| Blind reviews | Enforced in the rules, not just the UI: you can't fetch your partner's review for a session until yours exists. |
| Recovery | "Forgot password?" on sign-in emails a reset link. "Forgot PIN?" on the lock screen asks for your account password, then lets you pick a new PIN. Both can also be changed in Settings. |
| PIN | A screen guard on top of login. Asked on every load, after idle, on tab switch, or **Esc twice**. 5 wrong tries signs you out. Stored only as a salted hash that only you can read. |
| No local copy | Firestore uses a memory-only cache, so nothing is written to the browser's disk. |
| Not indexable | `noindex` meta tag + header, `robots.txt` disallows everything. |
| Self-destruct | Either of you, from Settings: type `delete everything` + your PIN. Deletes every session, review, comment, Want to Try and wishlist item, feature request, goal, name and both PINs. The other person isn't notified; it's just empty next time. Logins stay. |

## Setup (about 15 minutes)

1. **New Firebase project.** [console.firebase.google.com](https://console.firebase.google.com) → Add project. Skip Google Analytics.
2. **Web app.** Project settings → Your apps → Add web app (Hosting: yes). Copy the config values into a new `.env` file (copy `.env.example`). `.env` is gitignored, so keep it that way.
3. **Auth.** Build → Authentication → Get started → enable **Email/Password**.
   - Users tab → **Add user** twice: one for each of you.
   - Settings tab → User actions → **uncheck "Enable create (sign-up)"** so nobody else can make an account.
   - Copy both **User UIDs**.
4. **Rules.** Open `firestore.rules`, replace `REPLACE_WITH_ELENA_UID` and `REPLACE_WITH_GABO_UID` with those UIDs.
5. **Firestore.** Build → Firestore Database → Create database → **production mode**. Don't turn on backups or point-in-time recovery if you want self-destruct to be final.
6. **Project ID.** Put your project ID in `.firebaserc`.
7. **Run it.**
   ```bash
   npm install
   npm start            # http://localhost:3000
   ```
8. **Deploy.**
   ```bash
   npm i -g firebase-tools
   firebase login
   npm run deploy       # builds, then deploys hosting + rules
   ```
9. First sign-in on each account asks for a display name, then a PIN.
10. Optional: Authentication → Templates → Password reset. The reset email uses your project's public-facing name; set it to something discreet if you'd rather the subject line not say "goodsex".

Display names matter: tags like "oral on Elena" or "Gabo on top" are built from them.

## Two-minute rules check (after deploying)

Firestore → Rules → **Rules Playground**, Authenticated, using your UID:

- `get /entries/anything/reviews/<Gabo's UID>` with no review of yours at `/entries/anything/reviews/<your UID>` → **denied** ✅
- Same request with an unknown UID as the authenticated user → **denied** ✅
- `get /meta/space` with your UID → **allowed** ✅

Or just try it: have Gabo review a session first, then confirm you see "sealed" until you post yours.

## Structure

```
firestore.rules         security rules (allowlist + blind reviews)
src/firebase.js         init (memory-only Firestore cache)
src/data.js             live hooks + every write, incl. selfDestruct()
src/pin.js              salted SHA-256 PIN hash
src/constants.js        tags, shelves, rating labels
src/components/Gates.js login, name setup, PIN setup/lock, auto-lock
src/components/ui.js    stars, covers, avatars
src/yir.js              Year in Review reveal date + spotlight window
src/pages/*             Home, Sessions, Entry, LogForm, WantToTry, Wishlist, YearInReview, Requests, Settings
```

### Data model

```
meta/space                      { members: {uid: {name}}, goals: {"2026": 104} }
users/{uid}                     { pinHash, pinSalt, pinLength, lockMinutes, lockOnBlur }   (owner-only)
entries/{id}                    { title, date, timeOfDay, location, duration, initiatedBy,
                                  tags[], shelves[], notes, createdBy, createdAt,
                                  reviewedBy: {uid: timestamp} }
entries/{id}/reviews/{uid}      { stars (sex rating), cuddles, sub: {chemistry, foreplay, main},
                                  finished, body, moreOf, lessOf, uid, updatedAt }
entries/{id}/comments/{id}      { by, text, ts }
activity/{id}                   { kind: "deleted-log", title, by, ts }
wants/{id}                      { title, kind, notes, addedBy, createdAt, status, entryId,
                                  interest: {uid: "yes"|"maybe"|"no"} }
wishlist/{id}                   { title, kind, link, price, notes, addedBy, createdAt,
                                  status: "wanted"|"got", gotBy, gotAt }
requests/{id}                   { title, details, by, createdAt,
                                  status: "open"|"in-progress"|"done"|"wont", plusOnes: {uid: bool} }
```

## Notes

- Keep this repo **private**. It doesn't contain data, but there's no reason to advertise it.
- Self-destruct removes everything from your database. Google's own internal infrastructure backups are outside anyone's control, but nothing remains that you, Gabo or the app can get back.
- To change the tag vocabulary, edit `tagGroups()` in `src/constants.js`. Custom tags you add while logging are remembered automatically.

## Look & feel

Emerald satin (`src/components/Satin.js`), an ink wordmark that writes itself in, Cormorant Garamond headings, DM Sans text, Pinyon Script wordmark. Fonts are bundled with the app via `@fontsource` (no Google Fonts requests). Works on phones: the header collapses to a menu, tables become cards, and the PIN screen has a keypad.
