(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* menu */
const b=$('.burger'),m=$('#menu');
if(b){const set=o=>{m.hidden=!o;b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Close menu':'Open menu');document.body.style.overflow=o?'hidden':''};
b.onclick=()=>set(m.hidden);addEventListener('keydown',e=>{if(e.key==='Escape'&&!m.hidden){set(false);b.focus()}});matchMedia('(min-width:1241px)').addEventListener('change',e=>e.matches&&set(false))}
/* reveal on scroll */
const rv=$$('.rv');
if('IntersectionObserver'in window&&!calm){const io=new IntersectionObserver(es=>{let i=0;for(const e of es)if(e.isIntersecting){e.target.style.transitionDelay=Math.min(i++*70,280)+'ms';e.target.classList.add('in');io.unobserve(e.target)}},{rootMargin:'0px 0px -7% 0px'});rv.forEach(e=>io.observe(e))}else rv.forEach(e=>e.classList.add('in'));
/* hero door slides open with the scroll */
const hero=$('[data-hero]');
if(hero&&!calm){const dl=$('.dl',hero),wide=matchMedia('(min-width:901px)');let q=0;const go=()=>{q=0;if(!wide.matches){dl.style.removeProperty('--p');return}const r=hero.getBoundingClientRect(),h=hero.offsetHeight-innerHeight;let p=Math.min(1,Math.max(0,(-r.top)/(h*.86)));p=p*p*(3-2*p);dl.style.setProperty('--p',p.toFixed(4))};addEventListener('scroll',()=>{q||(q=requestAnimationFrame(go))},{passive:true});addEventListener('resize',go);go()}
/* finish studio */
const st=$('[data-studio]');
if(st){const stage=$('.st-stage',st),now=$('.st-now',st),take=$('[data-take]',st);let pull='#b08a4e',n=0,cur='Light Vicenza Oak';
const link=()=>{take.href='/contact-us?finish='+encodeURIComponent(cur+' with '+({'#b08a4e':'brass','#a9adb0':'brushed nickel','#231c1d':'matte black'})[pull]+' hardware')};
const wear=btn=>{const f=btn.dataset.f;cur=btn.dataset.n;$$('.sw').forEach(x=>x.setAttribute('aria-pressed',x.dataset.n===cur));now.textContent=cur;link();const id=++n,im=new Image;im.onload=()=>{if(id!==n)return;const old=$('svg:not(.over)',stage)||$('svg',stage),nu=old.cloneNode(true);$$('.over',stage).forEach(x=>x.remove());const u='st'+id;nu.innerHTML=nu.innerHTML.replace(/st\d*-([fsgl])\b/g,u+'-$1');$('.tex',nu).setAttribute('href',f);if(calm){old.replaceWith(nu);return}nu.classList.add('over');stage.append(nu);nu.addEventListener('animationend',()=>{old.remove();nu.classList.remove('over')},{once:true})};im.src=f};
document.addEventListener('click',e=>{const s=e.target.closest('.sw');if(!s)return;wear(s);if(s.classList.contains('big'))st.scrollIntoView({behavior:calm?'auto':'smooth',block:'start'})});
$$('.st-hw button',st).forEach(h=>h.onclick=()=>{pull=h.dataset.p;$$('.st-hw button',st).forEach(x=>x.setAttribute('aria-pressed',x===h));stage.style.setProperty('--pull',pull);$$('.closet',stage).forEach(s=>s.style.setProperty('--pull',pull));link()})}
/* process drawing */
$$('[data-process]').forEach(p=>{const s=$('.story-s',p),items=$$('li',p);let at=0,t;
const step=k=>{if(k===at)return;at=k;s.className='story-s s'+k;items.forEach((l,i)=>l.classList.toggle('on',i===k-1))};
if(p.dataset.process==='scroll'){const f=()=>{const line=innerHeight*(innerWidth<901?.62:.55);let k=1;items.forEach((l,i)=>{if(l.getBoundingClientRect().top<line)k=i+1});step(k)};addEventListener('scroll',()=>requestAnimationFrame(f),{passive:true});f()}
else{if(calm){step(7)}else{s.className='story-s s7';const run=()=>{if(!at)step(1);t=setTimeout(function n(){step(at%7+1);t=setTimeout(n,at===7?4600:at===1?900:2200)},at===1?800:2200)};const io=new IntersectionObserver(([e])=>{clearTimeout(t);if(e.isIntersecting&&!p.dataset.held)run()},{threshold:.35});io.observe(p)}
$$('[data-go]',p).forEach(x=>x.onclick=()=>{p.dataset.held=1;clearTimeout(t);step(+x.dataset.go)})}});
/* before / after */
$$('[data-ba]').forEach(x=>{const i=$('input',x),f=()=>x.style.setProperty('--x',i.value+'%');i.oninput=f;f()});
/* photo rail */
$$('.rb').forEach(x=>x.onclick=()=>{const r=$('.rail');r.scrollBy({left:x.dataset.d*r.clientWidth*.7,behavior:calm?'auto':'smooth'})});
/* lightbox */
const gi=$$('[data-lightbox] .gi');
if(gi.length){const d=document.createElement('dialog');d.className='lb';d.setAttribute('aria-label','Photo viewer');d.innerHTML='<button class="lb-x" aria-label="Close">×</button><button class="lb-p" aria-label="Previous photo">‹</button><img alt=""><p></p><button class="lb-n" aria-label="Next photo">›</button>';document.body.append(d);let k=0;const im=$('img',d),show=i=>{k=(i+gi.length)%gi.length;im.src=gi[k].dataset.full;im.alt=$('img',gi[k]).alt;$('p',d).textContent=im.alt};
gi.forEach((g,i)=>g.onclick=()=>{show(i);d.showModal()});$('.lb-x',d).onclick=()=>d.close();$('.lb-p',d).onclick=()=>show(k-1);$('.lb-n',d).onclick=()=>show(k+1);d.onclick=e=>{if(e.target===d)d.close()};d.onkeydown=e=>{if(e.key==='ArrowLeft')show(k-1);if(e.key==='ArrowRight')show(k+1)}}
/* filters */
$$('.filt').forEach(f=>f.onclick=e=>{const x=e.target.closest('button');if(!x)return;$$('button',f).forEach(y=>y.setAttribute('aria-pressed',y===x));const k=x.dataset.k;$$('.chip').forEach(c=>c.hidden=k!=='all'&&c.dataset.k!==k);$$('.posts:not(.three) .post').forEach(c=>{c.hidden=k!=='all'&&c.dataset.t!==k;c.classList.add('in')})});
/* article contents highlight */
const tl=$$('.toc a');if(tl.length){const hs=tl.map(a=>document.getElementById(a.hash.slice(1)));addEventListener('scroll',()=>requestAnimationFrame(()=>{let k=0;hs.forEach((h,i)=>{if(h&&h.getBoundingClientRect().top<160)k=i});tl.forEach((a,i)=>a.classList.toggle('on',i===k))}),{passive:true})}
/* carry a chosen finish into the form */
const fin=new URLSearchParams(location.search).get('finish');
if(fin){const i=$('input[name=finish]'),n=$('.fin-note');if(i){i.value=fin.slice(0,120);n.textContent='You’d like to talk about '+i.value+'.';n.hidden=false}}
/* your existing analytics tools: live domain only, after the page is ready, so previews stay out of the numbers */
if(/(^|\.)catalinaclosets\.com$/.test(location.hostname))addEventListener('load',()=>setTimeout(()=>{const add=(src,a={})=>{const s=document.createElement('script');s.src=src;s.async=true;for(const k in a)s.setAttribute(k,a[k]);document.head.append(s)};
add('https://analytics.ahrefs.com/analytics.js',{'data-key':'hmBNZL5qLMkeIQq1BNayOw'});
window.hj=window.hj||function(){(hj.q=hj.q||[]).push(arguments)};window._hjSettings={hjid:6406164,hjsv:6};add('https://static.hotjar.com/c/hotjar-6406164.js?sv=6');
add('https://linkstorm.io/linkstorm_site_linker.js?projectId=5030&websiteId=5031&delayLoadingMs=2500&domSettlementTimeoutMs=800');
add('https://d1b3llzbo1rqxo.cloudfront.net/attributer.js');
const w=document.createElement('div');w.className='elfsight-app-e58137d4-eb63-4810-891b-69cfc5c3e95e';w.setAttribute('data-elfsight-app-lazy','');document.body.append(w);add('https://static.elfsight.com/platform/platform.js')},1200));
})();
