const menu = document.querySelector('.menu-toggle');
if(menu) menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));document.querySelector('#nav').classList.toggle('open',!open)});
const gallery=document.querySelector('.gallery');
if(gallery){
 const tiles=Array.from(gallery.querySelectorAll('.work-tile'));
 // Same column ordering as the source design at each breakpoint.
 const mq=matchMedia('(max-width:809px)'), mid=matchMedia('(max-width:1199px)');
 function layout(){
  const columns=mq.matches?[[0,2,4,1,3,5]]:mid.matches?[[0,4,3],[2,1,5]]:[[0,1],[2,3],[4,5]];
  if(tiles.length>6){for(let i=6;i<tiles.length;i++)columns[i%columns.length].push(i)}
  gallery.replaceChildren(...columns.map(indices=>{const c=document.createElement('div');c.className='work-column';indices.forEach(i=>{if(tiles[i])c.append(tiles[i])});return c}));
 }
 layout();mq.addEventListener('change',layout);mid.addEventListener('change',layout);
 const d=document.querySelector('.lightbox'), img=d.querySelector('img'), caption=d.querySelector('p');
 tiles.forEach(tile=>tile.addEventListener('click',()=>{img.src=tile.dataset.image;img.alt=tile.dataset.title;caption.textContent=tile.dataset.title+(tile.dataset.description?'\n'+tile.dataset.description:'');d.showModal()}));
 d.querySelector('.close-lightbox').addEventListener('click',()=>d.close());
 d.addEventListener('click',e=>{if(e.target===d)d.close()});
}
