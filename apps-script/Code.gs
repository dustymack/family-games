/**
 * Family Game Night: ratings backend.
 * Paste this into the Google Sheet's Extensions > Apps Script editor, then
 * Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 *
 * Sheet tabs it uses (created automatically if missing):
 *   Ratings: Player | GameId | Tier | Updated     (one row per player+game; tier S A B C D F or ?)
 *   Games:   games added through the website's "Add a game" form
 */
const RATINGS = 'Ratings';
const GAMES = 'Games';
const GAME_COLS = ['id','name','minPlayers','maxPlayers','minTime','maxTime','minAge','genre','tags','notes','addedBy','added'];
const VALID_TIERS = ['S','A','B','C','D','F','?',''];

function sheet_(name, header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(header); sh.setFrozenRows(1); }
  return sh;
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function clean_(s, max) {
  const v = String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 100);
  return /^[=+\-@]/.test(v) ? "'" + v : v;   // stop text being read as a spreadsheet formula
}

function doGet(e) {
  const r = sheet_(RATINGS, ['Player','GameId','Tier','Updated']).getDataRange().getValues().slice(1);
  const g = sheet_(GAMES, GAME_COLS).getDataRange().getValues();
  const head = g.shift();
  return json_({
    ok: true,
    ratings: r.filter(x => x[0] && x[1]).map(x => ({player: x[0], gameId: x[1], tier: x[2]})),
    games: g.filter(x => x[0]).map(x => Object.fromEntries(head.map((h, i) => [h, x[i]])))
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.action === 'rate') return json_(rate_(body));
    if (body.action === 'addGame') return json_(addGame_(body.game || {}));
    return json_({ok: false, error: 'unknown action'});
  } catch (err) {
    return json_({ok: false, error: String(err)});
  } finally {
    lock.releaseLock();
  }
}

function rate_(b) {
  const player = clean_(b.player, 40), gameId = clean_(b.gameId, 80), tier = clean_(b.tier, 1).toUpperCase();
  if (!player || !gameId || VALID_TIERS.indexOf(tier) < 0) return {ok: false, error: 'bad rating'};
  const sh = sheet_(RATINGS, ['Player','GameId','Tier','Updated']);
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0]).toLowerCase() === player.toLowerCase() && vals[i][1] === gameId) {
      if (tier === '') sh.deleteRow(i + 1);
      else sh.getRange(i + 1, 3, 1, 2).setValues([[tier, new Date()]]);
      return {ok: true};
    }
  }
  if (tier !== '') sh.appendRow([player, gameId, tier, new Date()]);
  return {ok: true};
}

function addGame_(g) {
  const sh = sheet_(GAMES, GAME_COLS);
  const id = clean_(g.id, 80), name = clean_(g.name, 120);
  if (!id || !name) return {ok: false, error: 'name required'};
  const ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(x => x[0]);
  if (ids.indexOf(id) >= 0) return {ok: false, error: 'already added'};
  const row = GAME_COLS.map(c => c === 'added' ? new Date() : clean_(g[c], c === 'notes' ? 300 : 120));
  row[1] = name; row[0] = id;
  sh.appendRow(row);
  return {ok: true};
}
