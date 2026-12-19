import { useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { LeagueIconButton } from "../../components/LeagueIconButton";
import { PokemonDotSprite } from "../../components/PokemonDotSprite";
import type { LeagueMarkId } from "../../lib/pogo/leagueMark";
import { loadGblMatches, type GblLeague, type GblMatch, type GblMon } from "./gblApi";
import { gblSpriteOptions } from "./gblSprite";

const LEAGUES: { id: GblLeague; label: string }[] = [
  { id: "little", label: "リトルカップ" },
  { id: "great", label: "スーパーリーグ" },
  { id: "ultra", label: "ハイパーリーグ" },
  { id: "master", label: "マスターリーグ" },
];

function playerFromHash() {
  const path = window.location.hash.replace(/^#/, "").split("?")[0].replace(/\/+$/, "");
  const prefix = "/research/gbl";
  if (path === prefix || path === "") return null;
  if (!path.startsWith(`${prefix}/`)) return null;
  try {
    return decodeURIComponent(path.slice(prefix.length + 1));
  } catch {
    return null;
  }
}

export function GblPage() {
  const [player, setPlayer] = useState<string | null>(() => playerFromHash());
  const [matches, setMatches] = useState<GblMatch[] | null>(null);
  const [error, setError] = useState("");
  const [league, setLeague] = useState<GblLeague>("great");

  useEffect(() => {
    const sync = () => setPlayer(playerFromHash());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError("");
    loadGblMatches()
      .then((rows) => {
        if (!cancelled) setMatches(rows);
      })
      .catch(() => {
        if (!cancelled) setError("対戦記録を読み込めませんでした。");
      });
    return () => {
      cancelled = true;
    };
  }, [player]);

  const players = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of matches ?? []) counts.set(row.player, (counts.get(row.player) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0], "ja"));
  }, [matches]);

  const rows = useMemo(() => {
    const at = (row: GblMatch) => row.playedAt || row.recordedAt;
    return (matches ?? [])
      .filter((row) => row.player === player && row.league === league)
      .sort((a, b) => (at(a) < at(b) ? 1 : -1));
  }, [league, matches, player]);

  return (
    <div className="page-iv gbl-page">
      <div className="page-heading">
        {player ? (
          <a className="btn btn-secondary btn-back" href="#/research/gbl">
            <ArrowLeft size={16} />
            プレイヤー
          </a>
        ) : (
          <a className="btn btn-secondary btn-back" href="#/">
            <ArrowLeft size={16} />
            ホーム
          </a>
        )}
        <div>
          <h1>{player ?? "GBLパーティ振り返り"}</h1>
          <p className="page-lead">
            {player ? "リーグを選ぶと、その対戦記録が出ます。" : "記録のあるプレイヤーを選びます。"}
          </p>
        </div>
      </div>

      {error ? (
        <section className="panel">
          <p className="page-lead">{error}</p>
        </section>
      ) : null}

      {!matches && !error ? (
        <section className="panel" aria-busy="true">
          <p className="page-lead">対戦記録を読み込み中です。</p>
        </section>
      ) : null}

      {matches && !player ? (
        <div className="gbl-players" role="list">
          {players.length === 0 ? <p className="note">まだ対戦記録がありません。</p> : null}
          {players.map(([name, count]) => (
            <a key={name} className="gbl-player" role="listitem" href={`#/research/gbl/${encodeURIComponent(name)}`}>
              <span>{name}</span>
              <span className="gbl-player-count num">{count}</span>
            </a>
          ))}
        </div>
      ) : null}

      {matches && player ? (
        <>
          <div className="choice-row league-row" role="group" aria-label="リーグ">
            {LEAGUES.map((item) => (
              <LeagueIconButton
                key={item.id}
                id={item.id as LeagueMarkId}
                label={item.label}
                pressed={league === item.id}
                onClick={() => setLeague(item.id)}
              />
            ))}
          </div>
          {rows.length === 0 ? <p className="note">このリーグの記録はまだありません。</p> : null}
          <div className="gbl-log" role="list">
            {rows.map((row) => (
              <MatchRow key={row.id} row={row} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

function MatchRow({ row }: { row: GblMatch }) {
  const when = matchWhen(row.playedAt || row.recordedAt);
  const won = row.result === "win";
  const names = (mons: GblMon[]) => mons.map((mon) => mon.name).join("、");
  const label = [
    won ? "勝ち" : "負け",
    `自分 ${names(row.self)}`,
    `相手 ${names(row.opponent)}`,
    when ? `${when.date} ${when.time}` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <article className="gbl-row" role="listitem" aria-label={label}>
      <div className="gbl-line">
        <span className={won ? "gbl-result is-win" : "gbl-result is-loss"}>{won ? "WIN" : "LOSE"}</span>
        <Party mons={row.self} />
        <span className="gbl-vs">VS</span>
        <Party mons={row.opponent} />
      </div>
      {when ? (
        <time className="gbl-when" dateTime={row.playedAt || row.recordedAt}>
          <span className="gbl-when-date">{when.date}</span>
          <span className="gbl-when-time num">{when.time}</span>
        </time>
      ) : null}
    </article>
  );
}

function Party({ mons }: { mons: GblMon[] }) {
  return (
    <div className="gbl-party">
      {mons.map((mon, index) => {
        const sprite = gblSpriteOptions(mon);
        return (
          <PokemonDotSprite
            key={`${mon.id}-${mon.name}-${index}`}
            pokemonId={mon.id}
            form={sprite.form}
            exact={sprite.exact}
            spriteSuffix={sprite.spriteSuffix}
            alt=""
            size={34}
          />
        );
      })}
    </div>
  );
}

function matchWhen(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const zone = "Asia/Tokyo";
  const day = new Intl.DateTimeFormat("ja-JP", { timeZone: zone, month: "numeric", day: "numeric" }).format(date);
  const time = new Intl.DateTimeFormat("ja-JP", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
  return { date: day, time };
}
