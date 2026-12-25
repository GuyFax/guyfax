/* first stop is the homepage: opening the app or a members-only link while signed out goes home, not to the login page */(()=>{try{const here=location.pathname;if(here==='/'){sessionStorage.setItem('gf-home','1');return}const out=/^\/(account|profile)\/$/.test(here)&&!location.hash&&!location.search&&!localStorage.getItem('sb-ktglswjyyydlkcfrxych-auth-token');if(!(here==='/login/'||out)||sessionStorage.getItem('gf-home'))return;const from=document.referrer?new URL(document.referrer):null;if(from&&from.origin===location.origin&&!/^\/(browse|matches|invite|waitlist|admin|profile)\//.test(from.pathname))return;sessionStorage.setItem('gf-home','1');location.replace('/')}catch(_){}})();/* contact links: footers open the contact page, others go to support */document.querySelectorAll('a[href^="mailto:guyfaxofficial@gmail.com"]').forEach(a=>{if(a.closest('footer')){a.href='/contact/';return}a.href=a.href.replace('guyfaxofficial@gmail.com','support@guyfax.net');a.textContent=a.textContent.replace('guyfaxofficial@gmail.com','support@guyfax.net')});/* floating hearts, tap bursts and scroll pop-ins */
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
window.gfMatch=(name,id)=>{document.querySelector('.gf-match')?.remove();const o=document.createElement('div');o.className='gf-match';o.setAttribute('role','dialog');o.setAttribute('aria-label',"It's a match");
const h=document.createElement('h2');h.textContent="It's a match!";const p=document.createElement('p');p.textContent=name?'You and '+name+' like each other.':'You like each other.';const b=document.createElement('button');b.type='button';b.textContent='Keep swiping';b.onclick=()=>o.remove();o.append(h,p);if(id){const a=document.createElement('a');a.className='button gf-say';a.href='/matches/?with='+encodeURIComponent(id);a.textContent='Send a message';o.appendChild(a)}o.append(b);
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const colors=['#ffffff','#f3c6d3','#e88aa5'];for(let n=0;n<90;n++){const c=document.createElement('i');c.textContent='\u2665';c.setAttribute('aria-hidden','true');c.style.cssText=`left:${Math.random()*100}%;color:${colors[n%colors.length]};font-size:${10+Math.random()*24}px;animation-duration:${2+Math.random()*2.5}s;animation-delay:${Math.random()*1.5}s;--dx:${(Math.random()-.5)*160}px;--r:${(Math.random()-.5)*720}deg`;o.appendChild(c)}}
document.body.appendChild(o);b.focus()};
/* tappable choices instead of dropdowns on profile setup */
if(document.querySelector('body.gf-setup')){document.querySelectorAll('#profile select').forEach(sel=>{const box=document.createElement('div');box.className='gf-choices';const paint=()=>{box.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.v===sel.value));b.disabled=sel.disabled})};
[...sel.options].filter(x=>x.value).forEach(x=>{const b=document.createElement('button');b.type='button';b.dataset.v=x.value;b.textContent=x.textContent;b.onclick=()=>{sel.value=x.value;sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));paint()};box.appendChild(b)});
sel.classList.add('gf-hidden-select');sel.tabIndex=-1;sel.after(box);paint();new MutationObserver(paint).observe(sel,{attributes:true});const step=sel.closest('.step');if(step)new MutationObserver(paint).observe(step,{attributes:true,attributeFilter:['hidden']});sel.addEventListener('change',paint)})}

/* full profile you can scroll, opened from a swipe card */
window.gfProfile=(p,photos,like,pass,db)=>{const mk=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x)n.textContent=x;return n};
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
if(db&&p.user_id){const spot=mk('div'),safe=mk('button','gf-safety','Block or report');safe.type='button';safe.onclick=()=>gfSafety(db,p.user_id,p.name,()=>location.reload());scroll.append(spot,safe);
db.from('profile_prompts').select('prompts').eq('user_id',p.user_id).maybeSingle().then(({data})=>{for(const[k,t]of GF_PROMPTS){const v=data?.prompts?.[k];if(typeof v==='string'&&v){const c=mk('section','gf-sheet-block');c.append(mk('h3','',t),mk('p','',v));spot.append(c)}}},()=>{})}
(like?[['\u2715','gf-no','Pass',pass],['\u2713','gf-yes','Like',like]]:[]).forEach(([t,c,l,fn])=>{const b=mk('button',c,t);b.type='button';b.setAttribute('aria-label',l);b.onclick=()=>{close();fn&&fn()};bar.append(b)});
o.append(x,scroll);if(like)o.append(bar);document.body.appendChild(o);document.documentElement.style.overflow='hidden';document.addEventListener('keydown',esc);x.focus()};

window.GF_PROMPTS=[['green_flag','My green flag is\u2026'],['perfect_date','A perfect first date is\u2026'],['looking_for_someone','I\u2019m looking for someone who\u2026'],['dealbreaker','My dealbreaker is\u2026'],['disagreements','How I handle disagreements\u2026']];
/* block and report */
window.gfSafety=(db,id,name,done)=>{const mk=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x)n.textContent=x;return n};const o=mk('div','gf-modal'),box=mk('div','gf-box');o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Block or report');
const sel=mk('select');sel.setAttribute('aria-label','Reason');['Fake profile','Harassment or threats','Inappropriate photos or messages','Scam or spam','May be under 18','Something else'].forEach(r=>sel.append(mk('option','',r)));const note=mk('textarea');note.maxLength=1000;note.placeholder='What happened? (optional)';note.setAttribute('aria-label','Details');const msg=mk('p','muted');msg.setAttribute('role','status');
const rep=mk('button','','Send report'),block=mk('button','gf-danger','Block '+(name||'this person')),no=mk('button','secondary','Close');[rep,block,no].forEach(b=>b.type='button');
rep.onclick=async()=>{rep.disabled=true;let ok=false;try{ok=!(await db.from('reports').insert({reported:id,reason:sel.value,details:note.value.trim()})).error}catch(_){}msg.textContent=ok?'Report sent. You can also block them.':'Could not send. Email support@guyfax.net.';rep.disabled=ok};
let sure=false;block.onclick=async()=>{if(!sure){sure=true;block.textContent='Tap again to block';return}const{data}=await db.auth.getUser();const{error}=await db.from('blocks').insert({blocker:data?.user?.id,blocked:id});if(error&&error.code!=='23505'){msg.textContent='Could not block. Please try again.';return}o.remove();done&&done()};
no.onclick=()=>o.remove();box.append(mk('h2','','Block or report'),sel,note,rep,block,no,msg);o.append(box);document.body.appendChild(o);sel.focus()};
/* rotating slogans */
(()=>{const el=document.getElementById('gf-slogan');if(!el||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const list=['Know the flags before the first date.','Swipe smart. Date safe.','Where nice guys get noticed.'];let i=0;setInterval(()=>{i=(i+1)%list.length;el.textContent=list[i];el.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],450)},3500)})();

/* bottom tabs */
(()=>{const path=location.pathname;if(!/^\/(browse|matches|profile|account)\//.test(path)||document.querySelector('.gf-tabs'))return;const nav=document.createElement('nav');nav.className='gf-tabs';nav.setAttribute('aria-label','App');
[['/browse/','\u2665','Swipe'],['/matches/','\u2709\uFE0E','Matches'],['/profile/','\u25C9','Profile'],['/account/','\u2699\uFE0E','Account']].forEach(([h,i,t])=>{const a=document.createElement('a');a.href=h;if(path.startsWith(h))a.setAttribute('aria-current','page');const s=document.createElement('span');s.textContent=i;s.setAttribute('aria-hidden','true');a.append(s,t);nav.appendChild(a)});document.body.appendChild(nav);document.body.classList.add('gf-has-tabs')})();
