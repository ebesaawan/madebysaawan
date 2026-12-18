const menu = document.querySelector('.menu-toggle');
if(menu) menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));document.querySelector('#nav').classList.toggle('open',!open)});
const gallery=document.querySelector('.gallery');
if(gallery){
 const tiles=Array.from(gallery.querySelectorAll('.work-tile'));
 // Measure actual content heights; dense grid placement fills the shortest available column.
 const rowUnit=2, gutter=16;
 let layoutFrame=0;
 function layout(){
  layoutFrame=0;
  tiles.forEach(tile=>{
   // Use the untransformed layout height, even while a tile is hovered.
   const height=parseFloat(getComputedStyle(tile).height)||tile.offsetHeight;
   const span=Math.max(1,Math.ceil((height+gutter)/rowUnit));
   const value='span '+span;
   if(tile.style.gridRowEnd!==value)tile.style.gridRowEnd=value;
  });
  gallery.classList.add('masonry-ready');
 }
 function scheduleLayout(){if(!layoutFrame)layoutFrame=requestAnimationFrame(layout)}
 layout();
 if('ResizeObserver' in window){
  const observer=new ResizeObserver(scheduleLayout);
  tiles.forEach(tile=>observer.observe(tile));
 }
 tiles.forEach(tile=>tile.querySelector('img').addEventListener('load',scheduleLayout));
 window.addEventListener('resize',scheduleLayout,{passive:true});
 const d=document.querySelector('.lightbox'), img=d.querySelector('img'), caption=d.querySelector('p');
 tiles.forEach(tile=>tile.addEventListener('click',()=>{img.src=tile.dataset.image;img.alt=tile.dataset.title;caption.textContent=tile.dataset.title+(tile.dataset.description?'\n'+tile.dataset.description:'');d.showModal()}));
 d.querySelector('.close-lightbox').addEventListener('click',()=>d.close());
 d.addEventListener('click',e=>{if(e.target===d)d.close()});
}

/* Scroll-linked desktop header. Fixed-distance progress follows the user's
   scroll, with a short time-based smoothing filter for fast scrolls. */
(function scrollHeader(){
  const header=document.querySelector('.site-header');
  if(!header)return;
  const nav=header.querySelector('nav');
  if(!nav)return;
  const desktop=matchMedia('(min-width:810px)');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const distance=220;
  let progress=0, target=0, frame=0, last=0;
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  function draw(p){
    const w=document.documentElement.clientWidth;
    const margin=Math.max(32,w*.05);
    const navWidth=nav.offsetWidth;
    const navHeight=nav.offsetHeight;
    const scale=mix(1,.76,p);
    header.style.setProperty('--logo-x',mix((w-200)/2,margin,p)+'px');
    header.style.setProperty('--logo-y',mix(100,(60-37*.76)/2,p)+'px');
    header.style.setProperty('--logo-scale',String(scale));
    header.style.setProperty('--nav-x',mix((w-navWidth)/2,w-margin-navWidth,p)+'px');
    header.style.setProperty('--nav-y',mix(205,(60-navHeight)/2,p)+'px');
    header.style.setProperty('--header-glass',String(clamp((p-.5)*2,0,1)));
  }
  function getTarget(){return clamp(window.scrollY/distance,0,1)}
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
    target=getTarget();
    if(!frame)frame=requestAnimationFrame(tick);
  }
  function onResize(){
    if(frame){cancelAnimationFrame(frame);frame=0}
    last=0;
    header.classList.toggle('scroll-header',desktop.matches);
    if(!desktop.matches)return;
    target=getTarget();
    progress=reduced.matches?(target>=.5?1:0):target;
    draw(progress);
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onResize,{passive:true});
  desktop.addEventListener('change',onResize);
  reduced.addEventListener('change',onResize);
  if(document.fonts)document.fonts.ready.then(onResize);
  onResize();
})();
