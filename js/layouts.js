/* Shared by layout-a.html, layout-b.html and layout-c.html (sample layouts for review).
   Review tags and switch, a simple enquiry list (add, remove, count), videos, labelled blanks. */
(function(){
  'use strict';
  var doc=document, root=doc.documentElement;
  function $(s,c){return (c||doc).querySelector(s);}
  function $$(s,c){return Array.prototype.slice.call((c||doc).querySelectorAll(s));}

  /* ----- review marks (not part of the design) ----- */
  $$('[data-rv]').forEach(function(el){
    var p=el.getAttribute('data-rv').split('|'), t=doc.createElement('span'), b=doc.createElement('b');
    t.className='rv-tag'; t.setAttribute('aria-hidden','true');
    b.textContent=p[0]; t.appendChild(b); t.appendChild(doc.createTextNode(p[1]));
    el.insertBefore(t, el.firstChild);
  });
  var tog=$('#rv-toggle');
  if(tog){
    if(!root.classList.contains('rv')) tog.checked=false;
    tog.addEventListener('change',function(){root.classList.toggle('rv',tog.checked);});
  }

  /* ----- videos ----- */
  var calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function play(v){var p=v.play();if(p&&p.catch)p.catch(function(){});}
  $$('[data-film]').forEach(function(f){
    var v=$('video',f), b=$('.js-play',f); if(!v)return;
    v._stopped=calm||f.getAttribute('data-film')==='manual';
    function label(){if(b){b.textContent=v.paused?(b.getAttribute('data-play')||'Play video'):(b.getAttribute('data-pause')||'Pause video');} f.classList.toggle('is-playing',!v.paused);}
    v.addEventListener('play',label); v.addEventListener('pause',label);
    if(b)b.addEventListener('click',function(){ if(v.paused){v._stopped=false;play(v);} else{v._stopped=true;v.pause();} });
    label();
  });
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      var v=e.target; if(e.isIntersecting&&!v._stopped)play(v); else if(!e.isIntersecting)v.pause();
    });},{threshold:.55});
    $$('[data-film] video').forEach(function(v){io.observe(v);});
  }

  /* ----- enquiry list ----- */
  var KEY='aps-layouts-list', list=[], names={}, order=[];
  $$('[data-fw]').forEach(function(a){var id=a.getAttribute('data-fw');if(!names[id]){names[id]=a.getAttribute('data-name');order.push(id);}});
  try{list=JSON.parse(localStorage.getItem(KEY)||'[]')||[];}catch(e){list=[];}
  list=list.filter(function(id){return names[id];});
  function save(){try{localStorage.setItem(KEY,JSON.stringify(list));}catch(e){}}
  function say(t){$$('[data-status]').forEach(function(s){s.textContent=t;});}
  function draw(){
    $$('[data-count]').forEach(function(c){c.textContent=list.length;});
    $$('[data-count-word]').forEach(function(c){c.textContent=list.length===1?'kind of firework':'kinds of firework';});
    $$('[data-fw]').forEach(function(a){
      var on=list.indexOf(a.getAttribute('data-fw'))>-1;
      a.classList.toggle('is-on',on);
      $$('.js-add',a).forEach(function(b){
        if(!b._off)b._off=b.textContent;
        b.setAttribute('aria-pressed',on?'true':'false');
        b.textContent=on?(b.getAttribute('data-on')||'On your list. Tap to remove'):b._off;
      });
    });
    $$('[data-list]').forEach(function(ul){
      ul.textContent='';
      list.forEach(function(id){
        var li=doc.createElement('li'), s=doc.createElement('span'), r=doc.createElement('button');
        s.textContent=names[id]; r.type='button'; r.textContent='Remove'; r.setAttribute('aria-label','Remove '+names[id]);
        r.addEventListener('click',function(){list.splice(list.indexOf(id),1);save();draw();});
        li.appendChild(s); li.appendChild(r); ul.appendChild(li);
      });
      var pad=parseInt(ul.getAttribute('data-pad')||'0',10);
      for(var i=list.length;i<pad;i++){var e=doc.createElement('li');e.className='is-empty';e.setAttribute('aria-hidden','true');ul.appendChild(e);}
    });
    $$('[data-list-empty]').forEach(function(p){p.hidden=list.length>0;});
  }
  $$('.js-add').forEach(function(b){b.addEventListener('click',function(){
    var id=b.closest('[data-fw]').getAttribute('data-fw'), i=list.indexOf(id);
    if(i>-1)list.splice(i,1);else list.push(id);
    save();draw();say('');
  });});
  var sheet=$('#sheet');
  $$('[data-open-list]').forEach(function(b){b.addEventListener('click',function(){
    say(''); if(!sheet)return; if(sheet.showModal)sheet.showModal();else sheet.setAttribute('open','');
  });});
  if(sheet){
    $$('[data-close-list]').forEach(function(b){b.addEventListener('click',function(){if(sheet.close)sheet.close();else sheet.removeAttribute('open');});});
    sheet.addEventListener('click',function(e){if(e.target===sheet&&sheet.close)sheet.close();});
  }
  function message(){return 'Enquiry for APS Fireworks\n'+list.map(function(id){return '- '+names[id];}).join('\n')+'\nPlease tell me what is in stock. I will collect from the shop.';}
  $$('[data-send]').forEach(function(b){b.addEventListener('click',function(){say('WhatsApp number to be added. Copy your list for now.');});});
  $$('[data-copy]').forEach(function(b){b.addEventListener('click',function(){
    if(!list.length){say('Your list is empty.');return;}
    var ok=function(){say('List copied');}, no=function(){say('Could not copy the list.');};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(message()).then(ok,no);else no();
  });});
  $$('[data-blank]').forEach(function(b){b.addEventListener('click',function(){
    var s=$(b.getAttribute('data-blank-to')||'[data-blank-status]'); if(s)s.textContent=b.getAttribute('data-blank');
  });});

  /* ----- layout B: page colour follows the chapter on screen ----- */
  var phases=$$('[data-bg]');
  if(phases.length&&'IntersectionObserver' in window){
    var po=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting)return; var s=e.target;
      doc.body.style.setProperty('--bg',s.getAttribute('data-bg'));
      doc.body.style.setProperty('--fg',s.getAttribute('data-fg'));
      doc.body.classList.toggle('is-night',s.hasAttribute('data-night'));
    });},{rootMargin:'-49% 0px -49% 0px'});
    phases.forEach(function(s){po.observe(s);});
  }

  /* ----- layout C: mark the tab for the screen in view ----- */
  var tabs=$$('[data-tab]');
  if(tabs.length&&'IntersectionObserver' in window){
    var to=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting)return; var k=e.target.getAttribute('data-screen');
      tabs.forEach(function(t){if(t.getAttribute('data-tab')===k)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current');});
      doc.body.classList.toggle('on-light',e.target.hasAttribute('data-light'));
    });},{rootMargin:'-49% 0px -49% 0px'});
    $$('[data-screen]').forEach(function(s){to.observe(s);});
  }

  /* ----- sideways shelf position (layout A) ----- */
  $$('[data-shelf]').forEach(function(sh){
    var out=$(sh.getAttribute('data-shelf')); if(!out)return;
    var kids=$$(':scope > li',sh);
    function upd(){var c=sh.scrollLeft+sh.clientWidth/2,best=0,d=1e9;kids.forEach(function(k,i){var m=Math.abs(k.offsetLeft+k.offsetWidth/2-c);if(m<d){d=m;best=i;}});out.textContent=(best+1)+' of '+kids.length;}
    sh.addEventListener('scroll',upd,{passive:true}); upd();
  });
  draw();
})();
