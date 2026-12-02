// Keep direct-file previews working even if the browser restricts local storage.
const memoryPreferences = new Map();
const preferences = {
  get(key) { try { return localStorage.getItem(key) ?? memoryPreferences.get(key) ?? null; } catch { return memoryPreferences.get(key) ?? null; } },
  set(key,value) { memoryPreferences.set(key,value); try { localStorage.setItem(key,value); } catch {} }
};
const menu=document.querySelector('.menu'),nav=document.querySelector('#navlinks');
if(menu&&nav){
  const mobileMenuQuery=matchMedia('(max-width:800px)');
  const navHome=document.createComment('Main navigation');
  nav.before(navHome);
  const sky=document.createElement('div');
  sky.className='menu-sky';sky.setAttribute('aria-hidden','true');
  for(let i=0;i<32;i++){
    const noise=seed=>{const n=Math.sin(seed*127.1+311.7)*43758.5453;return n-Math.floor(n);};
    const star=document.createElement('span');
    const tier=i%7===0?'bright':i%3===0?'medium':'distant';
    star.className=`sky-star field-star field-star-${tier}`;
    star.style.cssText=`--x:${3+noise(i+43)*94}%;--y:${3+noise(i+87)*94}%;--size:${tier==='bright'?3:tier==='medium'?2:1}px;--duration:${3+noise(i+12)*4}s;--delay:-${noise(i+65)*8}s`;
    sky.append(star);
  }
  nav.prepend(sky);
  const caption=document.createElement('span');caption.className='menu-caption';caption.textContent='A little wonder awaits';caption.setAttribute('aria-hidden','true');nav.append(caption);
  let background=[];
  function setMenuOpen(open,restoreFocus=false){
    open=Boolean(open&&mobileMenuQuery.matches);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'Close menu':'Open menu');
    nav.classList.toggle('open',open);
    document.documentElement.classList.toggle('mobile-menu-open',open);
    if(open){
      background=[...document.body.children].filter(el=>el!==nav&&el.tagName!=='HEADER'&&!['SCRIPT','STYLE'].includes(el.tagName)).map(el=>[el,el.inert]);
      background.forEach(([el])=>{el.inert=true;});
      document.querySelector('header .brand')?.setAttribute('inert','');
      requestAnimationFrame(()=>nav.querySelector('a')?.focus({preventScroll:true}));
    }else{
      background.forEach(([el,wasInert])=>{el.inert=wasInert;});background=[];
      document.querySelector('header .brand')?.removeAttribute('inert');
      if(restoreFocus)menu.focus({preventScroll:true});
    }
  }
  function placeNavigation(){
    setMenuOpen(false);
    if(mobileMenuQuery.matches)document.body.append(nav);
    else navHome.after(nav);
  }
  placeNavigation();mobileMenuQuery.addEventListener('change',placeNavigation);
  menu.addEventListener('click',()=>setMenuOpen(menu.getAttribute('aria-expanded')!=='true',true));
  nav.addEventListener('click',event=>{if(event.target.closest('a'))setMenuOpen(false);});
  document.addEventListener('keydown',event=>{
    if(menu.getAttribute('aria-expanded')!=='true')return;
    if(event.key==='Escape'){event.preventDefault();setMenuOpen(false,true);}
    if(event.key==='Tab'){
      const controls=[...nav.querySelectorAll('a'),menu];
      const index=controls.indexOf(document.activeElement);
      event.preventDefault();controls[(index+(event.shiftKey?-1:1)+controls.length)%controls.length].focus();
    }
  });
}
const consent=document.querySelector('#consent');
const faqDetails=[...document.querySelectorAll('#faq details')];
faqDetails.forEach(detail=>detail.addEventListener('toggle',()=>{
  if(detail.open)faqDetails.forEach(other=>{if(other!==detail)other.open=false;});
}));
// Reuse the hero's glowing stars, with the world sky starting below its clouds.
document.querySelectorAll('#how,#worlds,#pricing,#examples,#special').forEach(section => {
  const isWorlds=section.id==='worlds';
  const sky=document.createElement('div');
  sky.className=`process-sky${isWorlds?' worlds-sky':''}`;sky.setAttribute('aria-hidden','true');
  section.prepend(sky);
  const noise=seed=>{const n=Math.sin(seed*127.1+311.7)*43758.5453;return n-Math.floor(n);};
  let previousWidth=0,previousCount=0;
  function distributeStars(){
    if(!isWorlds)sky.style.width=`${document.documentElement.clientWidth}px`;
    const width=sky.clientWidth,height=sky.clientHeight;
    const count=Math.min(width<=800?32:80,Math.max(10,Math.round(width*height/24000)));
    if(Math.abs(width-previousWidth)<2&&count===previousCount)return;
    previousWidth=width;previousCount=count;
    sky.querySelectorAll('.sky-star').forEach(star=>star.remove());
    const stars=document.createDocumentFragment();
    const positions=[];
    for(let i=0;i<count;i++){
      const seed=i+(isWorlds?503:17);
      // Random positions with only a small exclusion radius, no grid or rows.
      let x,y;
      for(let attempt=0;attempt<80;attempt++){
        x=1+noise(seed*83+attempt*2)*98;
        y=1+noise(seed*83+attempt*2+1)*98;
        if(positions.every(p=>Math.hypot((p.x-x)*width/100,(p.y-y)*height/100)>32))break;
      }
      positions.push({x,y});
      const brightness=noise(seed+89);
      const tier=brightness<.58?'distant':brightness<.88?'medium':'bright';
      const size=tier==='distant'?.8+noise(seed+239)*.8:tier==='medium'?1.8+noise(seed+239):3+noise(seed+239)*1.4;
      const star=document.createElement('span');star.className=`sky-star field-star field-star-${tier}`;
      star.style.cssText=`--x:${x}%;--y:${y}%;--size:${size}px;--duration:${3+noise(seed+149)*4}s;--delay:-${noise(seed+397)*10}s`;
      stars.append(star);
    }
    sky.append(stars);
  }
  distributeStars();
  if('ResizeObserver' in window)new ResizeObserver(distributeStars).observe(section);
  window.addEventListener('resize',distributeStars,{passive:true});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,count=0,lastMeteor=-Infinity;
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    section.classList.toggle('sky-in-view',visible);
  }).observe(section);
  else visible=true;
  function shootMeteor(){
    if(!document.hidden&&!reduced.matches&&performance.now()-lastMeteor>2500){
      lastMeteor=performance.now();
      const meteor=document.createElement('span');meteor.className='process-meteor';
      const bounds=sky.getBoundingClientRect();
      // Keep the passing star in the visible part of even a tall mobile section.
      const y=Math.max(20,Math.min(bounds.height-30,innerHeight*.28-bounds.top));
      const x=[8,48,25][count++%3];
      meteor.style.cssText=`--x:${x}%;--y:${y}px`;
      sky.append(meteor);meteor.addEventListener('animationend',()=>meteor.remove(),{once:true});
    }
  }
  const heading=section.querySelector('h2');
  if(heading&&'IntersectionObserver' in window){
    new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting)shootMeteor();
    },{rootMargin:'-10% 0px -15% 0px'}).observe(heading);
  }
  function schedule(delay){setTimeout(()=>{
    if(visible)shootMeteor();
    schedule(14000+Math.random()*16000);
  },delay);}
  schedule(5000);
});
// Reset outside the viewport so text fades in again when returning up the page.
if('IntersectionObserver' in window){
  const revealObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>entry.target.classList.toggle('is-revealed',entry.isIntersecting));
  },{rootMargin:'0px 0px -20px 0px',threshold:0});
  document.querySelectorAll('main h1,main h2,main h3,main p,main li,main figcaption,main .price').forEach(text=>{
    if(text.closest('#faq details'))return;
    text.classList.add('scroll-reveal');
    revealObserver.observe(text);
  });
}
// Native range inputs provide touch, mouse and keyboard comparison controls.
document.querySelectorAll('.comparison-frame').forEach((frame,index)=>{
  const range=frame.querySelector('.comparison-range');
  const before=frame.querySelector('.comparison-before');
  const photo=before.querySelector('img');
  const handle=frame.querySelector('.comparison-handle');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,interacting=false,resumeAt=0,phase=index*Math.PI,request=0,previous=0,resumeTimer=0;
  let width=frame.clientWidth;
  const paint=(value,announce=false)=>{
    before.style.transform=`translateX(${value-100}%)`;
    photo.style.transform=`translateX(${(100-value)/2}%)`;
    handle.style.transform=`translateX(${width*value/100-1}px)`;
    if(announce){
      range.value=String(value);
      range.setAttribute('aria-valuetext',`${Math.round(value)}% photo revealed`);
    }
  };
  let current=50;
  const resumeFromManual=()=>{
    current=Number(range.value);
    const angle=Math.asin(Math.max(-1,Math.min(1,(current-50)/34)));
    phase=Math.cos(phase)>=0?angle:Math.PI-angle;
    resumeAt=performance.now()+1400;
    clearTimeout(resumeTimer);resumeTimer=setTimeout(wake,1420);
  };
  range.addEventListener('input',()=>{paint(Number(range.value),true);resumeFromManual();});
  range.addEventListener('pointerdown',()=>{interacting=true;paint(current,true);wake();});
  const release=()=>{if(interacting){interacting=false;resumeFromManual();}};
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  function wake(){
    const active=visible&&!document.hidden&&!reduced.matches&&!interacting&&performance.now()>resumeAt;
    if(!active){cancelAnimationFrame(request);request=0;previous=0;}
    else if(!request)request=requestAnimationFrame(animate);
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;wake();}).observe(frame);
  }else visible=true;
  document.addEventListener('visibilitychange',wake);
  reduced.addEventListener('change',wake);
  if('ResizeObserver' in window)new ResizeObserver(()=>{width=frame.clientWidth;paint(current);}).observe(frame);
  function animate(now){
    request=0;
    const elapsed=previous?Math.min((now-previous)/1000,.1):0;previous=now;
    if(visible&&!document.hidden&&!reduced.matches&&!interacting&&now>resumeAt){
      phase+=elapsed*Math.PI/5.5;
      const target=50+34*Math.sin(phase);
      current+=(target-current)*(1-Math.exp(-elapsed*12));
      paint(current);
      request=requestAnimationFrame(animate);
    }
  }
  paint(50,true);wake();
});
const siteHeader=document.querySelector('body:not(.legal-page)>header');
if(siteHeader){
  const pricingSection=document.querySelector('#pricing');
  const updateHeader=()=>{
    if(matchMedia('(max-width:800px)').matches)return;
    siteHeader.classList.toggle('is-scrolled',window.scrollY>64);
    // Keep the purchase section clear once its heading reaches the viewport.
    const hideAt=pricingSection ? pricingSection.offsetTop-96 : Infinity;
    siteHeader.classList.toggle('is-hidden',window.scrollY>=hideAt);
  };
  updateHeader();
  window.addEventListener('scroll',updateHeader,{passive:true});
}
function analytics(){
  // Production analytics should not receive visits from a file opened on a computer.
  if(location.protocol==='file:')return;
  window['ga-disable-G-GCXBEEVYTX']=false;
  if(window.gtag){window.gtag('consent','update',{analytics_storage:'granted'});return;}
  window.dataLayer=window.dataLayer||[];
  window.gtag=function(){window.dataLayer.push(arguments);};
  window.gtag('js',new Date());window.gtag('config','G-GCXBEEVYTX');
  const script=document.createElement('script');script.async=true;
  script.src='https://www.googletagmanager.com/gtag/js?id=G-GCXBEEVYTX';document.head.append(script);
}
if(preferences.get('dt-analytics')==='yes')analytics();
if(consent&&!preferences.get('dt-analytics'))consent.hidden=false;
document.querySelector('#accept')?.addEventListener('click',()=>{
  preferences.set('dt-analytics','yes');analytics();consent.hidden=true;
});
document.querySelector('#reject')?.addEventListener('click',()=>{
  preferences.set('dt-analytics','no');window['ga-disable-G-GCXBEEVYTX']=true;
  window.gtag?.('consent','update',{analytics_storage:'denied'});consent.hidden=true;
});
document.querySelector('#cookie-settings')?.addEventListener('click',()=>{consent.hidden=false;});
document.querySelectorAll('.checkout').forEach(button=>button.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||typeof window.gtag!=='function'||preferences.get('dt-analytics')!=='yes')return;
  event.preventDefault();let redirected=false;
  const go=()=>{if(!redirected){redirected=true;location.href=button.href;}};
  window.gtag('event','begin_checkout',{send_to:'G-GCXBEEVYTX',currency:'GBP',value:Number(button.dataset.price),items:[{item_id:button.dataset.itemId,item_name:button.dataset.itemName,item_category:'DearTales Story',price:Number(button.dataset.price),quantity:1}],transport_type:'beacon',event_callback:go});
  setTimeout(go,700);
}));
(() => {
  const scene=document.querySelector('.hero-scene'),button=scene?.querySelector('.motion-toggle');
  if(!scene||!button)return;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let userPaused=false,inView=true;
  function updateMotion(){
    scene.classList.toggle('motion-paused',userPaused||reducedMotion.matches||!inView||document.hidden);
    button.textContent=userPaused?'Play animation':'Pause animation';
    button.setAttribute('aria-pressed',String(userPaused));
    button.setAttribute('aria-label',userPaused?'Play hero animation':'Pause hero animation');
  }
  button.addEventListener('click',()=>{userPaused=!userPaused;updateMotion();});
  reducedMotion.addEventListener('change',updateMotion);
  document.addEventListener('visibilitychange',updateMotion);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;updateMotion();}).observe(scene);
  updateMotion();
})();
