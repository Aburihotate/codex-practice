# リズム(仮称)

「Appleがこのアプリを作ったら」を考え方の面から突き詰めた、排便記録アプリの試作です。Apple社の製品ではありません。Expo SDK 58 / React Native。

## 決めたこと
- 記録は手段。最初の画面は、記録からわかること(前回から、グラフ、ハイライト)。
- 標準の部品、書体、色の役割を使い切る。差し色は1色。ガラスは操作の層と、主役の立体だけ。
- 独自の表現は1つだけ。かたさ1〜7を連続して変わる、リアルタイム描画のガラスの立体(`src/gl`)。
- 必須の入力は形だけ。あとから取り消せる。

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
