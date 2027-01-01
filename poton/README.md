# ぽとん(仮称)

形を合わせて1回押すだけの排便記録アプリ。iOS / Android共通(Expo SDK 58、React Native、TypeScript)。

## 動かす

```sh
npm install
npm start            # 実機・シミュレーターで開く
npm test             # 集計・日付・書き出しのテスト
npm run typecheck
npm run preview      # dist-preview/ に操作できるWebプレビューを作る
```

## 構成

- `src/screens` 記録、カレンダー、ふりかえり、医師に見せるまとめ、設定
- `src/components/ShapePicker.tsx` 形を選ぶ操作。`Shape.tsx` は形1〜7の絵
- `src/lib` 画面に依存しない集計・日付・書き出し
- `src/env.ts` プレビュー用の切り替え。サンプルの記録はプレビューでのみ読み込む

## ストアに出す前に残っていること

- アプリ名と識別子(`com.example.poton`)の確定
- iOS / Androidの実機確認(触覚、VoiceOver / TalkBack、文字の最大サイズ)
- タブをOS標準部品(Expo Router のネイティブタブ)に替えるかの判断
- 受診案内の文面の医療監修
- プライバシーポリシー、ストア用の画像と説明
