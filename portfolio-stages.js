/* Shared manual stage navigation. One state controls the panel, progress and signifier. */
(function(){
const nav=document.querySelector('.top-nav');
if(!nav)return;
const candidates=[...nav.querySelectorAll('a[href^="#"],button[data-target]')];
const items=candidates.map(link=>{let id=link.dataset.target||link.getAttribute('href').slice(1);let panel=id==='top'?document.querySelector('.main .hero'):document.getElementById(id);return {link,id,panel,name:link.textContent.trim()};}).filter(x=>x.panel);
if(items.length<2)return;
document.body.classList.add('stage-mode');
nav.classList.add('stage-nav');
items.forEach((x,i)=>{x.link.textContent=String(i+1).padStart(2,'0')+' '+x.name;x.link.dataset.stageIndex=i;});
const meta=document.createElement('div');meta.className='stage-meta';meta.innerHTML='<span class="stage-count" aria-live="polite"></span><button type="button" class="stage-full">View full page</button><div class="stage-progress" aria-hidden="true"><span></span></div>';const main=document.querySelector('.main');const header=document.createElement('div');header.className='stage-header';main.prepend(header);header.append(nav,meta);
const bottom=document.createElement('div');bottom.className='stage-bottom';bottom.innerHTML='<button type="button" class="stage-prev">← Previous</button><span class="stage-bottom-label"></span><button type="button" class="stage-next">Next →</button>';
let current=0,full=false;
const panels=items.map(x=>x.panel);const intro=[...main.children].filter(p=>!panels.includes(p)&&p.matches('.page-hero,.hero,.course-map'));const extra=[...document.querySelectorAll('.main > .band')];extra.forEach(p=>p.dataset.stageExtra='last');
function sign(){items.forEach((x,i)=>{const active=i===current;x.link.classList.toggle('active',active);if(active)x.link.setAttribute('aria-current','step');else x.link.removeAttribute('aria-current');});}
function show(i,move){current=Math.max(0,Math.min(items.length-1,i));items.forEach((x,j)=>{x.panel.hidden=!full&&j!==current;});extra.forEach(p=>p.hidden=!full&&current!==items.length-1);intro.forEach(p=>p.hidden=!full&&current!==0);sign();meta.querySelector('.stage-count').textContent=String(current+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0')+' · '+items[current].name;meta.querySelector('.stage-progress span').style.width=((current+1)/items.length*100)+'%';bottom.querySelector('.stage-prev').disabled=current===0;bottom.querySelector('.stage-next').disabled=current===items.length-1;bottom.querySelector('.stage-next').textContent=current===items.length-1?'Final stage':items[current+1].name+' →';bottom.querySelector('.stage-bottom-label').textContent=items[current].name;const anchor=current===items.length-1&&extra.length?extra[extra.length-1]:items[current].panel;anchor.after(bottom);bottom.hidden=full;if(move){history.pushState(null,'','#'+items[current].id);window.scrollTo({top:Math.max(0,window.scrollY+items[current].panel.getBoundingClientRect().top-nav.offsetHeight-meta.offsetHeight-24),behavior:'instant'});}}
nav.addEventListener('click',e=>{const link=e.target.closest('[data-stage-index]');if(!link)return;e.preventDefault();e.stopImmediatePropagation();show(Number(link.dataset.stageIndex),true);},true);
bottom.querySelector('.stage-prev').onclick=()=>show(current-1,true);bottom.querySelector('.stage-next').onclick=()=>show(current+1,true);meta.querySelector('.stage-full').onclick=function(){full=!full;this.textContent=full?'View one stage at a time':'View full page';show(current,true);};
function hash(){const i=items.findIndex(x=>x.id===location.hash.slice(1));show(i<0?0:i,false);}
window.addEventListener('hashchange',hash);window.addEventListener('popstate',hash);
window.addEventListener('scroll',()=>{if(full){let i=0;items.forEach((x,j)=>{if(x.panel.getBoundingClientRect().top<=header.offsetHeight+40)i=j;});if(i!==current)show(i,false);}sign();},{passive:true});
new MutationObserver(()=>{items.forEach((x,i)=>{if(x.link.classList.contains('active')!==(i===current))x.link.classList.toggle('active',i===current);});}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
hash();
})();