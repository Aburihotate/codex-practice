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
<html lang="ja"><head><meta charset="utf-8"><title>ぽとん</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{height:100%;margin:0;overflow:hidden}#root{display:flex;height:100%;flex:1}*{-webkit-tap-highlight-color:transparent}::-webkit-scrollbar{display:none}*{scrollbar-width:none}:focus-visible{outline:3px solid #8A5200!important;outline-offset:2px}body{font-family:-apple-system,"Hiragino Sans",Roboto,"Noto Sans JP",sans-serif}</style>
</head><body><div id="root"></div><script src="app.js" defer></script></body></html>`);
