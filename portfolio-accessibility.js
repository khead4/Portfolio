/* Shared accessibility enhancements. Preserve existing page-specific interactions. */
(function(){
  'use strict';
  function init(){
    const main=document.querySelector('main, [role="main"], .main, .resume, .botanic-main');
    if(main){
      if(main.tagName!=='MAIN')main.setAttribute('role','main');
      if(!main.id)main.id='main-content';
      main.setAttribute('tabindex','-1');
      let skip=document.querySelector('.portfolio-skip');
      if(!skip){skip=document.createElement('a');skip.className='portfolio-skip';skip.textContent='Skip to main content';document.body.prepend(skip);}
      skip.href='#'+main.id;
      skip.addEventListener('click',function(e){e.preventDefault();e.stopImmediatePropagation();main.focus({preventScroll:true});main.scrollIntoView({block:'start',behavior:'instant'});},true);
    }
    const labels=['Portfolio','Projects','Disciplines','About'];
    const nav=document.querySelector('.sidenav');
    if(nav)nav.setAttribute('aria-label','Portfolio sidebar');
    const menus=Array.from(document.querySelectorAll('.sn-btn')).map(function(b,i){
      b.type='button';
      if(!b.hasAttribute('aria-label'))b.setAttribute('aria-label',(labels[i]||'Additional')+' navigation');
      const panel=b.nextElementSibling;
      if(!panel||!panel.classList.contains('sn-flyout'))return null;
      if(!panel.id)panel.id='portfolio-nav-panel-'+i;
      b.setAttribute('aria-controls',panel.id);
      return {b,panel};
    }).filter(Boolean);
    function setOpen(m,open){
      m.b.classList.toggle('open',open);
      m.b.setAttribute('aria-expanded',String(open));
      m.panel.inert=!open;
    }
    menus.forEach(function(m){
      setOpen(m,false);
      m.b.addEventListener('click',function(e){
        e.preventDefault();e.stopImmediatePropagation();
        const open=!m.b.classList.contains('open');
        menus.forEach(x=>setOpen(x,x===m&&open));
      },true);
      m.b.parentElement.addEventListener('keydown',function(e){
        if(e.key==='Escape'&&m.b.classList.contains('open')){e.preventDefault();e.stopPropagation();setOpen(m,false);m.b.focus();}
      });
      m.b.parentElement.addEventListener('focusout',function(e){
        if(e.relatedTarget&&!m.b.parentElement.contains(e.relatedTarget))setOpen(m,false);
      });
      new MutationObserver(function(){const open=m.b.classList.contains('open');m.b.setAttribute('aria-expanded',String(open));m.panel.inert=!open;}).observe(m.b,{attributes:true,attributeFilter:['class']});
    });
    document.addEventListener('click',function(e){menus.forEach(m=>{if(!m.b.parentElement.contains(e.target))setOpen(m,false);});});
    /* Existing click-to-enlarge image controls must also be reachable by keyboard. */
    document.querySelectorAll('img[onclick]').forEach(function(img){
      if(img.closest('a,button,[role="button"]'))return;
      if(!img.getAttribute('alt'))return;
      img.setAttribute('role','button');img.setAttribute('tabindex','0');
      img.setAttribute('aria-label','Enlarge image: '+img.getAttribute('alt'));
      img.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click();}});
    });
    /* Optional persistent pause for decorative motion, without removing content. */
    let saved=false;try{saved=localStorage.getItem('portfolio-pause-motion')==='true';}catch(e){}
    const motion=document.createElement('button');motion.type='button';motion.className='portfolio-motion-toggle';
    function apply(paused){document.documentElement.classList.toggle('portfolio-motion-paused',paused);motion.textContent=paused?'Resume motion':'Pause motion';motion.setAttribute('aria-pressed',String(paused));}
    apply(saved||matchMedia('(prefers-reduced-motion: reduce)').matches);
    motion.addEventListener('click',function(){const paused=motion.getAttribute('aria-pressed')!=='true';apply(paused);try{localStorage.setItem('portfolio-pause-motion',String(paused));}catch(e){}});
    const foot=document.querySelector('footer');if(foot)foot.append(motion);else document.body.append(motion);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();