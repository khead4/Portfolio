/* Accessible process navigation. One state controls content, URL and current signifier. */
(function(){
const nav=document.querySelector('.top-nav'),main=document.querySelector('.main');
if(!nav||!main)return;
const items=[...nav.querySelectorAll('a[href^="#"],button[data-target]')].map(link=>{const id=link.dataset.target||link.getAttribute('href').slice(1);return {link,id,panel:id==='top'?main.querySelector('.hero'):document.getElementById(id),name:link.textContent.trim()};}).filter(x=>x.panel);
if(items.length<2)return;
document.body.classList.add('stage-mode');
const header=document.createElement('div');header.className='stage-header';
const breadcrumb=document.createElement('div');breadcrumb.className='stage-context';const name=document.querySelector('h1')?.textContent.trim().replace(/\s+/g,' ')||document.title.split('·')[0];breadcrumb.innerHTML='<a href="index.html">Portfolio</a><span aria-hidden="true"> / </span><a href="All_Projects.html">Work</a><span aria-hidden="true"> / </span><span></span>';breadcrumb.lastElementChild.textContent=name;
const fresh=nav.cloneNode(false);fresh.classList.add('stage-nav');fresh.setAttribute('aria-label','Page stages');nav.replaceWith(fresh);
items.forEach((x,i)=>{const a=document.createElement('a');a.href='#'+x.id;a.className='stage-link';a.dataset.stageIndex=i;a.textContent=String(i+1).padStart(2,'0')+' '+x.name;x.link=a;fresh.append(a);});
const meta=document.createElement('div');meta.className='stage-meta';meta.innerHTML='<div class="stage-status"><span class="stage-count" aria-live="polite"></span><div class="stage-progress" aria-hidden="true"><span></span></div></div><div class="stage-quick"><button type="button" class="stage-prev" aria-label="Previous stage">←</button><button type="button" class="stage-next" aria-label="Next stage">→</button><button type="button" class="stage-full" aria-pressed="false">View full page</button></div>';
main.prepend(header);header.append(breadcrumb,fresh,meta);
const bottom=document.createElement('div');bottom.className='stage-bottom';bottom.innerHTML='<button type="button" class="stage-prev">← Previous</button><div class="stage-bottom-context"><small>Process connection</small><span class="stage-bottom-label"></span></div><button type="button" class="stage-next">Next →</button>';
let current=0,full=false,scrollQueued=false;
const panels=items.map(x=>x.panel);
const intro=[...main.children].filter(p=>!panels.includes(p)&&p.matches('.page-hero,.hero,.course-map'));
const extras=[...main.children].filter(p=>!panels.includes(p)&&p.matches('.band,.closing'));
const pad=n=>String(n).padStart(2,'0');
function render(i){current=Math.max(0,Math.min(items.length-1,i));items.forEach((x,j)=>{x.panel.hidden=!full&&j!==current;x.link.classList.toggle('active',j===current);if(j===current)x.link.setAttribute('aria-current','step');else x.link.removeAttribute('aria-current');});intro.forEach(p=>p.hidden=!full&&current!==0);extras.forEach(p=>p.hidden=!full&&current!==items.length-1);meta.querySelector('.stage-count').textContent=pad(current+1)+' / '+pad(items.length)+' · '+items[current].name;meta.querySelector('.stage-progress span').style.width=((current+1)/items.length*100)+'%';for(const el of [meta,bottom]){el.querySelector('.stage-prev').disabled=current===0;el.querySelector('.stage-next').disabled=current===items.length-1;}bottom.querySelector('.stage-next').textContent=current===items.length-1?'Final stage':items[current+1].name+' →';bottom.querySelector('.stage-bottom-label').textContent=current===items.length-1?'You have reached the final stage.':items[current].name+' → '+items[current+1].name;const anchor=current===items.length-1&&extras.length?extras.at(-1):items[current].panel;anchor.after(bottom);bottom.hidden=full;}
function scrollToPanel(p,focus){if(focus){const heading=p.querySelector('h1,h2,h3')||p;heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}window.scrollTo({top:Math.max(0,window.scrollY+p.getBoundingClientRect().top-header.offsetHeight-16),behavior:'instant'});}
function go(i,{push=true,focus=true,target=null,move=true}={}){render(i);if(push&&location.hash!=='#'+items[current].id)history.pushState(null,'','#'+items[current].id);if(move)scrollToPanel(target||items[current].panel,focus);}
fresh.addEventListener('click',e=>{const a=e.target.closest('[data-stage-index]');if(!a)return;e.preventDefault();go(Number(a.dataset.stageIndex));});
for(const el of [meta,bottom]){el.querySelector('.stage-prev').onclick=()=>go(current-1);el.querySelector('.stage-next').onclick=()=>go(current+1);}
meta.querySelector('.stage-full').onclick=function(){full=!full;this.textContent=full?'View one stage at a time':'View full page';this.setAttribute('aria-pressed',String(full));go(current,{push:false,focus:false});};
function locate(id){const direct=items.findIndex(x=>x.id===id);if(direct>=0)return {i:direct,target:items[direct].panel};const target=document.getElementById(id);const i=items.findIndex(x=>target&&x.panel.contains(target));return i<0?null:{i,target};}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||fresh.contains(a)||e.defaultPrevented)return;const id=a.getAttribute('href').slice(1),match=locate(id);if(!match)return;e.preventDefault();e.stopImmediatePropagation();go(match.i,{push:false,target:match.target});history.pushState(null,'','#'+id);},true);
function sync(move){const match=locate(location.hash.slice(1));go(match?.i??0,{push:false,focus:false,move:!!match&&move,target:match?.target});}
window.addEventListener('popstate',()=>sync(true));window.addEventListener('hashchange',()=>sync(true));
window.addEventListener('scroll',()=>{if(!full||scrollQueued)return;scrollQueued=true;requestAnimationFrame(()=>{scrollQueued=false;let i=0;items.forEach((x,j)=>{if(x.panel.getBoundingClientRect().top<=header.offsetHeight+40)i=j;});if(i!==current)render(i);});},{passive:true});
sync(false);if(location.hash)requestAnimationFrame(()=>sync(true));
})();