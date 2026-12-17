/* Shared accessibility enhancements. Preserve existing page-specific interactions. */
(function(){
  'use strict';
  function init(){
    const main=document.querySelector('main, [role="main"], .main, .resume, .botanic-main, #portfolio-preview-main');
    if(main){
      if(main.tagName!=='MAIN')main.setAttribute('role','main');
      if(!main.id)main.id='main-content';
      main.setAttribute('tabindex','-1');
      let skip=document.querySelector('.portfolio-skip');
      if(!skip){skip=document.createElement('a');skip.className='portfolio-skip';skip.textContent='Skip to main content';document.body.prepend(skip);}
      skip.href='#'+main.id;
      skip.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();skip.click();}},true);
      skip.addEventListener('click',function(e){e.preventDefault();e.stopImmediatePropagation();main.focus({preventScroll:true});main.scrollIntoView({block:'start',behavior:'instant'});main.focus({preventScroll:true});requestAnimationFrame(()=>main.focus({preventScroll:true}));},true);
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
/* Dialog lifecycle: works with existing .active modal and image-lightbox handlers. */
(function(){
  'use strict';
  function init(){
    const dialogs=Array.from(document.querySelectorAll('.modal[id], #imageLightbox'));
    if(!dialogs.length)return;
    const stack=[], saved=new Map(), openers=new WeakMap();
    let recentTrigger=null;
    const selector='a[href],button,input,select,textarea,summary,[tabindex],[contenteditable="true"]';
    const visible=e=>!e.disabled&&!e.closest('[inert],[hidden]')&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible';
    const tabbable=d=>Array.from(d.querySelectorAll(selector)).filter(e=>e.tagName!=='IFRAME'&&e.tabIndex>=0&&visible(e));
    const top=()=>stack[stack.length-1];
    function restoreBackground(){
      saved.forEach((old,e)=>{e.inert=old;});saved.clear();
    }
    function isolate(d){
      restoreBackground();
      if(!d)return;
      let node=d;
      while(node&&node!==document.body){
        const parent=node.parentElement;if(!parent)break;
        Array.from(parent.children).forEach(e=>{
          if(e===node||/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(e.tagName))return;
          saved.set(e,e.inert);e.inert=true;
        });
        node=parent;
      }
    }
    function focusStart(d){
      const h=d.querySelector('.modal-title,#lightboxTitle');
      const target=h||tabbable(d)[0]||d;
      target.setAttribute('tabindex',target===h||target===d?'-1':String(target.tabIndex));
      target.focus({preventScroll:true});
    }
    function close(d){
      if(d.id==='imageLightbox'&&typeof window.closeImageLightbox==='function')window.closeImageLightbox();
      else if(typeof window.closeModal==='function')window.closeModal(d.id);
      else d.classList.remove('active');
      sync();
    }
    function sync(){
      const before=top();
      const closed=stack.filter(d=>!d.classList.contains('active'));
      closed.forEach(d=>{stack.splice(stack.indexOf(d),1);});
      dialogs.forEach(d=>{
        const open=d.classList.contains('active');
        if(open&&!stack.includes(d)){
          const candidate=recentTrigger&&recentTrigger.isConnected?recentTrigger:document.activeElement;
          openers.set(d,candidate);stack.push(d);recentTrigger=null;
        }
        d.setAttribute('aria-hidden',String(!open));
      });
      const current=top();
      if(current===before)return;
      isolate(current);
      if(current){
        const returning=before&&closed.includes(before)?openers.get(before):null;
        if(returning&&current.contains(returning)&&visible(returning))returning.focus({preventScroll:true});
        else focusStart(current);
      }else if(before){
        const opener=openers.get(before);
        if(opener&&opener.isConnected&&visible(opener))opener.focus({preventScroll:true});
        else document.querySelector('main,[role="main"]')?.focus({preventScroll:true});
      }
    }
    dialogs.forEach(d=>{
      d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('tabindex','-1');
      const heading=d.querySelector('.modal-title,#lightboxTitle');
      if(heading){if(!heading.id)heading.id=d.id+'-accessible-title';d.setAttribute('aria-labelledby',heading.id);}
      else d.setAttribute('aria-label','Project details');
      d.querySelectorAll('iframe').forEach(frame=>{
        if(!frame.title)frame.title='Embedded project preview';
        // Keep keyboard navigation in the parent dialog; provide an explicit external link instead.
        frame.tabIndex=-1;
        if(frame.src&&/^https?:/.test(frame.src)){
          const link=document.createElement('a');link.href=frame.src;link.target='_blank';link.rel='noopener noreferrer';link.className='portfolio-embedded-link';link.textContent='Open embedded preview in a new tab';frame.before(link);
        }
      });
      d.querySelectorAll('.modal-close').forEach(b=>{b.setAttribute('aria-label','Close dialog');b.type='button';});
      d.querySelectorAll('button[title="Expand"]').forEach(b=>b.setAttribute('aria-label','Toggle expanded dialog'));
      new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:['class']});
    });
    const zoom=document.getElementById('lightboxZoom');if(zoom)zoom.setAttribute('aria-label','Image zoom percentage');
    document.querySelectorAll('#imageLightbox .lightbox-btn').forEach(b=>{
      const t=b.textContent.trim();if(t==='-')b.setAttribute('aria-label','Zoom out');if(t==='+')b.setAttribute('aria-label','Zoom in');
    });
    document.addEventListener('click',e=>{
      const t=e.target.closest('[onclick*="openModal"],[onclick*="openCaseLens"],[onclick*="openImageLightbox"]');
      if(t){recentTrigger=t;const img=document.getElementById('lightboxImage');if(img&&t.tagName==='IMG')img.alt=t.alt||'Expanded project image';}
    },true);
    document.querySelectorAll('a[onclick*="openModal"],a[onclick*="openCaseLens"]').forEach(a=>{
      a.setAttribute('role','button');a.setAttribute('aria-haspopup','dialog');
      a.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();a.click();}});
    });
    document.addEventListener('keydown',e=>{
      const d=top();if(!d)return;
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close(d);return;}
      if(e.key!=='Tab')return;
      const list=tabbable(d),active=document.activeElement;
      if(!list.length){e.preventDefault();d.focus();return;}
      if(e.shiftKey&&(active===list[0]||!list.includes(active))){e.preventDefault();list[list.length-1].focus();}
      else if(!e.shiftKey&&(active===list[list.length-1]||!list.includes(active))){e.preventDefault();list[0].focus();}
    },true);
    document.addEventListener('focusin',e=>{const d=top();if(d&&!d.contains(e.target))focusStart(d);});
    sync();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
