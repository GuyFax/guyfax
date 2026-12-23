/* floating hearts, tap bursts and scroll pop-ins */
(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const add=(el)=>document.body.appendChild(el);
if(!document.querySelector('.heart-layer')){const box=document.createElement('div');box.className='gf-hearts';box.setAttribute('aria-hidden','true');
for(let n=0;n<9;n++){const h=document.createElement('i');h.textContent='\u2665';h.style.cssText=`left:${Math.random()*96}%;font-size:${12+Math.random()*18}px;animation-duration:${9+Math.random()*9}s;animation-delay:${-Math.random()*16}s`;box.appendChild(h)}add(box)}
document.addEventListener('click',e=>{if(!e.target.closest('button,.signup-button,.profile-link'))return;for(let n=0;n<7;n++){const h=document.createElement('span');h.className='gf-burst';h.textContent='\u2665';h.style.cssText=`left:${e.clientX-8}px;top:${e.clientY-10}px;--x:${(Math.random()-.5)*120}px;--y:${-30-Math.random()*80}px`;add(h);setTimeout(()=>h.remove(),850)}});
if('IntersectionObserver'in window){const seen=new IntersectionObserver(list=>list.forEach(x=>{if(x.isIntersecting){x.target.classList.add('gf-in');seen.unobserve(x.target);setTimeout(()=>x.target.classList.remove('gf-pop','gf-in'),900)}}),{threshold:.08});
document.querySelectorAll('.steps li,.review-format-grid>div,section.panel,.deck-shell,main section>h2,.report,.content,.card:not(body.gf-setup .card)').forEach(el=>{el.classList.add('gf-pop');seen.observe(el)})}
})();

/* swipe marks and match celebration */
window.gfMark=(yes)=>{const m=document.createElement('div');m.className='gf-mark '+(yes?'yes':'no');m.setAttribute('role','status');m.setAttribute('aria-label',yes?'Liked':'Passed');m.textContent=yes?'\u2713':'\u2715';document.body.appendChild(m);setTimeout(()=>m.remove(),750)};
window.gfMatch=(name)=>{document.querySelector('.gf-match')?.remove();const o=document.createElement('div');o.className='gf-match';o.setAttribute('role','dialog');o.setAttribute('aria-label',"It's a match");
const h=document.createElement('h2');h.textContent="It's a match!";const p=document.createElement('p');p.textContent=name?'You and '+name+' like each other.':'You like each other.';const b=document.createElement('button');b.type='button';b.textContent='Keep swiping';b.onclick=()=>o.remove();o.append(h,p,b);
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const colors=['#ffffff','#f3c6d3','#e88aa5'];for(let n=0;n<90;n++){const c=document.createElement('i');c.textContent='\u2665';c.setAttribute('aria-hidden','true');c.style.cssText=`left:${Math.random()*100}%;color:${colors[n%colors.length]};font-size:${10+Math.random()*24}px;animation-duration:${2+Math.random()*2.5}s;animation-delay:${Math.random()*1.5}s;--dx:${(Math.random()-.5)*160}px;--r:${(Math.random()-.5)*720}deg`;o.appendChild(c)}}
document.body.appendChild(o);b.focus()};
/* tappable choices instead of dropdowns on profile setup */
if(document.querySelector('body.gf-setup')){document.querySelectorAll('#profile select').forEach(sel=>{const box=document.createElement('div');box.className='gf-choices';const paint=()=>{box.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.v===sel.value));b.disabled=sel.disabled})};
[...sel.options].filter(x=>x.value).forEach(x=>{const b=document.createElement('button');b.type='button';b.dataset.v=x.value;b.textContent=x.textContent;b.onclick=()=>{sel.value=x.value;sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));paint()};box.appendChild(b)});
sel.classList.add('gf-hidden-select');sel.tabIndex=-1;sel.after(box);paint();new MutationObserver(paint).observe(sel,{attributes:true});const step=sel.closest('.step');if(step)new MutationObserver(paint).observe(step,{attributes:true,attributeFilter:['hidden']});sel.addEventListener('change',paint)})}

/* full profile you can scroll, opened from a swipe card */
window.gfProfile=(p,photos,like,pass)=>{const mk=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x)n.textContent=x;return n};
const o=mk('div','gf-sheet'),scroll=mk('div','gf-sheet-scroll'),bar=mk('div','gf-sheet-bar'),back=document.activeElement;o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',(p.name||'Member')+' profile');
const close=()=>{o.remove();document.documentElement.style.overflow='';document.removeEventListener('keydown',esc);back&&back.focus&&back.focus()};const esc=e=>{if(e.key==='Escape')close()};
const x=mk('button','gf-sheet-close','\u2193');x.type='button';x.setAttribute('aria-label','Close profile');x.onclick=close;
const good=(photos||[]).filter(Boolean),photo=(u,i)=>{const m=mk('img','gf-sheet-photo');m.src=u;m.alt='Photo '+(i+1)+' of '+(p.name||'member');return m};
scroll.append(good.length?photo(good[0],0):mk('div','gf-sheet-empty','No photos yet.'));
scroll.append(mk('h2','',(p.name||'Member')+(p.age?', '+p.age:'')));
const block=(title,body)=>{const b=mk('section','gf-sheet-block');b.append(mk('h3','',title),body);scroll.append(b)};
if(p.bio)block('About me',mk('p','',p.bio));
if(good[1])scroll.append(photo(good[1],1));
if(p.gender)block('Gender',mk('p','',p.gender.charAt(0).toUpperCase()+p.gender.slice(1)));
const wants=(Array.isArray(p.looking_for)?p.looking_for:[]).filter(v=>v!=='prefer_not_to_answer');if(wants.length){const t=mk('div','tags');wants.forEach(v=>t.append(mk('span','tag',v)));block('Looking for',t)}
good.slice(2).forEach((u,i)=>scroll.append(photo(u,i+2)));
[['\u2715','gf-no','Pass',pass],['\u2713','gf-yes','Like',like]].forEach(([t,c,l,fn])=>{const b=mk('button',c,t);b.type='button';b.setAttribute('aria-label',l);b.onclick=()=>{close();fn&&fn()};bar.append(b)});
o.append(x,scroll,bar);document.body.appendChild(o);document.documentElement.style.overflow='hidden';document.addEventListener('keydown',esc);x.focus()};
