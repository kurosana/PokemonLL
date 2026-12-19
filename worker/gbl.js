import { formFromAppName } from "../src/features/gbl/gblForm.js";

/** 管理者ログインと、記録削除APIが同じ合言葉を見る。 */
export const ADMIN_PASSWORD = "cham2riverE";

const LEAGUE_ALIAS = {
  little: "little",
  littile: "little",
  リトル: "little",
  リトルカップ: "little",
  great: "great",
  super: "great",
  スーパー: "great",
  スーパーリーグ: "great",
  ultra: "ultra",
  hyper: "ultra",
  ハイパー: "ultra",
  ハイパーリーグ: "ultra",
  master: "master",
  マスター: "master",
  マスターリーグ: "master",
};

const RESULT_ALIAS = {
  win: "win",
  w: "win",
  true: "win",
  勝: "win",
  勝ち: "win",
  loss: "loss",
  lose: "loss",
  l: "loss",
  false: "loss",
  負: "loss",
  負け: "loss",
};

function mon(id, name) {
  return { id, name, form: "Normal" };
}

/** 画面確認用。保存が空のときだけ返す。 */
export function seedMatches() {
  const at = (minute) => new Date(Date.UTC(2026, 10, 22, 1, minute, 0)).toISOString();
  const row = (id, league, result, self, opponent, minute) => ({
    id,
    clientId: id,
    player: "dummy",
    league,
    result,
    self,
    opponent,
    recordedAt: at(minute),
    playedAt: at(minute),
  });
  return [
    row(
      "seed-dummy-1",
      "great",
      "win",
      [mon(376, "メタグロス"), mon(149, "カイリュー"), mon(184, "マリルリ")],
      [mon(379, "レジスチル"), mon(3, "フシギバナ"), mon(445, "ガブリアス")],
      10,
    ),
    row(
      "seed-dummy-2",
      "great",
      "loss",
      [mon(208, "ハガネール"), mon(245, "スイクン"), mon(227, "エアームド")],
      [mon(260, "ラグラージ"), mon(468, "トゲキッス"), mon(36, "ピクシー")],
      20,
    ),
    row(
      "seed-dummy-3",
      "great",
      "win",
      [mon(809, "メルメタル"), mon(706, "ヌメルゴン"), mon(748, "ドヒドイデ")],
      [mon(68, "カイリキー"), mon(143, "カビゴン"), mon(233, "ポリゴン2")],
      30,
    ),
    row(
      "seed-dummy-4",
      "little",
      "loss",
      [mon(89, "ベトベトン"), mon(183, "マリル"), mon(313, "バルビート")],
      [mon(355, "ヨマワル"), mon(39, "プリン"), mon(74, "イシツブテ")],
      40,
    ),
    row(
      "seed-dummy-5",
      "ultra",
      "win",
      [mon(487, "ギラティナ"), mon(483, "ディアルガ"), mon(484, "パルキア")],
      [mon(644, "ゼクロム"), mon(643, "レシラム"), mon(150, "ミュウツー")],
      50,
    ),
  ];
}

export function cleanPlayerName(value) {
  const name = String(value ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!name || name.length > 24) return "";
  if (/[\u0000-\u001f]/.test(name)) return "";
  return name;
}

function parseMon(value) {
  if (!value || typeof value !== "object") return null;
  const id = Number(value.id);
  if (!Number.isInteger(id) || id < 1 || id > 2000) return null;
  const name = String(value.name ?? "").trim();
  if (!name || name.length > 24 || /[\u0000-\u001f]/.test(name)) return null;
  let form = String(value.form ?? "Normal").trim() || "Normal";
  if (form === "Normal") form = formFromAppName(name) || "Normal";
  if (form.length > 32 || /[\u0000-\u001f]/.test(form)) return null;
  return { id, name, form };
}

function parseParty(value) {
  if (!Array.isArray(value) || value.length !== 3) return null;
  const party = value.map(parseMon);
  if (party.some((item) => !item)) return null;
  return party;
}

/** アプリが取った対戦日時。オフセットが無いときは日本時間。分まで。 */
export function parsePlayedAt(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return { error: "対戦した日時がありません" };
  const matched = raw.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/,
  );
  if (!matched) return { error: "日時は年月日と、分までの時刻です" };
  const month = Number(matched[2]);
  const day = Number(matched[3]);
  const hour = Number(matched[4]);
  const minute = Number(matched[5]);
  const second = matched[6] ? Number(matched[6]) : 0;
  const zone = matched[7] ?? "";
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return { error: "日時は年月日と、分までの時刻です" };
  }
  const pad = (n) => String(n).padStart(2, "0");
  let iso = `${matched[1]}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:${pad(second)}`;
  if (!zone) iso += "+09:00";
  else if (zone === "Z") iso += "Z";
  else if (zone.includes(":")) iso += zone;
  else iso += `${zone.slice(0, 3)}:${zone.slice(3)}`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { error: "日時は年月日と、分までの時刻です" };
  return { playedAt: date.toISOString() };
}

function cleanClientId(value) {
  const id = String(value ?? "").trim();
  if (!id) return "";
  if (id.length > 80 || !/^[\w:.-]+$/.test(id)) return null;
  return id;
}

/** アプリからの1件を、保存できる形にする。失敗時は error。 */
export function parseMatch(body, now = new Date()) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "jsonが必要です" };
  const player = cleanPlayerName(body.player);
  if (!player) return { error: "プレイヤー名がありません" };
  const league = LEAGUE_ALIAS[String(body.league ?? "").trim()];
  if (!league) return { error: "リーグは little / great / ultra / master です" };
  const resultKey = String(body.result ?? "").trim();
  const result = RESULT_ALIAS[resultKey] || RESULT_ALIAS[resultKey.toLowerCase()];
  if (!result) return { error: "勝ち負けは win か loss です" };
  const self = parseParty(body.self);
  const opponent = parseParty(body.opponent);
  if (!self || !opponent) return { error: "自分と相手は、ポケモン3体ずつです" };
  const clientId = cleanClientId(body.clientId);
  if (clientId == null) return { error: "clientId の形が違います" };
  const played = parsePlayedAt(body.playedAt);
  if (played.error || !played.playedAt) return { error: played.error ?? "対戦した日時がありません" };
  return {
    match: {
      id: crypto.randomUUID(),
      clientId,
      player,
      league,
      result,
      self,
      opponent,
      playedAt: played.playedAt,
      recordedAt: now.toISOString(),
    },
  };
}

export function playersOf(matches) {
  const counts = new Map();
  for (const row of matches) counts.set(row.player, (counts.get(row.player) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], "ja"))
    .map(([name, count]) => ({ name, count }));
}

const BATCH_LIMIT = 100;
const LIST_KEYS = ["matches", "records", "battles", "items", "data", "list", "games", "logs"];

export function decodeGblBody(text) {
  const raw = String(text ?? "")
    .replace(/^\uFEFF/, "")
    .trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "string") {
      try {
        return JSON.parse(parsed);
      } catch {
        return parsed;
      }
    }
    return parsed;
  } catch {
    const lines = raw
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length < 2) return null;
    const items = [];
    for (const line of lines) {
      try {
        items.push(JSON.parse(line));
      } catch {
        return null;
      }
    }
    return items;
  }
}

function looksLikeMatch(item) {
  return Boolean(item && typeof item === "object" && !Array.isArray(item) && (item.self || item.opponent || item.result || item.playedAt));
}

function withParent(parent, item) {
  if (!parent || Array.isArray(parent) || !item || typeof item !== "object" || Array.isArray(item)) return item;
  const next = { ...item };
  for (const key of ["player", "league", "result", "playedAt"]) {
    if (next[key] == null || next[key] === "") next[key] = parent[key];
  }
  return next;
}

function listInside(body) {
  if (Array.isArray(body)) return body;
  if (!body || typeof body !== "object") return null;
  for (const key of LIST_KEYS) {
    if (!Array.isArray(body[key])) continue;
    return body[key].map((item) => withParent(body, item));
  }
  for (const value of Object.values(body)) {
    if (!Array.isArray(value) || value.length < 2) continue;
    if (value.some((item) => looksLikeMatch(item))) return value.map((item) => withParent(body, item));
  }
  return null;
}

function incomingItems(body) {
  const list = listInside(body);
  if (list) return { items: list };
  if (body && typeof body === "object" && !Array.isArray(body)) return { single: true, items: [body] };
  return { error: "jsonが必要です" };
}

function fingerprint(match) {
  const party = (mons) => (mons || []).map((mon) => `${mon.id}:${mon.form}:${mon.name}`).join(",");
  return [match.player, match.league, match.result, match.playedAt, party(match.self), party(match.opponent)].join("|");
}

/** 1件のオブジェクトも、対戦の配列も、同じ一覧へ足す。 */
export function ingestMatches(existing, body, now = new Date()) {
  const incoming = incomingItems(body);
  if (incoming.error) return { status: 400, body: { error: incoming.error }, matches: existing, wrote: false };
  if (!incoming.single && incoming.items.length === 0) {
    return { status: 400, body: { error: "対戦がありません" }, matches: existing, wrote: false };
  }
  if (incoming.items.length > BATCH_LIMIT) {
    return { status: 400, body: { error: `一度に送れるのは${BATCH_LIMIT}件までです` }, matches: existing, wrote: false };
  }

  let matches = existing;
  const results = [];
  let createdCount = 0;
  let changed = false;
  let singleMatch = null;
  for (let index = 0; index < incoming.items.length; index += 1) {
    const parsed = parseMatch(incoming.items[index], now);
    if (parsed.error || !parsed.match) {
      results.push({ index, error: parsed.error ?? "jsonが必要です" });
      continue;
    }
    const saved = withMatch(matches, parsed.match);
    matches = saved.matches;
    singleMatch = saved.match;
    if (saved.created) createdCount += 1;
    if (saved.changed) changed = true;
    results.push({ index, created: saved.created, match: { clientId: saved.match.clientId } });
  }

  if (incoming.single) {
    const only = results[0];
    if (only.error || !singleMatch) return { status: 400, body: { error: only.error }, matches: existing, wrote: false };
    return {
      status: only.created ? 201 : 200,
      body: { match: singleMatch, created: only.created },
      matches,
      wrote: changed,
    };
  }
  return {
    status: createdCount > 0 ? 201 : 200,
    body: { created: createdCount, results },
    matches,
    wrote: changed,
  };
}

/**
 * 同じプレイヤーの同じ clientId は1件。
 * 再送は増やさず、中身が違えばその1件を最新にする。
 * プレイヤーか clientId が違えば、中身が同じでも別の1件にする。
 */
export function withMatch(matches, match) {
  if (match.clientId) {
    const index = matches.findIndex((row) => row.player === match.player && row.clientId === match.clientId);
    if (index >= 0) {
      const current = matches[index];
      if (fingerprint(current) === fingerprint(match)) {
        return { matches, created: false, match: current, changed: false };
      }
      const next = {
        ...current,
        player: match.player,
        league: match.league,
        result: match.result,
        self: match.self,
        opponent: match.opponent,
        playedAt: match.playedAt,
        recordedAt: match.recordedAt,
      };
      const copy = matches.slice();
      copy[index] = next;
      return { matches: copy, created: false, match: next, changed: true };
    }
  } else {
    const finger = fingerprint(match);
    const existing = matches.find((row) => !row.clientId && fingerprint(row) === finger);
    if (existing) return { matches, created: false, match: existing, changed: false };
  }
  return { matches: [match, ...matches].slice(0, 2000), created: true, match, changed: true };
}

/** アプリからの1件削除。パスワードは見ない。無ければ消した件数は0。 */
export function withoutMatch(matches, player, clientId) {
  const name = cleanPlayerName(player);
  if (!name) return { error: "プレイヤー名がありません" };
  const id = cleanClientId(clientId);
  if (id == null) return { error: "clientId の形が違います" };
  if (!id) return { error: "clientId がありません" };
  const next = matches.filter((row) => !(row.player === name && row.clientId === id));
  return { matches: next, removed: matches.length - next.length, name, clientId: id };
}

export function withoutPlayer(matches, player) {
  const name = cleanPlayerName(player);
  if (!name) return { error: "プレイヤー名がありません" };
  const next = matches.filter((row) => row.player !== name);
  if (next.length === matches.length) return { error: "そのプレイヤーの記録はありません", status: 404 };
  return { matches: next, removed: matches.length - next.length, name };
}
