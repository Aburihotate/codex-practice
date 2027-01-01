// Expoのweb書き出しを、相対パスで読める1フォルダのプレビューにまとめる
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const out = 'dist-preview';
execFileSync('npx', ['expo', 'export', '-p', 'web'], { stdio: 'inherit', env: { ...process.env, CI: '1' } });
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
const dir = 'dist/_expo/static/js/web';
const js = readdirSync(dir).find((f) => f.startsWith('index-') && f.endsWith('.js'));
cpSync(`${dir}/${js}`, `${out}/app.js`);
cpSync('preview/index.html', `${out}/index.html`);
writeFileSync(`${out}/app.html`, `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><title>リズム</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;600;700&family=Nunito:wght@600;700&display=swap">
<style>html,body{height:100%;margin:0;overflow:hidden}#root{display:flex;height:100%;flex:1}*{-webkit-tap-highlight-color:transparent}::-webkit-scrollbar{display:none}*{scrollbar-width:none}:focus-visible{outline:2px solid #fff!important;outline-offset:0;box-shadow:0 0 0 4px #007F7A}body{font-family:-apple-system,Inter,"Hiragino Sans","Noto Sans JP",sans-serif}</style>
</head><body><div id="root"></div><script src="app.js" defer></script></body></html>`);
