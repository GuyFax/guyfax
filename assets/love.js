/* floating hearts, tap bursts and scroll pop-ins */
(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const add=(el)=>document.body.appendChild(el);
if(!document.querySelector('.heart-layer')){const box=document.createElement('div');box.className='gf-hearts';box.setAttribute('aria-hidden','true');
for(let n=0;n<9;n++){const h=document.createElement('i');h.textContent='\u2665';h.style.cssText=`left:${Math.random()*96}%;font-size:${12+Math.random()*18}px;animation-duration:${9+Math.random()*9}s;animation-delay:${-Math.random()*16}s`;box.appendChild(h)}add(box)}
document.addEventListener('click',e=>{if(!e.target.closest('button,.signup-button,.profile-link'))return;for(let n=0;n<7;n++){const h=document.createElement('span');h.className='gf-burst';h.textContent='\u2665';h.style.cssText=`left:${e.clientX-8}px;top:${e.clientY-10}px;--x:${(Math.random()-.5)*120}px;--y:${-30-Math.random()*80}px`;add(h);setTimeout(()=>h.remove(),850)}});
if('IntersectionObserver'in window){const seen=new IntersectionObserver(list=>list.forEach(x=>{if(x.isIntersecting){x.target.classList.add('gf-in');seen.unobserve(x.target);setTimeout(()=>x.target.classList.remove('gf-pop','gf-in'),900)}}),{threshold:.08});
document.querySelectorAll('.steps li,.review-format-grid>div,section.panel,.deck-shell').forEach(el=>{el.classList.add('gf-pop');seen.observe(el)})}
})();
