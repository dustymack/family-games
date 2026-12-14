# Family Game Night

A small website for our family's board and card games:

- **What to play**: tap who's playing and it ranks the games everyone rates highly (and flags ones someone dislikes).
- **Rate games**: each person picks their name and puts every game in a tier: S, A, B, C, D, F, or ? for "haven't played".
- **All games**: the catalogue with players, time, age, type and tags.
- **Add a game**: anyone can add a new game from the site.

Ratings and added games are saved in a Google Sheet through a small Google Apps Script (`apps-script/Code.gs`).
The site itself is plain HTML/JS served by GitHub Pages; no build step.

## Adding games

- **Quick:** use the *Add a game* tab on the site. It goes into the sheet's `Games` tab.
- **Permanent:** add a line to the list in `scripts/build_games.py`, run `python3 scripts/build_games.py`, and commit `data/games.json`.
  Or just send Claude a photo of the new games.

Each line is `name|players|minutes|age|genre|tags|photo|notes`. Keep a game's name stable once people have rated it,
because its id (made from the name) is what links ratings to the game.

## Connecting the Google Sheet (one time)

1. Open the ratings sheet, then **Extensions → Apps Script**.
2. Delete what's in `Code.gs`, paste in `apps-script/Code.gs` from this repo, and click **Save**.
3. **Deploy → New deployment**, gear icon → **Web app**. Execute as: **Me**. Who has access: **Anyone**. Click **Deploy** and allow access.
4. Copy the **Web app URL** (ends in `/exec`) into `config.js` as `API_URL`.

If you change `Code.gs` later, use **Deploy → Manage deployments → Edit → New version** so the URL stays the same.

## Pictures

`images/<game-id>.jpg` is box cover art where a matching edition was found online (sources in `scripts/cover_sources.txt`); the rest are cropped from our own shelf photos (crop boxes in `scripts/photo_crops.txt`).
To use a nicer picture for a game, drop a new `images/<game-id>.jpg` in, or add an `"image": "https://..."` field to that game.
