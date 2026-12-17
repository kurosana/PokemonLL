import { getPokemonDisplayName } from "../../lib/pogo/pokemonNameMap";
import { formFromAppName } from "./gblForm.js";

/** 図鑑番号とメガの種類から、ドット絵の添字。メガX/Y だけ添字が分かれる。 */
const MEGA_SUFFIX: Record<string, number> = {
  "3:MEGA": 1,
  "6:MEGA_X": 1,
  "6:MEGA_Y": 2,
  "9:MEGA": 1,
  "15:MEGA": 1,
  "18:MEGA": 1,
  "26:MEGA_X": 2,
  "26:MEGA_Y": 3,
  "65:MEGA": 1,
  "71:MEGA": 1,
  "80:MEGA": 2,
  "94:MEGA": 1,
  "115:MEGA": 1,
  "121:MEGA": 1,
  "127:MEGA": 1,
  "130:MEGA": 1,
  "142:MEGA": 1,
  "149:MEGA": 1,
  "150:MEGA_X": 1,
  "150:MEGA_Y": 2,
  "181:MEGA": 1,
  "208:MEGA": 1,
  "212:MEGA": 1,
  "214:MEGA": 1,
  "227:MEGA": 1,
  "229:MEGA": 1,
  "248:MEGA": 1,
  "254:MEGA": 1,
  "257:MEGA": 1,
  "260:MEGA": 1,
  "282:MEGA": 1,
  "302:MEGA": 1,
  "303:MEGA": 1,
  "306:MEGA": 1,
  "308:MEGA": 1,
  "310:MEGA": 1,
  "319:MEGA": 1,
  "323:MEGA": 1,
  "334:MEGA": 1,
  "354:MEGA": 1,
  "359:MEGA": 1,
  "362:MEGA": 1,
  "373:MEGA": 1,
  "376:MEGA": 1,
  "380:MEGA": 1,
  "381:MEGA": 1,
  "384:MEGA": 1,
  "428:MEGA": 1,
  "445:MEGA": 1,
  "448:MEGA": 1,
  "460:MEGA": 1,
  "475:MEGA": 1,
  "531:MEGA": 1,
  "652:MEGA": 1,
  "655:MEGA": 1,
  "658:MEGA": 1,
  "687:MEGA": 1,
  "719:MEGA": 1,
  "870:MEGA": 1,
  "398:MEGA": 1,
  "609:MEGA": 1,
};

/** アプリはメガをフォルムではなく名前に載せる。分かったときだけメガの絵にする。 */
export function gblSpriteOptions(mon: { id: number; name: string; form?: string }) {
  if (mon.form && mon.form !== "Normal") return { form: mon.form };
  const base = getPokemonDisplayName(mon.id, "");
  const named = formFromAppName(mon.name, base);
  if (named) return { form: named };
  const name = mon.name.trim();
  if (!base || name === base) return { form: mon.form || "Normal" };
  const candidates: [string, string][] = [
    [`メガ${base}`, "MEGA"],
    [`${base}(メガ)`, "MEGA"],
    [`メガX${base}`, "MEGA_X"],
    [`メガ${base}X`, "MEGA_X"],
    [`${base}メガX`, "MEGA_X"],
    [`${base}(メガX)`, "MEGA_X"],
    [`メガY${base}`, "MEGA_Y"],
    [`メガ${base}Y`, "MEGA_Y"],
    [`${base}メガY`, "MEGA_Y"],
    [`${base}(メガY)`, "MEGA_Y"],
  ];
  for (const [alias, mega] of candidates) {
    if (name !== alias) continue;
    const suffix = MEGA_SUFFIX[`${mon.id}:${mega}`];
    if (suffix) return { exact: true as const, spriteSuffix: suffix };
  }
  return { form: mon.form || "Normal" };
}
