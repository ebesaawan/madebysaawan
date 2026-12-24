/* Mark same-tab menu navigation before the destination document loads.
   The logo stays static while the menu and destination content reveal. */
document.querySelectorAll('.site-header nav a[href]').forEach(link=>{
 link.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||
     event.shiftKey||event.altKey||(link.target&&link.target!=='_self'))return;
  if(new URL(link.href).origin!==location.origin)return;
  try{sessionStorage.setItem('madebysaawan-nav-target',link.href)}catch(e){}
 });
});
/* Exit other Thoughts first, then carry the selected date and title to the article heading. */
const thoughtsList=document.querySelector('.thoughts');
if(thoughtsList){
 const entries=Array.from(thoughtsList.querySelectorAll('a.thought[href]'));
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let pending=null, selected=null, floating=null;
 let exits=[];
 function revealArticle(destination){
  try{sessionStorage.setItem('madebysaawan-nav-target',destination)}catch(e){}
  location.assign(destination);
 }
 function carryHeading(entry,duration){
  const header=document.querySelector('.site-header');
  const source=[entry.querySelector('time'),entry.querySelector('h2')];
  if(!header||source.some(node=>!node))return [];
  // Use the real article heading layout, including the mobile back-arrow gap,
  // rather than assuming equal listing and detail widths or font sizes.
  const probe=document.createElement('main');
  probe.className='essay thought-heading-probe';
  probe.setAttribute('aria-hidden','true');
  // The Thoughts listing and article share the same responsive header height.
  probe.style.top=header.offsetHeight+'px';
  const heading=document.createElement('div');
  heading.className='essay-head';
  const back=document.createElement('span');
  back.className='back';
  const date=document.createElement('time');
  const title=document.createElement('h1');
  date.textContent=source[0].textContent;
  title.textContent=source[1].textContent;
  heading.append(back,date,title);
  probe.append(heading);
  document.body.append(probe);
  floating=document.createElement('div');
  floating.className='thought-heading-flight';
  floating.setAttribute('aria-hidden','true');
  document.body.append(floating);
  const animations=source.map((node,i)=>{
   const target=[date,title][i];
   const from=node.getBoundingClientRect(),to=target.getBoundingClientRect();
   const a=getComputedStyle(node),b=getComputedStyle(target);
   const scale=from.width/(node.offsetWidth||from.width||1);
   const clone=document.createElement('span');
   clone.textContent=node.textContent;
   Object.assign(clone.style,{
    position:'fixed',display:'block',margin:'0',padding:'0',
    fontFamily:b.fontFamily,fontWeight:b.fontWeight,fontStyle:b.fontStyle,
    color:b.color,textAlign:b.textAlign,overflowWrap:b.overflowWrap
   });
   floating.append(clone);
   const px=(value,factor=1)=>parseFloat(value)*factor+'px';
   const initial={
    left:from.left+'px',top:from.top+'px',width:from.width+'px',
    fontSize:px(a.fontSize,scale),lineHeight:px(a.lineHeight,scale),
    letterSpacing:px(a.letterSpacing==='normal'?'0':a.letterSpacing,scale),
    opacity:1
   };
   const final={
    left:to.left+'px',top:(to.top+window.scrollY)+'px',width:to.width+'px',
    fontSize:b.fontSize,lineHeight:b.lineHeight,
    letterSpacing:b.letterSpacing==='normal'?'0px':b.letterSpacing,opacity:1
   };
   Object.assign(clone.style,initial);
   return clone.animate([initial,final],{duration,easing:'cubic-bezier(.2,.75,.2,1)',fill:'forwards'});
  });
  probe.remove();
  return animations;
 }
 entries.forEach(entry=>entry.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||
     event.shiftKey||event.altKey||(entry.target&&entry.target!=='_self'))return;
  if(new URL(entry.href).origin!==location.origin)return;
  if(pending){event.preventDefault();return}
  if(reduced.matches)return;
  event.preventDefault();
  const destination=entry.href;
  pending=destination;
  thoughtsList.classList.add('intro-finished');
  if(!entry.animate){revealArticle(destination);return}
  selected=entry;
  const others=entries.filter(item=>item!==entry).reverse();
  // Phase one: finish every other entry's exit before moving the selected heading.
  exits=others.map((item,i)=>item.animate([
   {opacity:1,translate:'0 0',filter:'blur(0px)'},
   {opacity:0,translate:'0 24px',filter:'blur(4px)'}
  ],{duration:260,delay:Math.min(i,6)*65,easing:'cubic-bezier(.7,0,.84,0)',fill:'forwards'}));
  Promise.allSettled(exits.map(animation=>animation.finished)).then(()=>{
   if(pending!==destination)return;
   // Phase two: measure the selected entry now that the list is visually clear.
   const headingAnimations=carryHeading(entry,440);
   if(headingAnimations.length)entry.classList.add('is-opening');
   const moving=[...headingAnimations,entry.animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'})];
   exits.push(...moving);
   return Promise.allSettled(moving.map(animation=>animation.finished)).then(()=>{
    if(pending===destination)revealArticle(destination);
   });
  });
 }));
 window.addEventListener('pagehide',()=>{pending=null});
 window.addEventListener('pageshow',event=>{
  if(!event.persisted)return;
  pending=null;
  exits.forEach(animation=>animation.cancel());
  exits=[];
  if(floating)floating.remove();
  if(selected)selected.classList.remove('is-opening');
  floating=selected=null;
 });
}

/* Anticipation and exit on the article back arrow, at every breakpoint. */
const articleBack=document.querySelector('.essay .back');
if(articleBack){
 const icon=articleBack.querySelector('img');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let exitAnimation=null;
 articleBack.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||
     event.shiftKey||event.altKey||(articleBack.target&&articleBack.target!=='_self'))return;
  if(exitAnimation){event.preventDefault();return}
  const destination=articleBack.href;
  // Treat the article back arrow like same-tab navigation to Thoughts.
  // The destination's boot script reveals the list without replaying the logo.
  const markDestination=()=>{
   try{sessionStorage.setItem('madebysaawan-nav-target',destination)}catch(e){}
  };
  if(reduced.matches||!icon||!icon.animate){markDestination();return}
  event.preventDefault();
  // Stop the hover bounce so it cannot compete with the exit motion.
  icon.style.animation='none';
  const animation=icon.animate([
   {transform:'translateX(0)',opacity:1,offset:0,easing:'cubic-bezier(.2,.7,.3,1)'},
   {transform:'translateX(12px)',opacity:1,offset:.32,easing:'cubic-bezier(.5,0,.8,.45)'},
   {transform:'translateX(-20px)',opacity:1,offset:.58,easing:'cubic-bezier(.25,.6,.4,1)'},
   {transform:'translateX(-144px)',opacity:0,offset:1}
  ],{duration:380,fill:'forwards'});
  exitAnimation=animation;
  const navigate=()=>{if(exitAnimation===animation){markDestination();location.assign(destination)}};
  animation.finished.then(navigate,navigate);
 });
 // A browser Back/Forward cache restore must not leave the arrow hidden.
 window.addEventListener('pageshow',event=>{
  if(!event.persisted||!exitAnimation)return;
  const animation=exitAnimation;
  exitAnimation=null;
  animation.cancel();
  icon.style.removeProperty('animation');
 });
}

const menu = document.querySelector('.menu-toggle');
if(menu){
 const nav=document.querySelector('#nav');
 const phone=matchMedia('(max-width:599px), (orientation:landscape) and (max-height:520px) and (max-width:1199px) and (pointer:coarse)');
 const compact=matchMedia('(max-width:699px), (orientation:landscape) and (max-height:520px) and (max-width:1199px) and (pointer:coarse)');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const header=menu.closest('.site-header');
 const page=document.querySelector('main');
 let closeTimer=0;
 function updatePageLock(locked){
  document.documentElement.classList.toggle('phone-nav-open',locked);
  if(page)page.inert=locked;
 }
 function setMenu(open,immediate=false){
  const wasOpen=nav.classList.contains('open')||nav.classList.contains('menu-closing');
  clearTimeout(closeTimer);
  open=open&&compact.matches;
  const closing=!open&&wasOpen&&!immediate&&compact.matches&&!reduced.matches;
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Close menu':'Open menu');
  nav.classList.toggle('open',open);
  nav.classList.toggle('menu-closing',closing);
  nav.inert=compact.matches&&!open;
  // Keep the white overlay and scroll lock until the reverse stagger finishes.
  updatePageLock((open||closing)&&phone.matches);
  if(closing){
   // 440ms reveal duration + two 65ms stagger steps (with a frame of slack).
   closeTimer=setTimeout(()=>{
    nav.classList.remove('menu-closing');
    updatePageLock(false);
   },590);
  }
 }
 menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
 phone.addEventListener('change',()=>setMenu(false,true));
 compact.addEventListener('change',()=>setMenu(false,true));
 reduced.addEventListener('change',()=>{if(nav.classList.contains('menu-closing'))setMenu(false,true)});
 header.addEventListener('click',event=>{
  if(phone.matches&&event.target.closest('a')&&menu.getAttribute('aria-expanded')==='true')setMenu(false);
 });
 document.addEventListener('keydown',event=>{
  if(!phone.matches||menu.getAttribute('aria-expanded')!=='true')return;
  if(event.key==='Escape'){event.preventDefault();setMenu(false);menu.focus();return}
  if(event.key==='Tab'){
   const items=Array.from(header.querySelectorAll('a[href],button:not([disabled])'));
   const first=items[0],last=items[items.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
  }
 });
 window.addEventListener('pageshow',event=>{if(event.persisted)setMenu(false,true)});
 setMenu(false,true);
}
const gallery=document.querySelector('.gallery');
if(gallery){
 // Keep project and category actions as siblings, never nested interactive controls.
 const tiles=Array.from(gallery.querySelectorAll('a.work-tile')).map(link=>{
  const tile=document.createElement('div');
  tile.className=link.className;
  tile.dataset.project=link.dataset.project;
  link.before(tile);
  link.className='work-project-link';
  tile.append(link);
  const overlay=link.querySelector('.overlay');
  const labels=Array.from(overlay?.querySelectorAll('.work-category')||[]);
  if(overlay)tile.append(overlay);
  labels.forEach(label=>{
   const category=label.textContent.trim();
   const button=document.createElement('button');
   button.type='button';
   button.className='work-category';
   button.textContent=category;
   button.dataset.category=category;
   button.setAttribute('aria-label','Filter work by '+category);
   label.replaceWith(button);
  });
  return tile;
 });
 const projectLink=tile=>tile.querySelector('.work-project-link');
 const categoryButtons=tile=>Array.from(tile.querySelectorAll('button.work-category'));
 const tileCategories=tile=>categoryButtons(tile).map(button=>button.dataset.category.toLowerCase());
 const categories=new Map(tiles.flatMap(tile=>categoryButtons(tile).map(button=>[button.dataset.category.toLowerCase(),button.dataset.category])));
 const filterBar=document.createElement('div');
 filterBar.className='work-filter';
 filterBar.hidden=true;
 const filterTitle=document.createElement('h1');
 filterTitle.className='work-filter-title';
 filterTitle.setAttribute('aria-live','polite');
 const showAll=document.createElement('button');
 showAll.type='button';
 showAll.className='work-filter-clear';
 showAll.textContent='Show all';
 filterBar.append(filterTitle,showAll);
 gallery.before(filterBar);
 let category='';
 let selectedTile=tiles[0]||null;
 let swipeUntil=0;
 function currentCategory(){
  return categories.get((new URL(location.href).searchParams.get('category')||'').trim().toLowerCase())||'';
 }
 function categoryURL(url,value){
  const next=new URL(url);
  if(value)next.searchParams.set('category',value);
  else next.searchParams.delete('category');
  return next.href;
 }
 function applyCategory(){
  category=currentCategory();
  filterBar.hidden=!category;
  filterTitle.textContent=category;
  gallery.setAttribute('aria-label',category?'Selected work — '+category:'Selected work');
  tiles.forEach(tile=>{
   tile.hidden=!!category&&!tileCategories(tile).includes(category.toLowerCase());
   categoryButtons(tile).forEach(button=>button.setAttribute('aria-pressed',String(!!category&&button.dataset.category.toLowerCase()===category.toLowerCase())));
  });
  layout();
 }
 // Filter changes are a two-phase transition, with the same easing and
 // stagger as the Thoughts exit and the normal gallery entrance.
 let categoryMotion=null;
 const visibleTiles=()=>tiles.filter(tile=>!tile.hidden&&tile.dataset.slot!=='off');
 function stopCategoryMotion(){
  if(!categoryMotion)return;
  const motion=categoryMotion;
  categoryMotion=null;
  motion.animations.forEach(animation=>animation.cancel());
  gallery.removeAttribute('aria-busy');
  filterBar.removeAttribute('aria-busy');
 }
 function focusCategory(){
  if(category)showAll.focus({preventScroll:true});
  else if(selectedTile)projectLink(selectedTile).focus({preventScroll:true});
 }
 function commitCategory(value){
  history.pushState(null,'',categoryURL(home,value));
  applyCategory();
  window.scrollTo(0,0);
 }
 async function chooseCategory(value){
  if(value===category||categoryMotion||slideMotion)return;
  gallery.classList.add('intro-finished');
  if(reduceMotion.matches||!gallery.animate){
   commitCategory(value);
   focusCategory();
   return;
  }
  const motion={animations:[]};
  categoryMotion=motion;
  gallery.setAttribute('aria-busy','true');
  filterBar.setAttribute('aria-busy','true');
  try{
   // Reverse the existing grid first, then swap the filter and layout.
   const leaving=visibleTiles().reverse();
   if(!filterBar.hidden)leaving.push(filterBar);
   motion.animations=leaving.map((node,i)=>node.animate([
    {opacity:1,translate:'0 0',filter:'blur(0px)'},
    {opacity:0,translate:'0 24px',filter:'blur(4px)'}
   ],{duration:260,delay:Math.min(i,6)*65,easing:'cubic-bezier(.7,0,.84,0)',fill:'both'}));
   await Promise.allSettled(motion.animations.map(animation=>animation.finished));
   if(categoryMotion!==motion)return;
   commitCategory(value);
   motion.animations.forEach(animation=>animation.cancel());
   // The filter heading and Show all reveal together, followed by the
   // visible projects in gallery order, without replaying the site header.
   const entering=visibleTiles();
   if(!filterBar.hidden)entering.unshift(filterBar);
   motion.animations=entering.map((node,i)=>node.animate([
    {opacity:0,translate:'0 24px',filter:'blur(4px)'},
    {opacity:1,translate:'0 0',filter:'blur(0px)'}
   ],{duration:440,delay:Math.min(i,6)*65,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'}));
   await Promise.allSettled(motion.animations.map(animation=>animation.finished));
  }finally{
   if(categoryMotion===motion){
    stopCategoryMotion();
    focusCategory();
   }
  }
 }
 // Carousel positions form a continuous horizontal track, including two
 // offscreen entry/exit positions. Never animate an incoming card from center.
 let slideMotion=null;
 function slotsFor(selected){
  const available=tiles.filter(tile=>!tile.hidden);
  const i=available.indexOf(selected);
  const prev=i>0?available[i-1]:null;
  const next=i>=0&&i<available.length-1?available[i+1]:null;
  return new Map(tiles.map(tile=>[tile,tile===selected?'active':tile===prev?'prev':tile===next?'next':'off']));
 }
 function applySlots(slots){
  gallery.classList.add('carousel-ready');
  tiles.forEach(tile=>{
   const slot=slots.get(tile);
   tile.dataset.slot=slot;
   tile.inert=slot==='off'||tile.hidden;
   const link=projectLink(tile);
   const label=link.querySelector('img').alt;
   link.setAttribute('aria-label',slot==='active'?label:'Show '+label);
   if(slot==='active')link.setAttribute('aria-haspopup','dialog');
   else link.removeAttribute('aria-haspopup');
  });
 }
 function finishSlide(focus=false){
  if(!slideMotion)return;
  const motion=slideMotion;
  slideMotion=null;
  clearTimeout(motion.timer);
  gallery.classList.add('track-preparing');
  applySlots(slotsFor(selectedTile));
  gallery.classList.remove('track-moving');
  void gallery.offsetWidth;
  gallery.classList.remove('track-preparing');
  if(focus&&motion.focus&&selectedTile)projectLink(selectedTile).focus({preventScroll:true});
 }
 function layout(){
  finishSlide();
  const available=tiles.filter(tile=>!tile.hidden);
  if(!available.includes(selectedTile))selectedTile=available[0]||null;
  gallery.classList.add('track-preparing');
  applySlots(slotsFor(selectedTile));
  void gallery.offsetWidth;
  gallery.classList.remove('track-preparing');
 }
 function selectSlide(tile,focus=false,direction=0){
  if(!tile||tile.hidden||tile===selectedTile||categoryMotion||slideMotion)return;
  gallery.classList.add('intro-finished');
  if(!direction)direction=tile.dataset.slot==='prev'?-1:1;
  const oldSlots=slotsFor(selectedTile),newSlots=slotsFor(tile);
  selectedTile=tile;
  if(reduceMotion.matches){
   layout();
   if(focus)projectLink(tile).focus({preventScroll:true});
   return;
  }
  const entering=direction>0?'far-next':'far-prev';
  const leaving=direction>0?'far-prev':'far-next';
  const motion={focus,timer:0};
  slideMotion=motion;
  gallery.classList.add('track-preparing','track-moving');
  const departing=[];
  tiles.forEach(t=>{
   const old=oldSlots.get(t),next=newSlots.get(t);
   if(old==='off'&&next!=='off'){
    t.dataset.slot=entering;
   }else if(old!=='off'&&next==='off'){
    departing.push(t);
   }
  });
  void gallery.offsetWidth;
  gallery.classList.remove('track-preparing');
  void gallery.offsetWidth;
  applySlots(newSlots);
  departing.forEach(t=>{t.dataset.slot=leaving});
  motion.timer=setTimeout(()=>finishSlide(true),420);
 }
 function stepSlide(delta,focus=false){
  const list=tiles.filter(tile=>!tile.hidden);
  if(list.length<2||slideMotion)return;
  const index=list.indexOf(selectedTile)+delta;
  if(index<0||index>=list.length)return;
  selectSlide(list[index],focus,delta);
 }
 gallery.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
   event.preventDefault();stepSlide(event.key==='ArrowLeft'?-1:1,true);
  }
 });
 let touchStart=null;
 gallery.addEventListener('touchstart',event=>{
  if(event.touches.length===1)touchStart={x:event.touches[0].clientX,y:event.touches[0].clientY};
 },{passive:true});
 gallery.addEventListener('touchend',event=>{
  if(!touchStart)return;
  const t=event.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;
  touchStart=null;
  if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.3){swipeUntil=performance.now()+350;stepSlide(dx<0?1:-1)}
 },{passive:true});
 gallery.addEventListener('touchcancel',()=>{touchStart=null},{passive:true});
 let lastWheel=0;
 gallery.addEventListener('wheel',event=>{
  if(Math.abs(event.deltaX)<Math.abs(event.deltaY)||Math.abs(event.deltaX)<8)return;
  event.preventDefault();
  if(performance.now()-lastWheel<450)return;
  lastWheel=performance.now();stepSlide(event.deltaX>0?1:-1);
 },{passive:false});
 // Match the color of the artwork's edge, without cropping the image.
 tiles.forEach(tile=>{
  const img=tile.querySelector('img');
  function background(){
   try{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,0,0,1,1,0,0,1,1);
    const [r,g,b,a]=ctx.getImageData(0,0,1,1).data;
    if(a>240)tile.style.setProperty('--art-bg','rgb('+r+','+g+','+b+')');
   }catch(e){}
  }
  if(img.complete&&img.naturalWidth)background();
  else img.addEventListener('load',background,{once:true});
 });
 layout();
 // Pin relative asset and navigation URLs to the document that was loaded.
 // Otherwise pushState to a nested project URL would change their resolution.
 const base=document.createElement('base');
 base.href=document.baseURI;
 document.head.prepend(base);
 const d=document.querySelector('.project-dialog');
 const content=d.querySelector('.project-content');
 const scroll=d.querySelector('.project-scroll');
 const close=d.querySelector('.project-close');
 const home=new URL(gallery.dataset.home,base.href).href;
 const routes=new Map(tiles.map(tile=>[new URL(projectLink(tile).href).pathname.replace(/\/$/,''),tile]));
 let active=null, closing=false, exitTimer=0, entryFrame=0, closeTapAnimation=null;
 function stopCloseTap(){
  if(!closeTapAnimation)return;
  const animation=closeTapAnimation;
  closeTapAnimation=null;
  animation.cancel();
 }
 const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)');
 const routeTile=()=>routes.get(location.pathname.replace(/\/index\.html$/,'/').replace(/\/$/,''))||null;
 function finishClose(){
  if(routeTile())return;
  clearTimeout(exitTimer);
  exitTimer=0;
  closing=false;
  if(d.open)d.close();
  document.documentElement.classList.remove('project-open');
  document.title='Work | Made by Saawan';
  if(active&&!active.hidden)projectLink(active).focus({preventScroll:true});
  active=null;
 }
 function syncProject(){
  stopCloseTap();
  clearTimeout(exitTimer);
  cancelAnimationFrame(entryFrame);
  exitTimer=entryFrame=0;
  const tile=routeTile();
  if(!tile){
   if(!d.open){finishClose();return}
   closing=true;
   d.classList.remove('is-visible');
   if(reduceMotion.matches)finishClose();
   else exitTimer=setTimeout(finishClose,300);
   return;
  }
  closing=false;
  if(!tile.hidden){selectedTile=tile;layout()}
  const changed=active!==tile||!d.open;
  if(changed){
   const template=document.getElementById('project-'+tile.dataset.project);
   if(!template)return;
   content.replaceChildren(template.content.cloneNode(true));
   // Square artworks use the Figma landscape frame without cropping the artwork.
   // Other proportions remain natural, including portrait and case-study images.
   content.querySelectorAll('.project-body img').forEach(img=>{
    function frameArtwork(){
     if(!img.naturalHeight||Math.abs(img.naturalWidth/img.naturalHeight-1)>.04)return;
     try{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(img,0,0,1,1,0,0,1,1);
      const [r,g,b,a]=ctx.getImageData(0,0,1,1).data;
      if(a>240){
       img.style.setProperty('--project-art-bg','rgb('+r+','+g+','+b+')');
       img.classList.add('project-square-art');
      }
     }catch(e){}
    }
    if(img.complete&&img.naturalWidth)frameArtwork();
    else img.addEventListener('load',frameArtwork,{once:true});
   });
   active=tile;
   document.title=content.querySelector('h1').textContent+' | Made by Saawan';
  }
  // Preserve the revealed gallery when the overlay is opened and dismissed.
  gallery.classList.add('intro-finished');
  document.documentElement.classList.add('project-open');
  if(!d.open){
   d.classList.remove('is-visible');
   d.showModal();
   // Establish the offscreen starting position before moving the panel.
   void d.offsetHeight;
   entryFrame=requestAnimationFrame(()=>d.classList.add('is-visible'));
  }else d.classList.add('is-visible');
  if(changed){
   scroll.scrollTop=0;
   content.querySelector('h1').focus({preventScroll:true});
  }
 }
 d.addEventListener('transitionend',event=>{
  if(event.target===d&&event.propertyName==='transform'&&closing&&!routeTile())finishClose();
 });
 function dismissProject(){
  if(closing||!d.open)return;
  stopCloseTap();
  // A click from the gallery added a history entry. Back restores that entry;
  // a shared or directly visited link instead returns to the work listing.
  if(history.state?.workOverlay===true){
   closing=true;
   history.back();
  }else{
   history.replaceState(null,'',categoryURL(home,category));
   syncProject();
  }
 }
 tiles.forEach(tile=>{
  const link=projectLink(tile);
  link.addEventListener('click',event=>{
   if(categoryMotion||slideMotion){event.preventDefault();return}
   if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   event.preventDefault();
   if(performance.now()<swipeUntil)return;
   if(tile!==selectedTile){selectSlide(tile,true);return}
   history.pushState({workOverlay:true},'',categoryURL(link.href,category));
   syncProject();
  });
  categoryButtons(tile).forEach(button=>button.addEventListener('click',()=>chooseCategory(button.dataset.category)));
 });
 showAll.addEventListener('click',()=>chooseCategory(''));
 close.addEventListener('click',event=>{
  if(closing||!d.open||closeTapAnimation)return;
  const touch=event.pointerType==='touch'||matchMedia('(hover:none), (pointer:coarse), (max-width:699px)').matches;
  const icon=close.querySelector('img');
  if(!touch||reduceMotion.matches||!icon?.animate){dismissProject();return}
  // Match the existing desktop icon bounce on touch, then dismiss the modal.
  const bounce=icon.animate([
   {transform:'scale(1)',offset:0,easing:'cubic-bezier(.35,0,.25,1)'},
   {transform:'scale(.82)',offset:.32,easing:'cubic-bezier(.35,0,.25,1)'},
   {transform:'scale(1.12)',offset:.68,easing:'cubic-bezier(.35,0,.25,1)'},
   {transform:'scale(1)',offset:1}
  ],{duration:400,fill:'both'});
  closeTapAnimation=bounce;
  bounce.finished.then(()=>{
   if(closeTapAnimation!==bounce)return;
   stopCloseTap();
   dismissProject();
  },()=>{});
 });
 d.addEventListener('cancel',event=>{event.preventDefault();dismissProject()});
 d.addEventListener('click',event=>{if(event.target===d)dismissProject()});
 window.addEventListener('popstate',()=>{stopCategoryMotion();applyCategory();syncProject()});
 window.addEventListener('pagehide',stopCategoryMotion);
 reduceMotion.addEventListener('change',()=>{if(reduceMotion.matches){stopCategoryMotion();finishSlide(true);if(closeTapAnimation)dismissProject()}});
 applyCategory();
 syncProject();

 // A single, non-interactive swipe hint once the visible tiles have settled.
 // Animate the individual translate property, leaving the carousel's track,
 // selection, transforms and click targets under the normal navigation logic.
 if(!category&&!d.open&&!reduceMotion.matches&&gallery.animate&&gallery.getAnimations&&CSS.supports('translate','1px 0px')&&tiles.length>1){
  let hintCancelled=false,hintTimer=0,hintAnimations=[];
  const hintEvents=new AbortController();
  function cancelHint(){
   hintCancelled=true;
   clearTimeout(hintTimer);
   hintAnimations.forEach(animation=>animation.cancel());
   hintAnimations=[];
   hintEvents.abort();
  }
  const options={capture:true,passive:true,signal:hintEvents.signal};
  ['pointerdown','touchstart','wheel','keydown'].forEach(type=>document.addEventListener(type,cancelHint,options));
  ['resize','popstate','pagehide'].forEach(type=>window.addEventListener(type,cancelHint,options));
  reduceMotion.addEventListener('change',cancelHint,{signal:hintEvents.signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelHint()},{signal:hintEvents.signal});
  requestAnimationFrame(()=>requestAnimationFrame(async()=>{
   if(hintCancelled)return;
   const visible=visibleTiles();
   const entrance=visible.flatMap(tile=>tile.getAnimations().filter(animation=>animation.animationName==='intro-content-reveal'));
   await Promise.allSettled(entrance.map(animation=>animation.finished));
   if(hintCancelled)return;
   hintTimer=setTimeout(()=>{
    if(hintCancelled||reduceMotion.matches||document.hidden||categoryMotion||slideMotion||d.open||category||!visibleTiles().some(tile=>tile.dataset.slot==='next')){cancelHint();return}
    const shift=Math.round(Math.min(52,Math.max(28,gallery.clientWidth*.055)));
    hintAnimations=visibleTiles().map(tile=>tile.animate([
     {translate:'0px 0px',offset:0,easing:'cubic-bezier(.2,.75,.25,1)'},
     {translate:`-${shift}px 0px`,offset:.45,easing:'cubic-bezier(.4,0,.2,1)'},
     {translate:'0px 0px',offset:1}
    ],{duration:900}));
    Promise.allSettled(hintAnimations.map(animation=>animation.finished)).then(cancelHint);
   },160);
  }));
 }
}

/* Direction-aware compact header. Ignore tiny reversals and iOS overscroll,
   keep the open menu visible, and always return the header at the top. */
(function compactScrollHeader(){
 const header=document.querySelector('.site-header');
 if(!header)return;
 const nav=header.querySelector('nav');
 const compact=matchMedia('(max-width:699px), (orientation:landscape) and (max-height:520px) and (max-width:1199px) and (pointer:coarse)');
 const threshold=10;
 let previous=0,travel=0,direction=0,frame=0;
 function scrollPosition(){
  const root=document.scrollingElement||document.documentElement;
  return Math.max(0,Math.min(window.scrollY,Math.max(0,root.scrollHeight-window.innerHeight)));
 }
 function show(){header.classList.remove('mobile-header-hidden')}
 function reset(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;
  previous=scrollPosition();
  travel=direction=0;
  show();
 }
 function update(){
  frame=0;
  if(!compact.matches)return;
  const current=scrollPosition();
  const delta=current-previous;
  previous=current;
  if(current<=threshold||nav?.classList.contains('open')||nav?.classList.contains('menu-closing')||document.documentElement.classList.contains('project-open')){
   travel=direction=0;
   show();
   return;
  }
  if(!delta)return;
  const nextDirection=Math.sign(delta);
  if(nextDirection!==direction){direction=nextDirection;travel=0}
  travel+=Math.abs(delta);
  if(travel>=threshold){
   header.classList.toggle('mobile-header-hidden',direction>0);
   travel=0;
  }
 }
 window.addEventListener('scroll',()=>{if(compact.matches&&!frame)frame=requestAnimationFrame(update)},{passive:true});
 compact.addEventListener('change',reset);
 window.addEventListener('pageshow',reset);
 reset();
})();

/* Scroll-linked desktop header: follow the scroll, then settle to the nearest
   complete state after a brief pause rather than freezing midway. */
(function scrollHeader(){
  const header=document.querySelector('.site-header');
  if(!header)return;
  const nav=header.querySelector('nav'), logo=header.querySelector('.logo');
  if(!nav||!logo)return;
  const compact=matchMedia('(max-width:699px), (orientation:landscape) and (max-height:520px) and (max-width:1199px) and (pointer:coarse)');
  const desktop={get matches(){return !compact.matches},addEventListener:(...args)=>compact.addEventListener(...args)};
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const distance=220, settleDelay=150;
  let progress=0, target=0, frame=0, last=0, settleTimer=0, previousY=Math.max(0,window.scrollY);
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  function draw(p){
    const w=document.documentElement.clientWidth;
    const margin=Math.max(32,w*.05);
    const navWidth=nav.offsetWidth;
    const navHeight=nav.offsetHeight;
    const logoWidth=logo.offsetWidth,logoHeight=logo.offsetHeight;
    const compactScale=152/logoWidth;
    const scale=mix(1,compactScale,p);
    // Keep the expanded layout within its reserved page space when the
    // reader stops after a short scroll, instead of covering the article.
    const expandedOffset=clamp(window.scrollY,0,distance/2);
    const sharedHeader=document.body.classList.contains('work-page')||!!document.querySelector('main.thoughts,main.essay');
    // On Work, Thoughts and individual posts, content starts at the header's bottom edge. Give the menu
    // exactly 40px below its line box and center the logo above the menu.
    const navY=sharedHeader?header.offsetHeight-40-navHeight:256;
    const logoY=sharedHeader?(navY-logoHeight)/2+10:120;
    header.style.setProperty('--logo-x',mix((w-logoWidth)/2,margin,p)+'px');
    header.style.setProperty('--logo-y',mix(logoY-expandedOffset,(60-logoHeight*compactScale)/2,p)+'px');
    header.style.setProperty('--logo-scale',String(scale));
    header.style.setProperty('--nav-x',mix((w-navWidth)/2,w-margin-navWidth,p)+'px');
    header.style.setProperty('--nav-y',mix(navY-expandedOffset,(60-navHeight)/2,p)+'px');
    header.style.setProperty('--header-glass',String(clamp((p-.5)*2,0,1)));
  }
  function getTarget(){return clamp(window.scrollY/distance,0,1)}
  function stableTarget(){return getTarget()>=.5?1:0}
  function clearSettle(){clearTimeout(settleTimer);settleTimer=0}
  function scheduleFrame(){if(!frame)frame=requestAnimationFrame(tick)}
  function tick(now){
    frame=0;
    if(!desktop.matches)return;
    const dt=last?Math.min(now-last,64):16;
    last=now;
    progress=reduced.matches?(target>=.5?1:0):mix(progress,target,1-Math.exp(-dt/75));
    if(Math.abs(progress-target)<.002)progress=target;
    draw(progress);
    if(!reduced.matches&&Math.abs(progress-target)>.001)frame=requestAnimationFrame(tick);
    else last=0;
  }
  function onScroll(){
    if(!desktop.matches)return;
    clearSettle();
    const y=Math.max(0,window.scrollY), direction=Math.sign(y-previousY);
    previousY=y;
    const raw=getTarget();
    // A resumed scroll should not move the header against the gesture
    // merely because the previous pause moved it to an endpoint.
    target=reduced.matches?stableTarget():raw===0?0:raw===1?1:direction>0?Math.max(target,raw):direction<0?Math.min(target,raw):target;
    scheduleFrame();
    if(!reduced.matches&&raw>0&&raw<1){
      settleTimer=setTimeout(()=>{
        settleTimer=0;
        if(!desktop.matches)return;
        target=stableTarget();
        scheduleFrame();
      },settleDelay);
    }
  }
  function onResize(){
    clearSettle();
    if(frame){cancelAnimationFrame(frame);frame=0}
    last=0;
    previousY=Math.max(0,window.scrollY);
    header.classList.toggle('scroll-header',desktop.matches);
    if(!desktop.matches)return;
    target=stableTarget();
    progress=target;
    draw(progress);
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onResize,{passive:true});
  desktop.addEventListener('change',onResize);
  reduced.addEventListener('change',onResize);
  window.addEventListener('pageshow',onResize);
  if(document.fonts)document.fonts.ready.then(()=>{if(desktop.matches)draw(progress)});
  onResize();
})();
