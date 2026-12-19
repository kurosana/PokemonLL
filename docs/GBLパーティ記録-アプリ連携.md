# GBLパーティ記録をサイトへ送る

専用アプリ（まずは iPhone。あとから Android でも同じ口を使う）が、ポケモンGOで終わった対戦を PokemonLL に渡すときの取り決めです。1件でも、複数件を1回にまとめてでも、同じURLへ送ります。

## 送る場所

```
POST https://pokemon-ll.tsutayuki.workers.dev/api/gbl-matches
Content-Type: application/json
```

開発中のサイトでもパスは同じです。`/api/gbl-matches`

複数件を1回で受ける処理は、この文書の変更が本番に入ってから動きます。それより前の本番は、同時に複数リクエストが届くと1件しか残しません。

ブラウザ以外からの送信なので、iOS の URLSession も Android の HTTP クライアントも、CORS は気にしなくて大丈夫です。ブラウザから試すとき用に、`OPTIONS` と `Access-Control-Allow-Origin: *` は返します。

認証ヘッダは今は要りません。誰でも1件追加できます。公開前に合言葉を足す場合は、そのときアプリとサイトを一緒に直します。

## 1件の中身

プレイヤー名、自分3体、相手3体、勝ち負け、リーグ、対戦した日時。この6つです。日時はアプリが取る値で、分までです。

```json
{
  "player": "dummy",
  "league": "great",
  "result": "win",
  "playedAt": "2026-11-22T10:10",
  "self": [
    { "id": 376, "name": "メタグロス" },
    { "id": 149, "name": "カイリュー" },
    { "id": 184, "name": "マリルリ" }
  ],
  "opponent": [
    { "id": 379, "name": "レジスチル" },
    { "id": 3, "name": "フシギバナ" },
    { "id": 445, "name": "ガブリアス" }
  ],
  "clientId": "任意の再送防止ID"
}
```

| フィールド | 内容 |
| --- | --- |
| `player` | 表示するプレイヤー名。前後の空白は捨てる。1〜24文字。改行は不可 |
| `league` | `little` リトル、`great` スーパー、`ultra` ハイパー、`master` マスター。日本語の `リトル` `スーパー` `ハイパー` `マスター` と、それぞれの「〜リーグ」も受け取れる |
| `result` | `win` または `loss`。`勝ち` `勝` `負け` `負` も受け取れる |
| `playedAt` | 対戦した日時。分まで。`2026-11-22T10:10` のように、年月日と時分を入れる。秒が付いていても受け取れる。末尾に `Z` や `+09:00` が無いときは日本時間として扱う。画面では日本時間の日付と時刻を出す |
| `self` | 自分のポケモン。必ず3体。画面ではこの順に、左の3枚の絵になる |
| `opponent` | 相手のポケモン。必ず3体。画面では VS の右の3枚の絵になる |
| `id` | 全国図鑑番号。1〜2000の整数。絵はこの番号で出す |
| `name` | ポケモン名。1〜24文字。画面の文字には出さない。`メガフシギバナ` はメガの絵、`サンドパン(アローラのすがた)` や `アローラサンドパン` はアローラの絵にする。ガラル、ヒスイ、パルデア、ばけたすがたも同じ |
| `form` | 図鑑で分かったポケモンは省略する。省略時は通常。名前にフォルムがあれば、その絵を出す。分からなかった枠だけ `{ "id": 201, "name": "アンノーン", "form": "Question_mark" }` を入れる。絵は `201-27` |
| `clientId` | その対戦に一度付けたUUID。再送でも同じ値。英数字と `_:.-` で80文字まで。同じプレイヤーの同じ値は1件のまま。中身が同じならそのまま、違えばその1件を最新にする。応答は `created: false`。プレイヤーか値が違えば別の記録 |

1件だけ送ったときの成功は `201` で、保存した1件が `match` に入って返ります。同じ `clientId` の再送は `200` で、既にある1件を返します。`created` が `false` です。

失敗は `400` で `{ "error": "理由" }` です。通信が途中で切れたときは、同じ `clientId` で送り直してください。

## 複数件は1回のPOSTの中で、1件ずつ保存する

アプリが送る本体は、1件のときも複数のときも、トップレベルの JSON 配列です。14件なら要素が14個あり、サーバはそれを14件の対戦に分けて保存します。1件にまとめたり、そのうちの1件だけを残したりはしません。`clientId` が違えば、同じ分・同じパーティでも別の記録です。同じプレイヤーの同じ `clientId` の再送は増やさず、`created: false` を返します。中身が変わっていれば、その1件の表示を最新に更新します。勝敗やポケモンを直したあとは、同じ `clientId` で送り直します。並びは古い対戦が先、新しい対戦が後です。1回の上限は100件です。

```json
[
  {
    "player": "dummy",
    "league": "great",
    "result": "win",
    "playedAt": "2026-11-22T10:10",
    "self": [
      { "id": 376, "name": "メタグロス" },
      { "id": 149, "name": "カイリュー" },
      { "id": 184, "name": "マリルリ" }
    ],
    "opponent": [
      { "id": 379, "name": "レジスチル" },
      { "id": 3, "name": "フシギバナ" },
      { "id": 445, "name": "ガブリアス" }
    ],
    "clientId": "match-1"
  },
  {
    "player": "dummy",
    "league": "great",
    "result": "loss",
    "playedAt": "2026-11-22T10:20",
    "self": [
      { "id": 208, "name": "ハガネール" },
      { "id": 245, "name": "スイクン" },
      { "id": 227, "name": "エアームド" }
    ],
    "opponent": [
      { "id": 260, "name": "ラグラージ" },
      { "id": 468, "name": "トゲキッス" },
      { "id": 36, "name": "ピクシー" }
    ],
    "clientId": "match-2"
  }
]
```

新しく保存した件があると `201`、全部が既にある再送だと `200` です。

```json
{
  "created": 2,
  "results": [
    { "index": 0, "created": true, "match": { "clientId": "match-1" } },
    { "index": 1, "created": false, "match": { "clientId": "match-2" } }
  ]
}
```

`results` は送った配列と同じ順で、件数も同じです。`index` は 0 始まりで、配列の位置と一致します。`error` が無く `created` が `true` の件は今回保存しました。`error` が無く `created` が `false` の件は、同じ `clientId` が既にあった再送です。どちらも送信済みにして構いません。`error` がある件だけ未送信のままにし、次回同じ `clientId` で送り直します。配列として処理できた応答には、失敗した件が混ざっていても `results` を付けます。通信ごと失敗したときだけ、同じ配列をそのまま送り直してください。

## 保存のされ方

サイトは受け取った対戦を、新しいものが先になるように溜めます。1回の配列は古いものから順に足すので、配列の最後が一番上になります。上限は2000件で、古いものから落ちます。

本番の対戦は、Worker `pokemon-ll` の変数 `GBL_MATCHES` に残します。名前空間の名前は `matches`、ID は `e56f508d1fa14b8087011fb329215726`、中のキーは `matches` です。この結びは `wrangler.jsonc` の `kv_namespaces` に書いてあるので、デプロイしても外れません。キーが空のとき、画面には確認用の5件を出しますが、その読み取りでは保存しません。アプリから1件でも届いたときだけ、確認用と一緒に書き込みます。ローカルの開発サーバは `work/gbl-matches.json` に書きます。

## iPhone（URLSession）

`self` は Swift の予約語なので、プロパティ名は別にします。

```swift
struct GblMon: Codable {
    let id: Int
    let name: String
    var form: String? = nil
}

struct GblMatchBody: Codable {
    let player: String
    let league: String
    let result: String
    /// "2026-11-22T10:10"。オフセット無しは日本時間。分まで。
    let playedAt: String
    let selfTeam: [GblMon]
    let opponent: [GblMon]
    let clientId: String

    enum CodingKeys: String, CodingKey {
        case player, league, result, playedAt, opponent, clientId
        case selfTeam = "self"
    }
}

func sendMatches(_ bodies: [GblMatchBody]) async throws {
    var request = URLRequest(url: URL(string: "https://pokemon-ll.tsutayuki.workers.dev/api/gbl-matches")!)
    request.httpMethod = "POST"
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.httpBody = try JSONEncoder().encode(bodies)
    let (data, response) = try await URLSession.shared.data(for: request)
    guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
        throw URLError(.badServerResponse)
    }
    // data の results を、送った配列と同じ index で見る。
    // error が無い件（created が false の再送も含む）だけ送信済みにする。
    _ = data
}
```

複数件は `[GblMatchBody]` をそのままエンコードして、1回の POST にします。サーバが配列の要素を1件ずつ保存します。1件のときも配列に入れて送って構いません。リーグはアプリ内では `little` / `great` / `ultra` / `master` に揃えて送ると、あとから読みやすいです。`playedAt` は対戦終了時にアプリが取る日時を、分までに切って入れます。オフセットを付けない場合は端末のタイムゾーンではなく日本時間にしてください。失敗したら同じ `clientId`（その対戦のUUID）を入れた配列でリトライします。

## Android（あとから）

同じJSONを、同じURLへ `POST` します。複数件は JSON の配列1つで、サーバが要素の数だけ保存します。`playedAt` も同じ文字列です。Kotlin では `self` が予約語ではないので、そのままフィールド名にできます。OkHttp でも `HttpURLConnection` でも構いません。`Content-Type: application/json`、成功は 200 か 201、再送は同じ `clientId` です。

## 1件を消すとき

アプリの詳細画面で記録を消したとき、または勝敗を不明にして送れなくなったときは、パスワード無しでその1件だけ消します。

```
DELETE /api/gbl-matches
Content-Type: application/json

{ "player": "kurosana309637", "clientId": "その対戦のUUID" }
```

消えたときは `200` で `{ "removed": 1 }` です。最初から無いときは `200` で `{ "removed": 0 }` です。同じプレイヤーの、その `clientId` の1件だけが対象です。

## プレイヤーごと消すとき

プレイヤー名の全消しは管理者画面だけが使います。`clientId` は付けません。

```
DELETE /api/gbl-matches
Content-Type: application/json

{ "player": "dummy", "password": "管理者の合言葉" }
```

そのプレイヤーの記録が全部消えます。パスワードが違うと `401`、名前が無いと `404` です。
