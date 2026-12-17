# きのこ・たけのこ大合戦

[デモで遊ぶ](https://spicysoft.github.io/tiktok-games/kinotake/) ｜ [TikFinity Event API](https://tikfinity.zerody.one/tiktok/dapi)

縦型 9:16 の視聴者参加型自転車バトルです。デモでは仮想視聴者が自動で出撃します。画面下の赤・緑のボタンを押すと「あなた」の名前で参戦できます。右上のスピーカーで効果音を切り替え、隣のボタンで試合を一時停止できます。

## 遊び方

- **きのこ** とコメントすると左の赤チームから、**たけのこ** とコメントすると右の緑チームから1人出撃します。同じ人も繰り返し参加でき、毎回チームを選べます。
- 前後2列の同じコースを走る敵同士が激突します。速度、運、直前の衝突、連続撃破数で押し勝つ側が決まります。撃破で1点、相手側の端の突破でさらに1点です。
- 60秒間の合計得点で勝敗を決め、同点なら引き分けです。結果を4.5秒間見せて次の試合が始まります。連投は陣営ごとに順番に出撃します。結果表示中のコメントや出撃待ちの分は次の試合に持ち越します。
- ひらがな、カタカナ、半角カナに対応します。前後の空白を取り除いた後、コマンドと完全一致するコメントが対象です。「きのこ派」「たけのこ！」などは対象外です。

## TikTok LIVE に接続する

ゲームと TikFinity Desktop を**同じ配信PC**で動かします。ゲームから TikTok へのログインや投稿は行いません。公開デモを開くだけでは WebSocket に接続しません。

1. [TikFinity](https://tikfinity.zerody.one/) のデスクトップアプリをインストールし、初期セットアップを完了します。配信する TikTok アカウントを設定し、TikTok LIVE の開始後に TikFinity を対象の LIVE に接続します。TikFinity 側に実際のコメントが届いていることを確認してください。
2. TikFinity の [Event API](https://tikfinity.zerody.one/tiktok/dapi) で接続先が `ws://localhost:21213/` であることを確認します。アプリは配信中も起動しておきます。
3. このプロジェクトを取得し、Node.js 22.12 以上の 22 系と npm を用意します。リポジトリ直下から次を実行します。

   ```sh
   cd kinotake
   npm ci
   npm run build
   npm run preview -- --port 4173 --strictPort
   ```

4. 配信ソフトのブラウザソースに [http://127.0.0.1:4173/?mode=live](http://127.0.0.1:4173/?mode=live) を設定します。サイズは幅 **1080**、高さ **1920** です。ブラウザソースを利用できない場合は同じURLをブラウザで開き、ゲーム部分をウィンドウキャプチャします。上記コマンドのターミナルは開いたままにします。
5. 左上の「LIVE」は TikFinity との WebSocket が開いた合図です。配信ルームへの接続状況は TikFinity 側で確認します。視聴者から「きのこ」「たけのこ」と1件ずつ送信してもらい、画面の左右から各ユーザー名で出撃することを確認します。名前は配信に映るので、参加者にも事前に案内してください。

配信用の `?mode=live` では仮想視聴者とタップ出撃が無効になります。配信本番はPC内で上記の HTTP ページを開く構成を推奨します。GitHub Pages の HTTPS ページからローカルの WebSocket への接続はブラウザの設定により制限される場合があります。

### うまくいかないとき

| 表示・症状 | 確認するところ |
| --- | --- |
| DEMO | URL 末尾に `?mode=live` が付いているか確認します。 |
| 接続中・再接続中 | 同じPCで TikFinity Desktop が起動し、Event API が動作しているか確認します。1秒から最大10秒の間隔で自動再接続します。 |
| LIVE でも出撃しない | TikFinity 側で対象ルームとコメントの受信を確認し、一時停止を解除して、キーワードだけを送ります。 |
| 4173 番ポートが使用中 | `--port 4174` などに変更し、ブラウザソースのURLも同じ番号に変えます。 |

## 開発とテスト

`kinotake` ディレクトリで `npm ci` を実行した後、次のコマンドを使います。

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | デモの開発サーバーを起動。表示されたURLに `?mode=live` を付けると配信モード |
| `npm test` | 衝突、得点、試合の遷移、受信データ、ローカルの模擬 WebSocket による再接続の検証 |
| `npm run build` | 型検査と静的ファイルの生成。出力は `dist/` |
| `npx playwright install chromium` | ブラウザ検証用 Chromium を初回に準備 |
| `npm run test:browser` | ビルド後に Playwright で実際に1試合を進行。スマホ表示、手動操作、模擬配信と次の試合を確認。画像は `.qa/` に保存 |

インストール済みの Chrome を使う場合、PowerShell で `$env:BROWSER_CHANNEL='chrome'` を設定すれば Chromium の追加インストールを省略できます。

### 構成とテーマ変更

- `src/sources.ts` はイベント受信層です。TikFinity の `{"event":"chat","data":{"comment":"きのこ","nickname":"山田"}}` を共通の `ViewerEvent` に変換します。名前は `nickname`、次に `uniqueId` を参照し、`data.user` 内の形式も処理します。YouTube Live は `ViewerSource` の実装を追加し、同じ形式を渡せます。
- `src/model.ts` の `toEntry` が参加コマンドを解釈します。ギフト対応時は `ViewerEvent` に別の種類を追加し、受信層とこの変換処理で出撃条件を決めます。現在はチャットだけを処理します。
- `src/battle.ts` は Matter.js による物理演算、得点、試合時間を扱います。配信サービスや描画処理に依存しません。
- `src/art/theme.ts` の `Theme` でタイトル、左右のコマンド、配色、頭部の描画関数を定義します。`src/main.ts` で使うテーマを変更すると、旗・スコア・キャラクター・参加ボタンと参加判定がまとめて変わります。背景は `src/art/landscape.ts`、表題などの表示は `src/art/hud.ts`、物理座標からの描画は `src/art/scene.ts` にあります。別タイトルとして配布する場合は `index.html` のページ名とアイコンも更新します。

### GitHub Pages

リポジトリ設定の **Pages → Build and deployment → Source** は **GitHub Actions** を使用します。`main` へ push すると [公開ワークフロー](../.github/workflows/deploy-pages.yml) がテストとビルドを行い、`dist/` の内容をサイトの `kinotake/` に配置します。配信コメントやアカウント設定は公開成果物に含みません。

キャラクター、風景、エフェクトは Canvas で描画し、音は Web Audio で生成します。Matter.js と同梱フォントのライセンスはビルド時に [licenses.txt](https://spicysoft.github.io/tiktok-games/kinotake/licenses.txt) に収録します。
