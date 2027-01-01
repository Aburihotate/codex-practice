# ひとつぶ(仮称)

つぶをこねて、うつわに落とす排便記録アプリ。`../poton` とは別の案。iOS / Android共通(Expo SDK 58、React Native、TypeScript)。

```sh
npm install
npm start            # 実機・シミュレーター
npm test             # 形、物理、集計のテスト
npm run typecheck
npm run preview      # dist-preview/ に操作できるWebプレビューを作る
```

- `src/lib/forms.ts` かたさ1〜7を連続した形にする計算(メタボールと等高線)
- `src/lib/physics.ts` うつわの中の重さと衝突
- `src/components/Knead.tsx` こねる、引いて落とす操作
- `src/components/Vessel.tsx` ガラスのうつわ
- `src/theme.tsx` 朝・昼・夕・夜の光、余白、角の決まり
- 保存、書き出し、日付の処理は `../poton` を土台にしている

ストアに出す前に: 名前と識別子(`com.example.hitotsubu`)の確定、実機での動きの滑らかさ・触覚・読み上げ・最大文字サイズの確認、受診案内の医療監修、プライバシーポリシー。
