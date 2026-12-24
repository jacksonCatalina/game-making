// films the real game one frame at a time on a pretend clock
const {chromium}=require('playwright'),fs=require('fs'),http=require('http');const D='/home/user/game-making/game/',M='/tmp/claude-0/s/343681856574/scratchpad/n/node_modules/three/';
exports.open=async(w=1920,h=1080,o={})=>{const s=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=D+(u==='/'?'index.html':u.slice(1));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.setHeader('content-type',f.endsWith('html')?'text/html':f.endsWith('js')?'text/javascript':f.endsWith('css')?'text/css':'audio/mpeg');r.end(fs.readFileSync(f))}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--mute-audio']}),c=await b.newContext({viewport:o.touch?{width:w,height:h}:{width:1000,height:562},deviceScaleFactor:o.dpr||1,hasTouch:!!o.touch,isMobile:!!o.touch}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('https://cdn.jsdelivr.net/npm/three@0.159.0/**',r=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(M+r.request().url().split('three@0.159.0/')[1])}));
await p.addInitScript(({g})=>{localStorage.setItem('hoiw_gfx',g);localStorage.setItem('hoiw_faces','0');localStorage.setItem('hoiw_music',JSON.stringify({music:false,vol:50,kind:'both'}));
const RAF=window.requestAnimationFrame.bind(window),ST=window.setTimeout.bind(window),CT=window.clearTimeout.bind(window),SI=window.setInterval.bind(window),CI=window.clearInterval.bind(window);let film=false,now=0,q=[],id=1e6,ts=new Map();window.realWait=ms=>new Promise(r=>ST(r,ms));
window.requestAnimationFrame=f=>film?(q.push(f),1):RAF(t=>film?q.push(f):f(t));
window.setTimeout=(f,ms=0,...a)=>{if(!film)return ST(f,ms,...a);ts.set(++id,{f:()=>f(...a),t:now+ms});return id};window.clearTimeout=i=>{ts.delete(i);if(i<1e6)CT(i)};
window.setInterval=(f,ms=0,...a)=>{if(!film)return SI(f,ms,...a);ts.set(++id,{f:()=>f(...a),t:now+ms,e:Math.max(5,ms)});return id};window.clearInterval=i=>{ts.delete(i);if(i<1e6)CI(i)};
window.roll=()=>{film=true;now=performance.now()};window.noDraw=false;
window.step=async(ms,draw=true)=>{now+=ms;for(const [k,t] of [...ts])if(t.t<=now&&ts.has(k)){if(t.e)t.t=now+t.e;else ts.delete(k);t.f()}
const R=__t.W.R;if(!window.RR)window.RR=R.render;R.render=draw?RR:()=>{};
for(const a of document.getAnimations()){if(!a.__){a.__=1;a.pause();a.currentTime=0}else{const e=a.effect.getComputedTiming().endTime,n=+a.currentTime+ms;if(n>=e){try{a.finish()}catch(x){a.currentTime=e}}else a.currentTime=n}}
const l=q;q=[];for(const f of l)f(now);for(let i=0;i<6;i++)await null;await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)})};
},{g:String(o.gfx??2)});
await p.goto(`http://localhost:${s.address().port}/`);await p.waitForSelector('body[data-ready]',{state:'attached',timeout:60000});await p.evaluate(()=>{window.RR=__t.W.R.render;__t.W.R.render=()=>{}});await p.waitForSelector('body[data-all]',{state:'attached',timeout:90000});await p.waitForTimeout(600);await p.setViewportSize({width:w,height:h});await p.waitForTimeout(300);await p.evaluate(()=>roll());
const E=(f,a)=>p.evaluate(f,a);let n=0;const dir=o.dir;if(dir)fs.mkdirSync(dir,{recursive:true});
const run=async(sec,draw=false)=>{await E(async([k,d])=>{for(let i=0;i<k;i++)await step(1000/30,d)},[Math.round(sec*30),draw])};
const shoot=async(name,sec,each)=>{const k=Math.round(sec*30);for(let i=0;i<k;i++){if(each)await each(i);await E(()=>step(1000/30,true));await p.screenshot({path:`${dir}/${name}_${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:93})}console.log(name,k,'frames')};
return {p,E,run,shoot,still:f=>E(()=>step(1000/30,true)).then(()=>p.screenshot({path:f})),end:async()=>{await b.close();s.close()}}};
