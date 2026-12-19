/** アプリが名前の括弧や先頭に載せるフォルム。サイトのフォルム名へ寄せる。 */
const FORM_BY_MARK = {
  アローラのすがた: "Alola",
  アローラ: "Alola",
  ガラルのすがた: "Galarian",
  ガラル: "Galarian",
  ヒスイのすがた: "Hisuian",
  ヒスイ: "Hisuian",
  パルデアのすがた: "Paldea",
  パルデア: "Paldea",
  ばけたすがた: "Disguised",
  ばれたすがた: "Busted",
  けしんフォルム: "Incarnate",
  れいじゅうフォルム: "Therian",
  オリジンフォルム: "Origin",
  アナザーフォルム: "Altered",
  シールドフォルム: "Shield",
  ブレードフォルム: "Blade",
  たてのおう: "Crowned_shield",
  けんのおう: "Crowned_sword",
  つるぎのおう: "Crowned_sword",
  はらぺこもよう: "Full_belly",
  はんぐりーもよう: "Hangry",
  まひるのすがた: "Midday",
  まよなかのすがた: "Midnight",
  たそがれのすがた: "Dusk",
  たそがれのたてがみ: "Dusk_mane",
  あかつきのつばさ: "Dawn_wings",
  いちげきのかた: "Single_strike",
  れんげきのかた: "Rapid_strike",
  はくばじょうのすがた: "White",
  こくばじょうのすがた: "Black",
  "10%フォルム": "Ten_percent",
  "50%フォルム": "Fifty_percent",
  パーフェクトフォルム: "Complete",
  アタックフォルム: "Attack",
  ディフェンスフォルム: "Defense",
  スピードフォルム: "Speed",
  ハイフォルム: "Amped",
  ローフォルム: "Low_key",
  アイスフェイス: "Ice",
  ナイスフェイス: "Noice",
  たんどくのすがた: "Solo",
  むれたすがた: "School",
  オスのすがた: "Male",
  メスのすがた: "Female",
  にしのうみ: "West_sea",
  ひがしのうみ: "East_sea",
};

const PREFIXES = [
  ["アローラ", "Alola"],
  ["ガラル", "Galarian"],
  ["ヒスイ", "Hisuian"],
  ["パルデア", "Paldea"],
];

export function formFromAppName(name, baseName = "") {
  const text = String(name ?? "")
    .trim()
    .replaceAll("（", "(")
    .replaceAll("）", ")");
  const paren = text.match(/\(([^)]+)\)$/);
  if (paren) {
    const form = FORM_BY_MARK[paren[1].trim()];
    if (form) return form;
  }
  const base = String(baseName ?? "").trim();
  if (!base || text === base) return "";
  for (const [prefix, form] of PREFIXES) {
    if (text === `${prefix}${base}` || text === `${base}(${prefix})` || text === `${base}(${prefix}のすがた)`) return form;
  }
  return "";
}
