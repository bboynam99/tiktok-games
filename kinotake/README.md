# きのこ・たけのこ大合戦

[デモを遊ぶ](https://spicysoft.github.io/tiktok-games/kinotake/)　|　[設計と参考実装の比較](docs/design.md)　|　[検証結果](docs/verification.md)

「きのこ」「たけのこ」の一言で、自分の軍に1人ずつ援軍を送る縦型の配信ゲーム。兵士は自動的に進み、敵兵と本陣にきのこ・たけのこを投げる。配信者は前線、両軍の兵力、残りHP、個人ランキングを見ながら実況できる。

## 参加と勝利条件

| コメント | 出撃 |
| --- | --- |
| `きのこ` | 左から赤いきのこ軍が1人 |
| `たけのこ` | 右から緑のたけのこ軍が1人 |

- 先頭・末尾の空白を除去し、全角・半角、ひらがな・カタカナを正規化して完全一致で判定する。「 ﾀｹﾉｺ 」は有効。「きのこ派」「きのこ！」や両方を含む文は無効。
- 最初に受け付けた陣営にその試合中は固定。同じ人が同じキーワードを1秒以上空けて送ると再び1人出撃する。別陣営のコメントは無視する。
- 開始時の守備兵は各40人。所有者がいないため個人成績には含まれない。初期配置を除く配信モードの増援は有効な実コメントだけ。
- 相手本陣のHPをゼロにすればその時点で勝利。180秒で未決着なら各軍の残HPを最大HPで割った割合で比較し、同率なら引き分け。結果を5秒間表示し、次のラウンドで所属と成績をリセットする。結果表示中は受付を休止し、未出撃分は持ち越さない。
- ランキングと各軍MVPは **撃破数 → 本陣に与えた実ダメージ → 出撃数** の順で比較する。すべて同じ場合は先に出撃した人を優先する。結果の「貢献」は「撃破数 × 10 ＋ 本陣ダメージ ＋ 出撃数」の参考値。
- 出撃・撃破の名前表示は混雑時に一部を省略する。長い名前は短く表示する。プロフィール画像を読み込めない場合も名前と成績を表示する。

## デモで試す

[公開デモ](https://spicysoft.github.io/tiktok-games/kinotake/)では接続不要で仮想視聴者が自動参加する。赤・緑をタップすると、それぞれ別のテスト参加者「あなた」として増援を送れる。右上で効果音を切り替えたり、一時停止・再開したりできる。

左上の **DEMO ▼** でラウンドリセットと負荷テストが選べる。100・500・1,000体のボタンは左右同数の兵を配置し、倒れた分を補充して総数を維持する。テスト中は本陣HPを回復し、仮想参加者の追加を止める。上部に合計兵力とFPSを表示する。「通常の試合に戻る」で解除できる。

## ローカル起動

Node.js 22.12以上の22系とnpmを使用。リポジトリ直下で次を実行する。

```sh
cd kinotake
npm ci
npm run dev
```

表示されたURLでデモを確認できる。通常は [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。配信時は開発サーバーを停止し、同じディレクトリで次を実行する。

```sh
npm run build
npm run preview -- --port 4173 --strictPort
```

ターミナルを開いたまま、[ローカルデモ](http://127.0.0.1:4173/)か[配信モード](http://127.0.0.1:4173/?mode=live)を使う。GitHub Pages はデモ用。配信モードは配信PC内のHTTPページで使う想定で、専用クラウドサーバー、DB、ゲーム用の会員登録は不要。

## TikTok LIVE への接続

この構成は外部ツールからコメントを受け取ってゲーム画面を配信する方式。TikTok公式のLIVE Interactive Gamesへの登録・審査は別の手続きで、本作には含まれない。ゲームを起動してもTikTok配信は開始されない。

1. **同じ配信PC** に [TikFinity Desktop](https://tikfinity.zerody.one/) を準備し、アプリの初期設定を済ませる。[Event API](https://tikfinity.zerody.one/tiktok/dapi) の既定接続先は `ws://localhost:21213/`。配信中もアプリを起動しておく。
2. 上記のローカルサーバーを起動する。配信ソフトには **`http://127.0.0.1:4173/?mode=live`** を設定する。左上に「WS 接続済」が出たらゲームとTikFinityの間が接続された状態。TikTok LIVEのルーム接続は必ずTikFinity側で確認する。
3. **TikTok LIVE Studio** では縦型のシーンに[リンクソース](https://tikfinity.zerody.one/tiktok/obsoverlays)を追加し、上記URLを貼る。幅1080・高さ1920に合わせる。ローカルURLを取り込めない環境では、ブラウザで配信用URLを開いてウィンドウキャプチャし、ゲームの外側を切り取る。
4. **OBS Studio** では縦型のシーンに[ブラウザソース](https://obsproject.com/kb/browser-source)を追加する。「ローカルファイル」をオフにし、上記URL、幅1080、高さ1920を指定する。ソースを再読み込みすると試合がリセットされる。試合を継続する場合はシーン切替時の再読み込み・非表示時のシャットダウンをオフにする。
5. プレビューで参加案内、前線、両軍の本陣が見えるか確認する。配信モードはコメント案内を上に移し、右と下に余白を設ける。TikTokのUIは端末によって変わるため、視聴端末でも位置を確認する。効果音は初期オフ。OBSではソースの「対話」から右上のスピーカーを押せる。
6. **実配信時の確認** は配信者が予定の配信を開始してから行う。TikFinityで対象ルームに接続し、先にアプリ側のコメント到着を確認する。2人から別々に「きのこ」「たけのこ」を送ってもらい、左右の出撃・名前・ランキングを照合する。同じ人の1秒後の増援、反対陣営の無効化、次の試合での再選択も確認する。ゲームは視聴者名と、取得可能なら上位のプロフィール画像を表示するため、参加者にも案内する。

## 設定・実装

[設定ファイル](src/config.ts)を変更したらビルドし直して再読み込みする。現在のテーマは [src/art/theme.ts](src/art/theme.ts)。両軍の帽子・投擲物、色、参加キーワードをここで変更できる。

| 設定 | 初期値と役割 |
| --- | --- |
| `stream.endpoint`、`avatars` | ローカルWebSocket、上位者のプロフィール画像表示。画像はTikTok系CDNのHTTPSに限定。無効にする場合は `false` |
| `cooldownMs`、`roundMs`、`resultMs` | 同じIDの受付間隔 1,000ms、試合 180,000ms、結果 5,000ms |
| `queueLimit`、`batch`、`historyLimit` | 待機2,048件、1フレーム最大48人出撃、直近32,768件のイベントIDを重複排除 |
| `rules.initial`、`baseHP` | 各軍40人、左・右ともに900HP |
| `hp`、`damage`、`speed`、`range`、`interval` | HP28、攻撃4、速度49、射程94、間隔1.05秒。速度・射程・間隔には両軍共通のランダムな個体差がある |
| `capacity`、`missiles`、`effects` | 兵士1,000人、投擲物1,200個、演出200件を上限に再利用。兵士上限に達すると空き待ち。待機列が満杯の場合は新規入力を破棄 |

IDは `userId` または入れ子のユーザーID、`secUid`、`uniqueId` の優先順で選ぶ。表示名だけのイベントは無視する。イベントIDがない場合もユーザー単位の受付間隔は適用する。コメントや成績は外部DBに保存しない。再接続やラウンドをまたぐ再送対策として、重複排除用のイベントIDだけは件数上限を設けて引き継ぐ。

配信入力は [src/sources.ts](src/sources.ts)、参加と集計は [src/live/participants.ts](src/live/participants.ts)、ラウンドとデモは [src/live/](src/live/)、戦闘は [src/battle.ts](src/battle.ts)、画面は [src/art/](src/art/) に分離した。詳細は[設計メモ](docs/design.md)を参照。

## テストと公開

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
npm run test:load
npm run test:soak
```

- Chrome が既にあるPCでは、PowerShell で `$env:BROWSER_CHANNEL='chrome'` を設定すると Chromium の追加インストールを省略できる。
- `test:browser` は実時間で試合終了・再戦まで進め、模擬WebSocketを使って配信モードを検証する。`test:load` はブラウザ上で3段階の負荷を測る。スクリーンショットと測定JSONはGit管理外の `.qa/` に出力する。
- `test:soak` はデモに追加で毎秒10件を投入し、描画を除いた2時間分を加速実行する。時間は環境変数 `HOURS` で変更できる。
- 検証済みのブランチを `main` に統合すると、[既存の GitHub Actions](../.github/workflows/deploy-pages.yml) がテスト・ビルド後に `dist/` の内容を `/tiktok-games/kinotake/` へ配信する。

## 利用したOSS

- [open-block-war](https://github.com/KeJunMao/open-block-war/tree/73f7e5f4f0d35045a61e7f25dbee2830f3ca9f69) のコメント型と参加・陣営判定の一部を翻案。[MITライセンス全文](public/open-block-war.LICENSE.txt)を同梱。
- Dela Gothic One、M PLUS Rounded 1c、Lilita One を Fontsource から同梱。SIL Open Font License 1.1。[配布物のライセンス](https://spicysoft.github.io/tiktok-games/kinotake/licenses.txt)。
- 開発・検証は TypeScript、Playwright（Apache-2.0）、Vite、tsx、ws（MIT）。本体は Canvas 2D と Web Audio で描画・発音する。

## トラブルシューティング

| 症状 | 確認すること |
| --- | --- |
| DEMO と表示される | 配信ソースのURLに `?mode=live` を付ける |
| WS 再接続のまま | 同じPCのTikFinityとポート番号を確認する。1秒から最大10秒間隔で自動再接続する |
| WS 接続済でも兵士が出ない | 配信ルーム、TikFinityの受信、視聴者ID、同陣営、受付間隔、キーワードの完全一致、一時停止と結果画面を確認する |
| アイコンがない | 画像なし、許可対象外のドメイン、期限切れ、CORS制限では名前だけ表示する |
| ポートが使用中 | `--port 4174` などに変更し、ソースのURLも同じ番号にする |
| 配信ソフトで重い | 配信PCで負荷テストを行う。ブラウザソースのFPSと同時兵士数・演出上限を調整し、同じソースの重複起動を避ける |
