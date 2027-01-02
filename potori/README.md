# ぽとり

「Appleがこのアプリを作ったら」を考え方の面から突き詰めた、排便記録アプリの試作です。Apple社の製品ではありません。Expo SDK 58 / React Native。

## 決めたこと
- 見ることと記録することを、1つの舞台(`src/gl/Stage.tsx`)で行う。中央の立体が「いま見ている記録」。横になでれば過去へ、＋を押せば新しい立体がその場に生まれる。
- 記録するまで立体は浮いて待ち、記録すると「ぽとり」と落ちる。振動は着地の瞬間に合わせる。
- グラフは舞台の地図。なぞると舞台がその記録まで動き、記録すると点が1つ増える。
- ガラスは距離関数をレイマーチングで描く(`src/gl/shader.ts`)。屈折、厚みによる色、色のずれ、床に落ちる光を計算し、止まれば描画も止める。
- 空とガラスは、見ている記録の時刻の光になる(`src/light.ts`)。時間の傾向は24時間の文字盤で示す(`src/components/Dial24.tsx`)。
- 差し色は1色。必須の入力は形だけ。あとから取り消せる。

## 動かす
```
npm ci
npm test && npm run typecheck
npm run preview   # dist-preview/ をHTTPで開く
npx expo start
```
`src/gl/thumbs.ts` は `node scripts/render-thumbs.mjs thumbs` で作り直します(playwrightが必要)。

## OSごとの部品
iOSはSF Symbols、Liquid Glass(iOS 26以降)、標準のページシートを使います。Androidとプレビューでは、線画アイコンと自前のシートに替わります。プレビューのガラスはCSSによる近似です。

## 製品化までに残ること
- 実機での確認: 描画の滑らかさ、発熱、振動、VoiceOver / TalkBack、最大の文字サイズ
- タブは自前の部品。Expo Routerのネイティブタブに移すかの判断
- ヘルスケア / ヘルスコネクトとの連携、ウィジェット、バックアップの方針
- 名称、バンドルID、受診案内の文言の医療者による確認
