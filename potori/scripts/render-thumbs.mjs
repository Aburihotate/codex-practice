// src/gl/thumbs.ts を作り直す: node scripts/render-thumbs.mjs thumbs (playwrightが必要)
import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');
import {keyAt} from '../src/gl/keys.ts';import {VERT,FRAG} from '../src/gl/shader.ts';import fs from 'fs';
const thumbs=process.argv[2]==='thumbs';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1480,height:720}});
p.on('console',m=>console.log(m.text()));
const W=thumbs?288:480,H=thumbs?192:360;
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,1fr);background:#fff"></body>`);
const out=await p.evaluate(({VERT,FRAG,ks,W,H,thumbs})=>{
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('webgl',{preserveDrawingBuffer:true});
 const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))console.log(g.getShaderInfoLog(x));return x};
 const P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,VERT));g.attachShader(P,sh(g.FRAGMENT_SHADER,FRAG));g.linkProgram(P);g.useProgram(P);
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'p');g.vertexAttribPointer(g.getAttribLocation(P,'p'),2,g.FLOAT,false,0,0);
 const u=(n,v)=>g.uniform1f(g.getUniformLocation(P,n),v);const res=[];
 ks.forEach(({key,s,dark})=>{g.viewport(0,0,W,H);g.uniform2f(g.getUniformLocation(P,'res'),W,H);g.uniform4fv(g.getUniformLocation(P,'b'),new Float32Array(key.balls));
  u('k',key.k);u('flat_',key.flat);u('crack',key.crack);u('lump',key.lump);u('rot',-.25);u('tilt',.34);u('dark',dark);u('soft',Math.max(0,Math.min(1,(s-3.5)/3)));u('wob',0);u('time',0);u('fade',1);u('pulse',0);g.uniform3f(g.getUniformLocation(P,'lamp'),1,1,1);
  g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,3);const d=c.toDataURL();res.push(d);const i=new Image();i.src=d;i.style.cssText='width:100%;background:'+(dark?'#1c1c1e':'#fff');document.body.append(i)});return res},
 {VERT,FRAG,W,H,thumbs,ks:(thumbs?[1,2,3,4,5,6,7].map(s=>[s,0]):[[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[4,1]]).map(([s,dark])=>({key:keyAt(s),s,dark}))});
if(thumbs)fs.writeFileSync(new URL('../src/gl/thumbs.ts',import.meta.url),'/** shader.tsで描いた小さな姿。scripts/render-thumbs.mjs で作り直せる */\nexport const THUMBS = [\n'+out.map(x=>`  '${x}',\n`).join('')+'] as const;\n');
await b.close();
