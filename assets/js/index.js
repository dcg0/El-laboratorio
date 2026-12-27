    document.querySelectorAll('.project-card,.download-card').forEach((card,index)=>card.style.setProperty('--card-index',index%12));
    document.querySelectorAll('.project-card').forEach(card=>{const content=card.querySelector('.project-content');if(!content||content.querySelector('.card-status-badge'))return;const badge=document.createElement('span');badge.className='card-status-badge';badge.textContent='● ENLACE DEL PROYECTO';badge.setAttribute('aria-label','Enlace del proyecto');content.prepend(badge)});
    const header=document.querySelector('.site-header');
    const menu=document.getElementById('menu-toggle');
    const nav=document.getElementById('main-nav');
    window.addEventListener('scroll',()=>header.classList.toggle('scrolled',window.scrollY>18),{passive:true});
    menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
    nav.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}));
    const securitySeal=document.querySelector('.security-seal'),downloadsSection=document.getElementById('descargas');
    if(securitySeal&&downloadsSection){
      const desktopSlot=document.createComment('security seal desktop position'),mobileSlot=document.createComment('security seal mobile position');
      securitySeal.before(desktopSlot);downloadsSection.before(mobileSlot);
      const mobileLayout=window.matchMedia('(max-width: 720px)');
      const placeSecuritySeal=()=>{(mobileLayout.matches?mobileSlot:desktopSlot).after(securitySeal)};
      placeSecuritySeal();
      if(mobileLayout.addEventListener)mobileLayout.addEventListener('change',placeSecuritySeal);else mobileLayout.addListener(placeSecuritySeal);
    }
    const miniTerm=document.querySelector('.mini-term'),heroCard=document.querySelector('.hero-card');
    if(miniTerm&&heroCard){
      const desktopSlot=document.createComment('mini-term desktop position'),mobileSlot=document.createComment('mini-term mobile position');
      miniTerm.before(desktopSlot);heroCard.after(mobileSlot);
      const mobileLayout=window.matchMedia('(max-width: 720px)');
      const placeMiniTerm=()=>{(mobileLayout.matches?mobileSlot:desktopSlot).after(miniTerm)};
      placeMiniTerm();
      if(mobileLayout.addEventListener)mobileLayout.addEventListener('change',placeMiniTerm);else mobileLayout.addListener(placeMiniTerm);
    }
    const reveal=document.querySelectorAll('.reveal');
    if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target)}}),{threshold:.1});reveal.forEach(item=>observer.observe(item));}else reveal.forEach(item=>item.classList.add('visible'));
    if('IntersectionObserver' in window){
      const animatedSections=document.querySelectorAll('.project-card,.download-card,.service');
      const animationObserver=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle('performance-paused',!entry.isIntersecting)),{rootMargin:'100px 0px'});
      animatedSections.forEach(item=>animationObserver.observe(item));
    }
    (function(){const main=document.getElementById('play-main'),heroMusic=document.getElementById('hero-music'),audio=document.getElementById('musica-fondo');if(!main||!audio)return;function sync(){const playing=!audio.paused;heroMusic.classList.toggle('is-playing',playing);main.classList.toggle('is-playing',playing);const symbol=main.querySelector('.music-play-symbol');if(symbol)symbol.textContent=playing?'❚❚':'▶';main.setAttribute('aria-pressed',String(playing));main.setAttribute('aria-label',playing?'Pausar música de Lucy':'Reproducir música de Lucy')}function toggle(){if(audio.paused)audio.play().catch(()=>{});else audio.pause();sync()}main.addEventListener('click',toggle);audio.addEventListener('play',sync);audio.addEventListener('pause',sync);audio.addEventListener('ended',sync);sync()})();
    (function(){const marker=document.getElementById('monterrey-marker'),readout=document.getElementById('monterrey-readout'),time=document.getElementById('map-live-time'),lat=document.getElementById('map-lat'),lon=document.getElementById('map-lon'),alt=document.getElementById('map-alt'),signal=document.getElementById('map-signal'),state=document.getElementById('map-state'),surface=document.querySelector('.map-surface');if(!marker||!readout||!surface)return;marker.addEventListener('click',()=>{const open=readout.classList.toggle('is-open');marker.setAttribute('aria-expanded',String(open))});
const NS='http://www.w3.org/2000/svg';const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none;overflow:visible';
const ghost=document.createElementNS(NS,'polyline'),trail=document.createElementNS(NS,'polyline');
ghost.setAttribute('fill','none');ghost.setAttribute('stroke','#00ff99');ghost.setAttribute('stroke-width','2.2');ghost.setAttribute('stroke-dasharray','6 5');ghost.setAttribute('opacity','.9');ghost.style.filter='drop-shadow(0 0 3px #00ff99)';ghost.setAttribute('vector-effect','non-scaling-stroke');
trail.setAttribute('fill','none');trail.setAttribute('stroke','#00f0ff');trail.setAttribute('stroke-width','4');trail.setAttribute('stroke-linejoin','round');trail.setAttribute('vector-effect','non-scaling-stroke');trail.style.filter='drop-shadow(0 0 6px #00f0ff)';
svg.appendChild(ghost);svg.appendChild(trail);surface.appendChild(svg);
const dots=document.createElement('div');dots.style.cssText='position:absolute;inset:0;z-index:5;pointer-events:none';surface.appendChild(dots);
const rnd=(a,b)=>a+Math.random()*(b-a);
function randPoint(prev){let p,guard=0;do{p={x:rnd(12,88),y:rnd(6,42)};guard++}while(prev&&guard<40&&Math.hypot(p.x-prev.x,(p.y-prev.y)*1.4)<16);return p}
let cur={x:52,y:26},route=[],ri=0,prev=cur,trailPts=[cur],segStart=0,pausing=false,pauseStart=0;const SEG=16000,PAUSE=3000;
function newRoute(start){route=[];let p=start;for(let i=0;i<5;i++){p=randPoint(p);route.push(p)}ri=0;prev=start;trailPts=[start];dots.innerHTML='';route.forEach(pt=>{const d=document.createElement('span');d.className='route-point';d.style.left=pt.x+'%';d.style.top=pt.y+'%';d.style.animationDelay=(-rnd(0,2.4)).toFixed(2)+'s';dots.appendChild(d)});ghost.setAttribute('points',[start,...route].map(q=>q.x.toFixed(2)+','+q.y.toFixed(2)).join(' '))}
newRoute(cur);segStart=performance.now();
const ease=t=>t*t*(3-2*t);
let mapVisible=!('IntersectionObserver' in window),mapActive=false,mapFrame=0,mapTimer=0,pausedAt=performance.now(),motionPausedAt=0,tick=0;
const reducedMotion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
function frame(now){if(pausing){if(now-pauseStart>PAUSE){pausing=false;segStart=now}}else{const t=Math.min(1,(now-segStart)/SEG),to=route[ri];cur={x:prev.x+(to.x-prev.x)*ease(t),y:prev.y+(to.y-prev.y)*ease(t)};if(t>=1){prev=to;cur=to;trailPts.push(to);ri++;pausing=true;pauseStart=now;if(ri>=route.length){newRoute(to);}}}
marker.style.left=cur.x.toFixed(2)+'%';marker.style.top=cur.y.toFixed(2)+'%';trail.setAttribute('points',trailPts.concat([cur]).map(q=>q.x.toFixed(2)+','+q.y.toFixed(2)).join(' '));mapFrame=requestAnimationFrame(frame)}
function updateMapReadout(){tick++;const latValue=(25.6866+(48-cur.y)*0.0009).toFixed(4),lonValue=(100.3161+(cur.x-52)*0.001).toFixed(4),altValue=Math.round(537+(48-cur.y)*0.6+Math.sin(tick/4)*2),signalValue=(98.1+Math.sin(tick/3)*.5).toFixed(1);lat.textContent=latValue+'° N';lon.textContent=lonValue+'° O';alt.textContent=altValue+' M';signal.textContent=signalValue+'%';if(time)time.textContent=new Date().toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',second:'2-digit'});state.textContent=pausing?'PUNTO '+(ri)+' / '+route.length+' ALCANZADO':'SEGUIMIENTO ACTIVO'}
function shiftMapClock(elapsed){segStart+=elapsed;if(pausing)pauseStart+=elapsed}
function syncMap(){
  const shouldRun=mapVisible&&!document.hidden;
  if(shouldRun&&!mapActive){shiftMapClock(performance.now()-pausedAt);mapActive=true;updateMapReadout();mapTimer=setInterval(updateMapReadout,1000);if(!reducedMotion||!reducedMotion.matches)mapFrame=requestAnimationFrame(frame);else motionPausedAt=performance.now()}
  else if(!shouldRun&&mapActive){mapActive=false;pausedAt=performance.now();if(motionPausedAt){shiftMapClock(pausedAt-motionPausedAt);motionPausedAt=0}cancelAnimationFrame(mapFrame);mapFrame=0;clearInterval(mapTimer);mapTimer=0}
  else if(shouldRun&&mapActive){if(reducedMotion&&reducedMotion.matches){if(mapFrame){cancelAnimationFrame(mapFrame);mapFrame=0;motionPausedAt=performance.now()}}else if(!mapFrame){if(motionPausedAt){shiftMapClock(performance.now()-motionPausedAt);motionPausedAt=0}mapFrame=requestAnimationFrame(frame)}}
}
if('IntersectionObserver' in window){const mapObserver=new IntersectionObserver(entries=>{mapVisible=entries[0].isIntersecting;syncMap()},{rootMargin:'100px 0px'});mapObserver.observe(surface)}
document.addEventListener('visibilitychange',syncMap);
if(reducedMotion){if(reducedMotion.addEventListener)reducedMotion.addEventListener('change',syncMap);else reducedMotion.addListener(syncMap)}
syncMap()})();
    (function(){const trigger=document.getElementById('lucy-chat-trigger'),panel=document.getElementById('lucy-chat-panel'),close=document.getElementById('lucy-chat-close'),search=document.getElementById('lucy-chat-search'),knowledge=document.getElementById('lucy-chat-knowledge'),invite=document.getElementById('lucy-invite'),inviteOpen=document.getElementById('lucy-invite-open'),video=document.getElementById('lucy-chat-video'),scrollBox=document.getElementById('lucy-chat-scroll'),suggestionsBox=document.getElementById('lucy-suggestions');if(!trigger||!panel)return;const catalog=Array.isArray(window.LUCY_CATALOG)?window.LUCY_CATALOG:[];const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();const compact=value=>normalize(value).replace(/\s/g,'');function entryHaystack(e){return normalize([e.name,e.tag,e.desc,e.platform,e.needs,(e.aliases||[]).join(' ')].join(' '))}function scoreEntry(e,query){const hay=entryHaystack(e),comp=hay.replace(/\s/g,''),qTokens=query.split(/\s+/).filter(Boolean);let score=0;const nameN=normalize(e.name),nameC=nameN.replace(/\s/g,'');if(query&&nameN===query)score+=120;if(query&&nameC===compact(query))score+=110;(e.aliases||[]).forEach(a=>{const an=normalize(a);if(query&&an===query)score+=100;if(query&&an&&query.includes(an))score+=70;if(query&&an&&an.length>=3&&query.includes(an))score+=40});if(query.includes('xp')&&nameN.includes('xp'))score+=60;if(query.includes('xp')&&!nameN.includes('xp')&&nameN.length>=5)score-=40;qTokens.forEach(tok=>{if(tok.length<2)return;if(hay.includes(tok))score+=8;if(comp.includes(tok))score+=5});return score}function identityScore(e,query){const names=[e.name,...(e.aliases||[])].map(normalize).filter(Boolean);const compactQuery=compact(query);return names.reduce((best,name)=>{const phrase=(' '+query+' ').includes(' '+name+' ');const joined=name.replace(/\s/g,'').length>=6&&compactQuery.includes(name.replace(/\s/g,''));const value=phrase?(200+name.length):joined?(120+name.length):0;return Math.max(best,value)},0)}function findMatches(text,limit){const query=normalize(text);if(!query)return[];const scored=catalog.map(e=>({e,s:scoreEntry(e,query),i:identityScore(e,query)})).filter(x=>x.i>0);if(!scored.length)return[];const bestIdentity=Math.max(...scored.map(x=>x.i));return scored.filter(x=>x.i===bestIdentity).sort((a,b)=>b.s-a.s||a.e.name.localeCompare(b.e.name)).slice(0,limit||3)}function isDownloadIntent(q){return q.includes('descarg')||q.includes('instalar')||q.includes('instalo')||q.includes('apk')||q.includes('obtener')||q.includes('bajar')}function isWhatIntent(q){return q.includes('que hace')||q.includes('que es')||q.includes('para que')||q.includes('funciona')||q.includes('sirve')}function isNeedIntent(q){return q.includes('necesito')||q.includes('cual necesito')||q.includes('cual uso')||q.includes('que necesito')||q.includes('requisito')}function shortDesc(e){const d=String(e.desc||'').trim();return d.length>220?d.slice(0,217).trimEnd()+'…':d}function escapeHtml(value){return String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}function decodeHtmlEntities(value){return String(value).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&')}function lucyAnswerFor(e,intent){const cardLink='<a href="#'+escapeHtml(e.card)+'">Ver tarjeta '+escapeHtml(e.name)+'</a>';if(intent==='download'){const dl=(e.links||[]).filter(l=>l[2]);const list=dl.length?dl:e.links||[];const links=list.map(l=>'<a href="'+escapeHtml(l[1])+'"'+(String(l[1]).startsWith('http')?' target="_blank" rel="noopener noreferrer"':'')+'>'+escapeHtml(l[0])+'</a>').join(' · ');return (dl.length?'Para descargar '+escapeHtml(e.name)+': ':'Enlaces de '+escapeHtml(e.name)+': ')+links+' · '+cardLink}if(intent==='need'){return escapeHtml(e.name)+': '+escapeHtml(e.needs)+' En qué funciona: '+escapeHtml(e.platform.replace(/\.$/,''))+'. '+cardLink}if(intent==='what'||intent==='generic'){return escapeHtml(e.name)+' — '+escapeHtml(shortDesc(e))+' Funciona en: '+escapeHtml(e.platform.replace(/\.$/,''))+'. '+cardLink}return escapeHtml(e.name)+' — '+escapeHtml(shortDesc(e))+' '+cardLink}function lucyReply(text){const query=normalize(text);if(!query)return 'Escribe una pregunta y te ayudo a encontrar un proyecto del laboratorio.';if(query==='hola'||query==='lucy'||query==='quien eres'||query==='eres lucy')return 'Hola, soy Lucy, la guía del laboratorio. Pregúntame por cualquier app, por ejemplo: ¿qué hace DC-ELM327?, ¿cómo descargo PoketGame? o ¿qué necesito para DCESP32?';const intent=isDownloadIntent(query)?'download':isNeedIntent(query)?'need':isWhatIntent(query)?'what':'generic';const matches=findMatches(text,3);if(matches.length>1&&query.includes('elm327')&&!query.includes(' dc elm327')&&!query.includes(' hc')&&!query.includes(' repo')&&!query.includes('repositorio')){const elmOptions=['DC-ELM327','DC-ELM327 HC','ELM327'].filter(name=>catalog.some(e=>e.name===name));return 'Encontré varias opciones: '+elmOptions.map(name=>escapeHtml(name)).join(', ')+'. Escribe el nombre exacto de la app para darte su respuesta y su enlace.'}if(matches.length>1&&query.includes('planeta')&&!query.includes(' repo')&&!query.includes('repositorio')){const planet=catalog.find(e=>e.name==='PLANeT-DC');if(planet)return lucyAnswerFor(planet,intent)}if(matches.length===1)return lucyAnswerFor(matches[0].e,intent);if(matches.length>1){const top=matches[0];const second=matches[1];if(top.i>=second.i+25||top.s>=second.s+25)return lucyAnswerFor(top.e,intent);return 'Encontré varias opciones: '+matches.map(m=>escapeHtml(m.e.name)).join(', ')+'. Escribe el nombre exacto de la app para darte su respuesta y su enlace.'}if(query.includes('servicio'))return 'En Servicios se explican las soluciones a medida del laboratorio. Revisa la sección Servicios de esta página o pregúntame por un proyecto concreto.';if(query.includes('git clone')||query==='git'||query.includes('repositorio')||query.includes('github'))return 'Git descarga un repositorio con git clone URL. Cada tarjeta de proyecto enlaza su repositorio o página oficial; dime el nombre de la app y te doy su enlace.';return 'No tengo ese dato en las tarjetas de la página. Busca el nombre en el buscador de arriba o abre su tarjeta en Proyectos y Descargas; si me dices el nombre exacto de la app, te doy su enlace.'}
let closeTimer=0,returnFocus=null,savedOverflow=null;
function syncViewport(){
  if(panel.hidden)return;
  if(window.matchMedia('(max-width: 720px)').matches && window.visualViewport){
    const v=window.visualViewport;
    panel.style.top=v.offsetTop+'px';panel.style.left=v.offsetLeft+'px';
    panel.style.width=v.width+'px';panel.style.height=v.height+'px';
    panel.style.right='auto';panel.style.bottom='auto';
  }else{['top','left','width','height','right','bottom'].forEach(k=>panel.style[k]='')}
}
function openChat(event){
  if(event){event.preventDefault();event.stopPropagation()}
  const cardDialog=document.getElementById('project-card-dialog');
  const source=event&&event.target instanceof Element?event.target.closest('[data-lucy-open]'):null;
  const fromExpanded=Boolean(cardDialog&&cardDialog.open&&source&&cardDialog.contains(source));
  returnFocus=fromExpanded?document.querySelector('#tarjeta-lucy [data-lucy-open]'):(source||(event&&event.currentTarget instanceof HTMLElement?event.currentTarget:trigger));
  if(cardDialog&&cardDialog.open){
    cardDialog.addEventListener('close',()=>{if(!panel.hidden)close.focus({preventScroll:true})},{once:true});
    cardDialog.close();document.body.classList.remove('card-dialog-active');
  }
  window.clearTimeout(closeTimer);panel.hidden=false;panel.classList.remove('lucy-fade-out');panel.classList.add('lucy-fade-in');
  trigger.setAttribute('aria-expanded','true');panel.setAttribute('aria-modal','true');
  if(!savedOverflow){savedOverflow=[document.documentElement.style.overflow,document.body.style.overflow]}
  document.documentElement.style.overflow='hidden';document.body.style.overflow='hidden';
  if(invite){invite.hidden=true;invite.classList.remove('is-visible')}
  syncViewport();seedSuggestions();if(scrollBox)scrollBox.scrollTop=0;
  if(video)video.play().catch(()=>{});
  close.focus({preventScroll:true});
}
function closeChat(event,restore=true){
  if(event){event.preventDefault();event.stopPropagation()}
  if(video){video.pause();video.currentTime=0}
  panel.hidden=true;panel.classList.remove('lucy-fade-in','lucy-fade-out');trigger.setAttribute('aria-expanded','false');
  if(savedOverflow){document.documentElement.style.overflow=savedOverflow[0];document.body.style.overflow=savedOverflow[1];savedOverflow=null}
  if(restore&&returnFocus&&returnFocus.isConnected)returnFocus.focus({preventScroll:true});
}
close&&close.addEventListener('click',closeChat);
trigger.addEventListener('click',e=>panel.hidden?openChat(e):closeChat(e));
inviteOpen&&inviteOpen.addEventListener('click',openChat);
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-lucy-open]');if(btn){openChat(e);return}
  const link=e.target.closest('#lucy-chat-panel a[href^="#"]');
  if(link){const target=document.getElementById(link.getAttribute('href').slice(1));if(target){e.preventDefault();closeChat(null,false);target.scrollIntoView({block:'center'});target.focus({preventScroll:true})}}
});
document.addEventListener('keydown',e=>{
  if(panel.hidden)return;
  if(e.key==='Escape'){closeChat(e);return}
  if(e.key==='Tab'){
    const focusables=[...panel.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled])')].filter(el=>el.getClientRects().length);
    if(!focusables.length)return;const first=focusables[0],last=focusables[focusables.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
});
window.addEventListener('resize',syncViewport);
if(window.visualViewport){window.visualViewport.addEventListener('resize',syncViewport);window.visualViewport.addEventListener('scroll',syncViewport)}
const compose=document.getElementById('lucy-chat-compose'),chatInput=document.getElementById('lucy-chat-input'),messages=document.getElementById('lucy-chat-messages');function addMessage(text,kind){if(!messages)return;const item=document.createElement('p');item.className='lucy-chat-message '+kind;if(kind==='lucy'){const linkPattern=/<a\s+href="([^"]*)"((?:\s+(?:target|rel)="[^"]*")*)>([\s\S]*?)<\/a>/g;let last=0,match;while((match=linkPattern.exec(text))!==null){if(match.index>last)item.appendChild(document.createTextNode(decodeHtmlEntities(text.slice(last,match.index))));const href=decodeHtmlEntities(match[1]),label=decodeHtmlEntities(match[3]);const allowedHref=catalog.flatMap(e=>['#'+e.card,...(e.links||[]).map(link=>link[1])]).find(destination=>destination===href);const validHref=allowedHref&&/^(?:#[\w-]+|https?:\/\/[^\s"'<>]+|(?:\.\.?\/)?(?!\/)[\w.-]+(?:\/[\w.-]*)*(?:[?#][^\s"'<>]*)?)$/.test(allowedHref);if(validHref){const a=document.createElement('a');a.setAttribute('href',allowedHref);if(/^https?:\/\//i.test(allowedHref)){a.target='_blank';a.rel='noopener noreferrer'}a.textContent=label;item.appendChild(a)}else{item.appendChild(document.createTextNode(label))}last=linkPattern.lastIndex}if(last<text.length)item.appendChild(document.createTextNode(decodeHtmlEntities(text.slice(last))));if(!item.childNodes.length)item.textContent=text}else{item.textContent=text}messages.appendChild(item);if(scrollBox)scrollBox.scrollTop=scrollBox.scrollHeight;else messages.scrollTop=messages.scrollHeight}function populateCatalog(){
  if(!knowledge)return;
  const existing=[...knowledge.querySelectorAll('h4')].map(h=>normalize(h.textContent));
  catalog.forEach(e=>{
    if(existing.includes(normalize(e.name)))return;
    const article=document.createElement('article');article.className='lucy-chat-topic project-topic';
    article.dataset.search=[e.name,...(e.aliases||[]),e.desc].join(' ');
    const heading=document.createElement('h4');heading.textContent=e.name;
    const text=document.createElement('p');text.textContent=e.desc+' Plataforma: '+e.platform+' Requisitos o límites: '+e.needs;
    const a=document.createElement('a');a.href='#'+e.card;a.textContent='Ver tarjeta';
    article.append(heading,text,a);knowledge.appendChild(article);
  });
}
populateCatalog();
function seedSuggestions(){if(!suggestionsBox||suggestionsBox.children.length)return;['¿Qué hace DC-ELM327?','¿Cómo descargo PoketGame?','¿Qué necesito para DCESP32?','¿Qué hace DCNConect XP?'].forEach(q=>{const b=document.createElement('button');b.type='button';b.className='lucy-suggestion';b.textContent=q;b.addEventListener('click',()=>{addMessage(q,'user');window.setTimeout(()=>addMessage(lucyReply(q),'lucy'),180);if(scrollBox)scrollBox.scrollTop=scrollBox.scrollHeight});suggestionsBox.appendChild(b)})}function autoGrow(){if(!chatInput||chatInput.tagName!=='TEXTAREA')return;chatInput.style.height='auto';chatInput.style.height=Math.min(96,chatInput.scrollHeight)+'px'}chatInput&&chatInput.addEventListener('input',autoGrow);compose&&compose.addEventListener('submit',event=>{event.preventDefault();const text=(chatInput?.value||'').trim();if(!text)return;addMessage(text,'user');if(chatInput){chatInput.value='';autoGrow()}window.setTimeout(()=>addMessage(lucyReply(text),'lucy'),180)});chatInput&&chatInput.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&window.matchMedia('(min-width: 721px)').matches){e.preventDefault();compose&&compose.requestSubmit?compose.requestSubmit():compose.dispatchEvent(new Event('submit',{cancelable:true}))}});search&&search.addEventListener('input',()=>{const terms=normalize(search.value).split(/\s+/).filter(Boolean);knowledge&&knowledge.querySelectorAll('.lucy-chat-topic').forEach(topic=>{const haystack=normalize((topic.dataset.search||'')+' '+topic.textContent),compactHay=haystack.replace(/\s/g,'');topic.hidden=Boolean(terms.length&&!terms.every(term=>haystack.includes(term)||compactHay.includes(term.replace(/\s/g,''))))})});let inviteTimer=0;function showInvite(){if(!invite||!panel.hidden)return;window.clearTimeout(inviteTimer);invite.hidden=false;requestAnimationFrame(()=>invite.classList.add('is-visible'));inviteTimer=window.setTimeout(hideInvite,5000)}function hideInvite(){if(!invite)return;invite.classList.remove('is-visible');window.setTimeout(()=>{if(!invite.classList.contains('is-visible'))invite.hidden=true},300)}invite&&invite.addEventListener('click',e=>{if(!e.target.closest('#lucy-invite-open')&&inviteOpen)inviteOpen.click()});setInterval(showInvite,120000)})();

    (async function(){
      const body=document.getElementById('mini-term-body');
      if(!body)return;
      const form=document.getElementById('mini-term-form');
      const input=document.getElementById('mini-term-command');
      const menuPanel=document.createElement('div');
      menuPanel.id='mini-term-menu';
      menuPanel.className='mini-term-menu';
      menuPanel.hidden=true;
      menuPanel.setAttribute('aria-label','Menú de comandos y tarjetas del laboratorio');
      body.before(menuPanel);
      const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      const MAX=10;
      const PROMPT='dc-lablratory ~$ ';
      const logo=[' ######    #####',' ##   ##  ##  ##',' ##   ##  ##  ',' ##   ##  ##  ##',' ######  #####'];
      const specs=['OS: DC-Linux-OS','CPU: TR PRO 9995WX · 96C/192T','GPU: RTX PRO 6000 Blackwell · 96GB','RAM: 512GB DDR5 ECC · User: root'];
      const cardPrograms=[
        {short:'DC LINUX',code:['const sistema = { distro: "Debian 13", escritorio: "KDE Plasma",','  kernel: "6.12", arquitectura: "x86_64", estado: "operativo" };','console.table(sistema);']},
        {short:'TUNER STUDIO #0',code:['// DC TUNER STUDIO · ECU SNAPSHOT','const vehiculo = {','  rpm: 2480, velocidad_kmh: 78, carga_pct: 63,','  refrigerante_c: 92, presion_kpa: 398,','  lambda: 0.98, avance_deg: 21.5, torque_nm: 247,','  bateria_v: 13.9, dtc: []','};','console.table(vehiculo);','const curvaNm = [184, 221, 247, 239];','console.log("TORQUE Nm:", curvaNm);']},
        {short:'TUNER STUDIO #1',code:['const mapaEncendido = [','  { rpm: 900, avance_deg: 10.2 },','  { rpm: 2200, avance_deg: 18.4 },','  { rpm: 3400, avance_deg: 25.1 }','];','console.table(mapaEncendido);']},
        {short:'DC SCANNER',code:['const escaneo = { protocolo: "OBD-II", monitores: 8,','  dtc: [], bateria_v: 13.8, estado: "listo" };','console.table(escaneo);']},
        {short:'DC-ELM327',code:['const pid = { rpm: 1840, velocidad_kmh: 68,','  refrigerante_c: 91, carga_pct: 52,','  presion_kpa: 101, dtc: [] };','console.table(pid);']},
        {short:'ELM327 HC',code:['const sensoresHC = { enlace: "Bluetooth SPP/BLE",','  sensores_activos: 6, dtc: 0, panel: "conectado" };','console.table(sensoresHC);']},
        {short:'DC STUDIO RED',code:['const taller = { perfil: "ROJO", alternador_v: 13.8,','  temperatura_c: 86, sistema: "ECU + energía" };','console.table(taller);']},
        {short:'DC STUDIO BLUE',code:['const telemetria = { bus: "CAN", rpm: 2100,','  tps_pct: 24, lambda: 1.01, mapa: "VE" };','console.table(telemetria);']},
        {short:'ROJO',code:['const motorVW = { arquitectura: "bóxer", cilindros: 4,','  temperatura_c: 86, taller: "ROJO", estado: "listo" };','console.table(motorVW);']},
        {short:'S.I.D.C.',code:['const control = { modulos: ["diagnóstico", "automatización"],','  alarmas_activas: 0, procesos: 4, estado: "estable" };','console.table(control);']},
        {short:'AlternaDC',code:['const energia = { alternador_a_v: 14.1,','  alternador_b_v: 13.9, luces: "automático",','  diferencia_v: 0.2, estado: "balanceado" };','console.table(energia);']},
        {short:'DC-SGPS',code:['const flota = [','  { unidad: "DC-01", velocidad_kmh: 62, señal_pct: 98 },','  { unidad: "DC-02", velocidad_kmh: 48, señal_pct: 94 },','  { unidad: "DC-03", velocidad_kmh: 0, señal_pct: 100 }','];','console.table(flota);']},
        {short:'DCESP32',code:['const placa = { modelo: "ESP32", protocolo: "OBD-II",','  pantallas: 7, entradas_analogicas: 6,','  enlace: "ELM327", estado: "conectado" };','console.table(placa);']},
        {short:'DCADMIN',code:['const resumen = { clientes: 128, facturas_pendientes: 2,','  articulos: 846, inventario_bajo: 3,','  ventas_hoy_mxn: 18450 };','console.table(resumen);']},
        {short:'SuperRASP',code:['const servidor = { uptime: "24/7", servicios: ["VPN",','  "almacenamiento", "bloqueo DNS"], consumo_w: 8.4 };','console.table(servidor);']},
        {short:'DCBOT',code:['const bot = { canal: "WhatsApp", comandos: 18,','  tareas: ["descargas", "stickers", "asistencia"],','  estado: "en línea" };','console.table(bot);']},
        {short:'DCos',code:['const cluster = { nodos: 3, despliegues_activos: 5,','  uso_cpu_pct: 28, estado: "operativo" };','console.table(cluster);']},
        {short:'LUCY',code:['const lucy = { idiomas: ["es", "en"], canales: ["chat",','  "voz"], memoria: "contextual", estado: "lista" };','console.table(lucy);']},
        {short:'POKETGAME',code:['const partida = { juego: "PoketGame", nivel: 8,','  energia: 92, combo: 17, mejor_tiempo_s: 42.8 };','console.table(partida);']},
        {short:'DC VS WIZZ',code:['const partida = { juego: "DC vs Wizz", ronda: 3,','  jugador: "DC", rival: "Wizz", marcador: "2 - 1" };','console.table(partida);']},
        {short:'3DC',code:['const impresora = { ejes: 3, volumen_mm: "220×220×250",','  material: "PLA", boquilla_mm: 0.4, capa_mm: 0.2 };','console.table(impresora);']},
        {short:'PLANeT-DC',code:['const planeta = { vista: "Tierra", capa: "relieve",','  zoom: 4, rotacion: "activa", satelites: 12 };','console.table(planeta);']},
        {short:'DCNConect',code:['const cnc = { equipo: "Fadal", enlace: "serial",','  baudrate: 9600, buffer_tx: 128, estado: "listo" };','console.table(cnc);']},
        {short:'DC-LAB',code:['const laboratorio = { tipo: "electrónica visual",','  proyecto: "DC-LAB", entorno: "navegador" };','console.table(laboratorio);']},
        {short:'EN DESARROLLO',code:['const proyecto = { fase: "diseño", siguiente: "integración",','  avance_pct: 72, estado: "en preparación" };','console.table(proyecto);']}
      ];
      let interactiveMode=false;
      let monitorTimer=null;
      let outputLines=[];
      let selectedCardIndex=0;
      let activeSelectedCard=null;
      let selectedCardTimer=null;
      function renderLines(lines,scrollToTop=false){
        outputLines=lines.slice();
        menuPanel.hidden=true;
        body.replaceChildren();
        body.dataset.view='output';
        for(const line of outputLines){
          const row=document.createElement('span');
          row.className='mini-term-line';
          if(line.startsWith(PROMPT)){
            const user=document.createElement('span');
            user.className='mini-term-line-prompt-name';
            user.textContent='dc-lablratory';
            const path=document.createElement('span');
            path.className='mini-term-line-prompt-path';
            path.textContent=' ~$';
            row.append(user,path,document.createTextNode(' '+line.slice(PROMPT.length)));
          }else row.textContent=line;
          body.appendChild(row);
        }
        body.scrollTop=scrollToTop?0:body.scrollHeight;
      }
      function put(line){renderLines([...outputLines,line].slice(-MAX))}
      async function typeCmd(command){if(interactiveMode)return false;put(PROMPT+command);await sleep(700);return !interactiveMode}
      const bar=(percent,width)=>{const filled=Math.round(percent/100*width);return '['+'|'.repeat(filled)+' '.repeat(width-filled)+']'};
      const rnd=(min,max)=>Math.round(min+Math.random()*(max-min));
      function stopMonitor(){if(monitorTimer!==null){clearInterval(monitorTimer);monitorTimer=null}}
      function getCards(){return [...document.querySelectorAll('.project-grid .project-card')]}
      function cardName(card,index){return cardPrograms[index]?.short||card.querySelector('h3')?.textContent.trim()||card.querySelector('.tag')?.textContent.trim()||card.querySelector('img')?.alt||`PROYECTO ${index+1}`}
      function showMenu(){
        const cards=getCards();
        renderLines([],true);
        body.dataset.view='menu';
        menuPanel.replaceChildren();
        const head=document.createElement('div');
        head.className='mini-term-menu-head';
        const title=document.createElement('strong');
        title.className='mini-term-menu-title';
        title.textContent='MENU';
        const count=document.createElement('span');
        count.className='mini-term-menu-count';
        count.textContent=`DC LAB · ${String(cards.length).padStart(2,'0')} TARJETAS`;
        head.append(title,count);
        menuPanel.append(head);
        const grid=document.createElement('div');
        grid.className='mini-term-menu-grid';
        const addColumn=(label,detail='')=>{
          const column=document.createElement('section');
          column.className='mini-term-menu-column';
          const heading=document.createElement('div');
          heading.className='mini-term-menu-label';
          const name=document.createElement('span');name.textContent=label;
          const note=document.createElement('span');note.textContent=detail;
          heading.append(name,note);
          const list=document.createElement('div');list.className='mini-term-menu-scroll';
          column.append(heading,list);grid.append(column);return list;
        };
        const commandList=addColumn('COMANDOS');
        const commands=[['fastfetch','fastfetch'],['neofetch','neofetch'],['htop','htop'],['top','top'],['dcmon','dcmon'],['whoami','whoami'],['uname -a','uname -a'],['CPU/GPU','htop'],['monitor','monitor'],['help','help'],['clear','clear'],['exit','exit']];
        commands.forEach(([label,command])=>{
          const button=document.createElement('button');
          button.type='button';button.className='mini-term-menu-item';button.textContent=label;
          button.addEventListener('click',()=>runCommand(command));
          commandList.append(button);
        });
        const cardList=addColumn('PÁGINAS / TARJETAS',`01–${String(cards.length).padStart(2,'0')}`);
        cards.forEach((card,index)=>{
          const name=cardName(card,index);
          const button=document.createElement('button');
          button.type='button';button.className='mini-term-menu-item mini-term-menu-item--card';
          button.setAttribute('aria-label',`Abrir tarjeta ${index+1}: ${name}`);
          button.title=`${String(index+1).padStart(2,'0')} · ${name}`;
          const number=document.createElement('span');number.className='mini-term-menu-number';number.textContent=String(index+1).padStart(2,'0');
          const label=document.createElement('span');label.className='mini-term-menu-name';label.textContent=name;
          button.append(number,label);
          button.addEventListener('click',()=>showCard(index+1));
          cardList.append(button);
        });
        menuPanel.append(grid);
        const hint=document.createElement('p');
        hint.className='mini-term-menu-hint';
        const hintRange=document.createElement('span');hintRange.textContent=`1–${cards.length}`;
        hint.append(document.createTextNode('Elige una tarjeta o escribe '),hintRange,document.createTextNode(' · menu · help'));
        menuPanel.append(hint);
        menuPanel.hidden=false;
      }
      function navigateToCard(card,index){
        if(activeSelectedCard)activeSelectedCard.classList.remove('terminal-selected');
        activeSelectedCard=card;
        selectedCardIndex=index;
        card.classList.add('terminal-selected');
        input?.blur();
        const targetTop=card.getBoundingClientRect().top+window.scrollY-window.innerHeight/3;
        window.scrollTo({top:Math.max(0,targetTop),behavior:'instant'});
        window.clearTimeout(selectedCardTimer);
        selectedCardTimer=window.setTimeout(()=>{card.classList.remove('terminal-selected');if(activeSelectedCard===card)activeSelectedCard=null},5000);
      }
      function showCard(index){
        const cards=getCards();
        const card=cards[index-1];
        if(!card){renderLines([PROMPT+String(index),`// Número fuera del menú. Elige una tarjeta del 1 al ${cards.length}. Escribe menu para verlas.`],true);return}
        const config=cardPrograms[index-1]||{code:[`const proyecto = { nombre: "${cardName(card,index-1)}", estado: "listo" };`,'console.table(proyecto);']};
        const heading=card.querySelector('h3')?.textContent.trim()||config.short;
        renderLines([PROMPT+String(index),`// ABRIENDO TARJETA ${String(index).padStart(2,'0')}/${cards.length} · ${heading}`,...config.code,'// menu · anterior · siguiente · help'],true);
        navigateToCard(card,index);
      }
      async function fastfetch(){
        if(interactiveMode)return;
        renderLines([]);
        if(!await typeCmd('fastfetch'))return;
        for(const line of [...logo,...specs]){if(interactiveMode)return;put(line);await sleep(300)}
        if(!interactiveMode)await sleep(2600)
      }
      async function htop(){
        if(interactiveMode)return;
        renderLines([]);
        if(!await typeCmd('htop'))return;
        const end=Date.now()+8000;
        while(Date.now()<end&&!interactiveMode){
          const cpu=[rnd(20,80),rnd(10,70),rnd(15,60),rnd(5,50)];
          renderLines(['CPU00-23 '+bar(cpu[0],9)+' '+cpu[0]+'%','CPU24-47 '+bar(cpu[1],9)+' '+cpu[1]+'%','CPU48-71 '+bar(cpu[2],9)+' '+cpu[2]+'%','CPU72-95 '+bar(cpu[3],9)+' '+cpu[3]+'%','MEM 82G/512G DDR5 ECC','GPU RTX PRO 6000 · '+rnd(20,65)+'%','PID USER CPU% COMMAND','1042 root 12.0 dc-shell','1187 root  4.2 fastfetch']);
          await sleep(900)
        }
      }
      async function scan(){
        if(interactiveMode)return;
        renderLines([]);
        if(!await typeCmd('./dc-elm327 --scan'))return;
        const messages=['[ok] Adaptador ELM327 · Bluetooth SPP activo','[rx] 010C RPM 1840','[rx] 010D VEL 68 km/h','[rx] 0105 TEMP 91 C','[ok] DTC: 0','[rx] 012F COMB 62 %','[ok] Flujo OBD-II activo'];
        for(const message of messages){if(interactiveMode)return;put(message);await sleep(620)}
        if(!interactiveMode)await sleep(2200)
      }
      function showFastfetch(command){stopMonitor();interactiveMode=true;renderLines([PROMPT+command,...logo,...specs])}
      function startMonitor(command){
        stopMonitor();interactiveMode=true;
        function update(){
          const cpu=Array.from({length:4},()=>rnd(4,92));
          const average=Math.round(cpu.reduce((sum,value)=>sum+value,0)/cpu.length);
          const label=command==='htop'?'HTOP · SYSTEM MONITOR':'DCMON · PERFORMANCE';
          renderLines([PROMPT+command,label,'CPU AVG '+bar(average,8)+' '+average+'%','CPU00-23 '+bar(cpu[0],8)+' '+cpu[0]+'%','CPU24-47 '+bar(cpu[1],8)+' '+cpu[1]+'%','CPU48-71 '+bar(cpu[2],8)+' '+cpu[2]+'%','CPU72-95 '+bar(cpu[3],8)+' '+cpu[3]+'%','MEM 82G/512G · GPU '+rnd(20,65)+'%','Actualizado '+new Date().toLocaleTimeString('es-MX',{hour12:false}),'help · menu · exit']);
        }
        update();monitorTimer=setInterval(update,1000)
      }
      function runCommand(raw){
        const command=raw.trim().toLowerCase();
        if(!command)return;
        interactiveMode=true;stopMonitor();
        const pageMatch=command.match(/^(?:ir(?:\s+a)?|pagina|página|page|tarjeta)\s+(\d+)$/);
        if(pageMatch){showCard(Number(pageMatch[1]));return}
        if(/^\d+$/.test(command)){showCard(Number(command));return}
        if(command==='menu'||command==='tarjetas'||command==='proyectos'||command==='ver tarjetas'||command==='ver todas las tarjetas'){showMenu();return}
        if(command==='siguiente'||command==='next'){const cards=getCards();showCard(selectedCardIndex?selectedCardIndex%cards.length+1:1);return}
        if(command==='anterior'||command==='prev'||command==='previous'){const cards=getCards();showCard(selectedCardIndex?((selectedCardIndex-2+cards.length)%cards.length)+1:cards.length);return}
        if(command==='fastfetch'||command==='neofetch'){showFastfetch(command);return}
        if(command==='htop'||command==='top'||command==='dcmon'){startMonitor(command);return}
        if(command==='monitor'){startMonitor('dcmon');return}
        if(command==='cpu/gpu'||command==='cpu gpu'){startMonitor('htop');return}
        if(command==='help'||command==='?'){const cards=getCards();renderLines([PROMPT+'help','Comandos disponibles:','fastfetch · neofetch · htop · top · dcmon','whoami · uname -a · CPU/GPU · monitor','menu · tarjetas · proyectos · ver todas las tarjetas',`1–${cards.length} · página 1 · tarjeta 1 · ir a 1`,'anterior · siguiente','clear · exit · help']);return}
        if(command==='whoami'){renderLines([PROMPT+'whoami','root']);return}
        if(command==='uname -a'){renderLines([PROMPT+'uname -a','Linux dc-linux 6.12.0-amd64 x86_64 GNU/Linux']);return}
        if(command==='clear'){renderLines([]);return}
        if(command==='exit'){renderLines([PROMPT+'exit','Terminal pausada. Recarga para iniciar de nuevo.']);return}
        renderLines([PROMPT+command,'Comando no disponible. Escribe help o menu.']);
      }
      if(form&&input)form.addEventListener('submit',event=>{event.preventDefault();const command=input.value;input.value='';runCommand(command)});
      menuPanel.addEventListener('keydown',event=>{if(event.key==='Escape'){input?.focus()}});
      showMenu();
    })();
    (async function(){const cnt=document.getElementById('projects-count');if(!cnt)return;const sleep=ms=>new Promise(r=>setTimeout(r,ms));const show=n=>cnt.textContent=String(n).padStart(2,'0');
    while(true){for(let n=9;n<=37;n++){show(n);await sleep(1100)}await sleep(10000);for(let n=37;n>=9;n--){show(n);await sleep(90)}await sleep(600)}})();

    (async function(){
      const cards=[...document.querySelectorAll('.project-grid .project-card')];
      if(!cards.length)return;
      try{
        const response=await fetch('assets/qrs/manifest.json',{cache:'no-store'});
        if(!response.ok)return;
        const manifest=await response.json();
        const normalizeTarget=value=>value.replace(/\/+$/,'');
        const byTarget=new Map(manifest.map(item=>[normalizeTarget(item.target),item]));
        const descriptions={
          'DC LINUX':'Descarga el QR para explorar el sistema operativo del laboratorio.',
          'DCTUNERSTUDIO #0':'Descarga el QR para tu entorno de diagnóstico y sintonización.',
          'DCTUNERSTUDIO #1':'Descarga el QR para tu herramienta de diagnóstico automotriz.',
          'DCSCANNER':'Descarga el QR para consultar y escanear datos del vehículo.',
          'DC-ELM327':'Descarga el QR para tu herramienta de diagnóstico.',
          'DC-ELM327 HC':'Descarga el QR para tu herramienta de diagnóstico automotriz.',
          'DC STUDIO RED':'Descarga el QR para tu software de ajuste ECU.',
          'DC STUDIO BLUE':'Descarga el QR para tu plataforma de telemetría.',
          'ROJO':'Descarga el QR para tu tarjeta de presentación.',
          'S.I.D.C.':'Descarga el QR para tu sistema integral de diagnóstico y control.',
          'AlternaDC':'Descarga el QR para tu monitor de alternadores.',
          'DCSGPS':'Descarga el QR para tu sistema de monitoreo de flotillas.',
          'DCESP32':'Descarga el QR para tu proyecto con ESP32.',
          'DCADMIN':'Descarga el QR para tu sistema de administración.',
          'SuperRASP':'Descarga el QR para tu nube privada.',
          'DCBOT':'Descarga el QR para tu bot de automatización.',
          'DCos':'Descarga el QR para tu infraestructura de laboratorio.',
          'LUCY':'Descarga el QR para tu asistente de inteligencia artificial.',
          '3DC':'Descarga el QR para conocer el proyecto de impresión 3D.',
          'POKETGAME':'Descarga el QR para compartir tu juego.',
          'PLANeT-DC':'Descarga el QR para tu proyecto de monitoreo.',
          'DC VS WIZZ':'Descarga el QR para compartir tu juego arcade.',
          'DCNConect':'Descarga el QR para compartir tu herramienta de comunicación CNC.'
        };
        cards.forEach(card=>{
          const content=card.querySelector('.project-content');
          const firstLink=card.querySelector('.project-content a.project-link[href]');
          if(!content||!firstLink||firstLink.getAttribute('href').startsWith('#'))return;
          const previewBase=window.location.hostname==='dcg0.github.io'?window.location.href:'https://dcg0.github.io/El-laboratorio/';
          const target=normalizeTarget(new URL(firstLink.getAttribute('href'),previewBase).href);
          const item=byTarget.get(target);
          if(!item||content.querySelector('.project-qr-download'))return;
          const wrap=document.createElement('div');
          wrap.className='project-qr-download';
          const link=document.createElement('a');
          link.href=item.file;
          link.download=item.download;
          link.setAttribute('aria-label','Descargar código QR de '+item.name+' como imagen');
          link.title='Descargar QR de '+item.name;
          const image=document.createElement('img');
          image.src=item.file;
          image.alt='Código QR de '+item.name;
          image.loading='lazy';
          image.width=96;
          image.height=96;
          link.appendChild(image);
          const copy=document.createElement('span');
          copy.className='project-qr-copy';
          const name=document.createElement('strong');
          name.textContent=item.name;
          const description=document.createElement('span');
          description.textContent=descriptions[item.name]||'Descarga el QR para compartir este proyecto.';
          copy.append(name,description);
          const arrow=document.createElement('b');
          arrow.className='project-qr-arrow';
          arrow.textContent='↓';
          link.append(copy,arrow);
          wrap.appendChild(link);
          content.appendChild(wrap);
        });
      }catch(error){console.warn('No se pudieron cargar los QR del catálogo',error)}
    })();

    (async function(){
      const toggle=document.getElementById('qr-nav-toggle');
      const menu=document.getElementById('qr-download-menu');
      const list=document.getElementById('qr-menu-list');
      const close=document.getElementById('qr-menu-close');
      if(!toggle||!menu||!list)return;
      let loaded=false;
      async function loadQrMenu(){
        if(loaded)return;
        const response=await fetch('assets/qrs/manifest.json',{cache:'no-store'});
        if(!response.ok)throw new Error('QR manifest unavailable');
        const items=await response.json();
        items.forEach(item=>{
          const link=document.createElement('a');
          link.className='qr-menu-item';
          link.href=item.file;
          link.download=item.download;
          link.title='Descargar QR de '+item.name;
          link.setAttribute('role','menuitem');
          const image=document.createElement('img');
          image.src=item.file;
          image.alt='Miniatura QR de '+item.name;
          image.width=48;
          image.height=48;
          const name=document.createElement('span');
          name.textContent=item.name;
          const mark=document.createElement('b');
          mark.textContent='↓';
          link.append(image,name,mark);
          list.appendChild(link);
        });
        loaded=true;
      }
      async function openMenu(){
        try{await loadQrMenu()}catch(error){console.warn('No se pudo cargar el menú QR',error);return}
        menu.hidden=false;toggle.setAttribute('aria-expanded','true');
      }
      function closeMenu(){menu.hidden=true;toggle.setAttribute('aria-expanded','false')}
      toggle.addEventListener('click',event=>{event.stopPropagation();menu.hidden?openMenu():closeMenu()});
      if(close)close.addEventListener('click',()=>{closeMenu();toggle.focus({preventScroll:true})});
      menu.addEventListener('click',event=>event.stopPropagation());
      document.addEventListener('click',()=>{if(!menu.hidden)closeMenu()});
      document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden)closeMenu()});
    })();
    (function(){
      const selector=document.getElementById('music-selector');
      if(!selector)return;
      const tracks=[...selector.querySelectorAll('[data-music-track]')];
      const main=document.getElementById('play-main');
      const audio=document.getElementById('musica-fondo');
      const counter=selector.querySelector('.music-selector-count b');
      const sources={original:'lucy-electronic-original.mp3','space-city':'assets/audio/space-city.mp3','cool-city':'assets/audio/cool-city.mp3',refresh:'assets/audio/refresh.mp3',thejump:'assets/audio/thejump.mp3',flex:'assets/audio/flex.mp3'};
      let selected='original';
      if(!tracks.length||!main||!audio)return;
      function syncTrack(){
        const index=tracks.findIndex(button=>button.dataset.musicTrack===selected);
        if(counter)counter.textContent=String(index+1).padStart(2,'0');
        tracks.forEach(button=>{
          const active=button.dataset.musicTrack===selected;
          const playing=active&&!audio.paused;
          const title=button.querySelector('.music-selector-copy strong')?.textContent.trim()||'pista';
          button.classList.toggle('is-playing',playing);
          button.setAttribute('aria-pressed',String(active));
          button.setAttribute('aria-label',(playing?'Pausar ':'Reproducir ')+title);
          const credit=button.dataset.trackCredit||'Pista original';
          const state=button.querySelector('.music-selector-state');
          const control=button.querySelector('.music-selector-control');
          if(state)state.textContent=playing?(button.dataset.musicTrack==='original'?'En reproducción':'En reproducción · '+credit.replace('CC0 · ','')):credit;
          if(control)control.textContent=playing?'Ⅱ':'▶';
        });
      }
      tracks.forEach(button=>button.addEventListener('click',()=>{
        const id=button.dataset.musicTrack;
        if(!sources[id])return;
        if(id!==selected){
          selected=id;
          audio.src=sources[id];
          audio.load();
          audio.play().catch(()=>{});
        }else if(audio.paused)audio.play().catch(()=>{});
        else audio.pause();
        syncTrack();
      }));
      function playNextTrack(){
        const currentIndex=tracks.findIndex(button=>button.dataset.musicTrack===selected);
        const nextTrack=tracks[(currentIndex+1)%tracks.length];
        if(!nextTrack)return;
        selected=nextTrack.dataset.musicTrack;
        audio.src=sources[selected];
        audio.load();
        audio.play().catch(()=>{});
        syncTrack();
      }
      audio.addEventListener('play',syncTrack);
      audio.addEventListener('pause',syncTrack);
      audio.addEventListener('ended',playNextTrack);
      syncTrack();
    })();
