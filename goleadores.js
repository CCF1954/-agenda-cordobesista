'use strict';
// Complemento independiente: no modifica los resultados, horarios ni clasificaciones.
const {SEASON,FED_SEASON}=require('./providers');
const stats=require('./estadisticas');
const pro=require('./contraste-rfef');
const clean=x=>String(x??'').replace(/\s+/g,' ').trim();
const norm=x=>clean(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const scoreParts=x=>{const m=/^(\d{1,3})\s*-\s*(\d{1,3})$/.exec(clean(x));return m?m.slice(1).map(Number):null};
// LALIGA usa el tipo oficial «Own» para gol en propia puerta. La versión 3
// vuelve a consultar sus fichas pendientes sin esperar el intervalo de 6 horas.
const prebenjamin=t=>t.provider==='RFAF'&&['prebenjamin-a','prebenjamin-b'].includes(t.id);
const cappedSide=(t,m)=>prebenjamin(t)?m.score==='10 - 0'?'home':m.score==='0 - 10'?'away':null:null;
// La versión 3 de prebenjamines reconsulta fichas con marcador limitado.
// Excepción aportada y confirmada por el club, exclusivamente para el acta 2648915.
const clubMatch=(t,m)=>t.id==='senior-b-femenino'&&t.provider==='RFAF'&&m?.id==='senior-b-femenino-j9'&&Number(m.round)===9&&m.date==='2026-11-08'&&m.ownHome===true&&m.ownAway===false&&m.score==='4 - 0'&&norm(m.home)==='cordobacf'&&norm(m.away)==='penabeticaalcala';
const goalVersion=(t,m)=>clubMatch(t,m)?4:t.provider==='LALIGA'||prebenjamin(t)?3:2;
const senior=new Set(['cordoba-cf','cordoba-b','cordoba-femenino','senior-b-femenino']);
const canName=(t,m,side,type)=>type!=='own-goal'&&(side==='home'?m.ownHome===true:m.ownAway===true)&&(senior.has(t.id)||process.env.AGENDA_GOLEADORES_CANTERA!=='0');
const finished=m=>m.status==='Resultado publicado'&&!!scoreParts(m.score)&&m.ownHome!==m.ownAway;
const sameMatch=(a,b)=>a&&b&&String(a.id)===String(b.id)&&a.date===b.date&&a.round===b.round&&a.score===b.score&&a.status===b.status&&norm(a.home)===norm(b.home)&&norm(a.away)===norm(b.away)&&a.ownHome===b.ownHome&&a.ownAway===b.ownAway;
const clubOwnGoal=e=>e?.club===true&&e.side==='home'&&e.type==='own-goal'&&e.minute===null&&!e.name;
const eventOK=e=>e&&['home','away'].includes(e.side)&&['goal','penalty','own-goal'].includes(e.type)&&(clubOwnGoal(e)||e.club===undefined&&/^\d{1,3}(?:\+\d{1,2})?$/.test(e.minute))&&(!e.name||(typeof e.name==='string'&&e.name.length<=150));
function totalsOK(events,score){const s=scoreParts(score);return !!s&&Array.isArray(events)&&events.every(eventOK)&&events.filter(e=>e.side==='home').length===s[0]&&events.filter(e=>e.side==='away').length===s[1]}
function confirmedPrefix(t,m,url,events){
 if(!clubMatch(t,m)||!safeDetailURL(url,t))return false;
 const ids=[...new URL(url).searchParams].filter(([key])=>/^cod_?acta$/i.test(key));
 return ids.length>0&&ids.every(([,id])=>id==='2648915')&&events.length===3&&events.every((e,i)=>e.side==='home'&&e.type==='goal'&&e.club===undefined&&String(e.minute)===['8','46','56'][i]&&['rubenmunozmelissa','melissarubenmunoz'].includes(norm(e.name)));
}
function validDetails(t,m,d){
 if(!totalsOK(d?.events,m.score))return false;
 if(!d.events.some(e=>e.club!==undefined))return true;
 return d.events.length===4&&clubOwnGoal(d.events[3])&&confirmedPrefix(t,m,d.source,d.events.slice(0,3));
}
function redact(t,m,events){return events.map(e=>({side:e.side,type:e.type,minute:(t.provider==='RFEF'||t.provider==='RFAF')&&String(e.minute)==='999'?'90':e.minute,...(clubOwnGoal(e)?{club:true}:{}),...(canName(t,m,e.side,e.type)&&e.name?{name:e.name}:{})}))}
// events siempre coincide con el marcador OFICIAL. scorerEvents solo se incorpora
// en los dos prebenjamines cuando el acta muestra 10-0/0-10 y enumera todos sus goles.
function fullCappedEvents(t,m,d){
 const side=cappedSide(t,m),all=d?.scorerEvents;
 if(!side||!totalsOK(d?.events,m.score)||!Array.isArray(all)||all.length<10||all.length>999||!all.every(e=>eventOK(e)&&e.side===side))return null;
 const identical=(a,b)=>a.side===b.side&&a.type===b.type&&a.minute===b.minute&&(a.name||'')===(b.name||'');
 return d.events.every((e,i)=>identical(e,all[i]))?all:null;
}
function sanitizeGoalDetails(t,m,d,source){
 const full=fullCappedEvents(t,m,d);
 return {source,events:redact(t,m,d.events),verifiedAt:d.verifiedAt,...(full?{scorerEvents:redact(t,m,full)}:{})};
}

function safeDetailURL(raw,t){try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port)return null;const host=u.hostname.replace(/^www\./,'');if(t.provider==='LALIGA'&&pro.officialURL(raw))return pro.officialURL(raw);if(t.provider==='LALIGA')return host==='laliga.com'&&/^\/partido\/temporada-\d{4}-\d{4}-laliga-hypermotion-[a-z0-9-]+$/.test(u.pathname)&&u.pathname.includes('temporada-'+SEASON+'-')?u.href:null;const expected=t.provider==='RFAF'?'rfaf.es':'marcadores.rfef.es';const ids=[...u.searchParams].filter(([k])=>k.toLowerCase()==='codacta'||k.toLowerCase()==='cod_acta').map(([,v])=>v);return host===expected&&/\/pnfg\/NPcd\/NFG_CmpPartido$/i.test(u.pathname)&&ids.length&&ids.every(v=>/^\d+$/.test(v)&&v===ids[0])?u.href:null}catch{return null}}
function restoreDetails(t,matches,previous){const old=new Map((previous||[]).map(m=>[String(m.id),m]));return matches.map(m=>{const prev=old.get(String(m.id));const copy={...m};delete copy.goalDetails;delete copy.goalAttemptAt;delete copy.goalAttemptVersion;delete copy.goalError;delete copy.statsDetails;delete copy.statsAttemptAt;delete copy.statsAttemptVersion;delete copy.officialContrast;delete copy.officialContrastAttemptAt;if(!finished(m)||!sameMatch(m,prev))return copy;if(stats.allows(t)){const statsURL=safeDetailURL(prev.statsDetails?.source,t);if(statsURL&&stats.validStats(prev.statsDetails,t,m))copy.statsDetails=stats.sanitized({...prev.statsDetails,source:statsURL});if(prev.statsAttemptVersion===stats.QUERY_VERSION&&Number.isFinite(Date.parse(prev.statsAttemptAt))){copy.statsAttemptAt=prev.statsAttemptAt;copy.statsAttemptVersion=prev.statsAttemptVersion}}const oldLink=safeDetailURL(prev.matchUrl,t);if(oldLink&&!safeDetailURL(copy.matchUrl,t))copy.matchUrl=oldLink;const url=safeDetailURL(prev.goalDetails?.source,t);if(url&&validDetails(t,m,prev.goalDetails)&&prev.goalDetails.verifiedAt){copy.goalDetails=sanitizeGoalDetails(t,m,prev.goalDetails,url);if(prev.goalAttemptAt){copy.goalAttemptAt=prev.goalAttemptAt;if(prev.goalAttemptVersion)copy.goalAttemptVersion=prev.goalAttemptVersion}}else if(prev.goalAttemptAt){copy.goalAttemptAt=prev.goalAttemptAt;if(prev.goalAttemptVersion)copy.goalAttemptVersion=prev.goalAttemptVersion;copy.goalError=prev.goalError||'Goleadores pendientes de verificación'}
 if(t.provider==='LALIGA')pro.restoreContrast(copy,prev);
 return copy})}
function validateLaligaMatch(p,m,t,url){
 const a=p?.match,expected=scoreParts(m.score);
 const fail=reason=>{throw Error('Ficha LALIGA no coincide: '+reason)};
 if(!a||!expected||!finished(m)||String(a.id)!==String(m.id))fail('ID o partido finalizado');
 // El calendario incluye season.year, pero la ficha oficial no siempre lo incluye.
 // La ficha sí incluye su slug completo: debe coincidir exactamente con el enlace que
 // publicó el calendario de la temporada validada, además de ID, fecha, jornada y equipos.
 const verifiedURL=safeDetailURL(m.matchUrl,t);
 if(!verifiedURL||!pro.isLaligaURL(verifiedURL)||safeDetailURL(url,t)!==verifiedURL||a.slug!==new URL(verifiedURL).pathname.split('/').pop())fail('temporada o enlace oficial');
 if(a.season?.year!=null&&Number(a.season.year)!==Number(SEASON.slice(0,4)))fail('temporada');
 if(a.competition?.slug!=='segunda-division'||Number(a.gameweek?.week)!==Number(m.round))fail('competición o jornada');
 const d=new Date(a.date);if(!Number.isFinite(d.getTime()))fail('fecha ausente');
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).map(x=>[x.type,x.value]));
 if(parts.year+'-'+parts.month+'-'+parts.day!==m.date)fail('fecha');
 if(!['FullTime','Finished','AfterExtraTime','AfterPenalties'].includes(a.status)||a.home_score==null||a.away_score==null||Number(a.home_score)!==expected[0]||Number(a.away_score)!==expected[1])fail('estado o marcador');
 const clubId=String(t.teamCode);if(String(m.ownHome?a.home_team?.id:a.away_team?.id)!==clubId||String(m.ownHome?a.away_team?.id:a.home_team?.id)===clubId||!a.home_team?.id||!a.away_team?.id)fail('identificación del Córdoba');
 const matchesName=(team,name)=>[team?.boundname,team?.nickname,team?.name].some(n=>n&&norm(n)===norm(name));
 if(!matchesName(a.home_team,m.home)||!matchesName(a.away_team,m.away))fail('equipos');
 return a;
}
function parseLaligaDetails(p,m,t,url){
 const a=validateLaligaMatch(p,m,t,url);
 if(!Array.isArray(p.events))throw Error('Ficha LALIGA no coincide: eventos ausentes');
 const events=[],ids=new Set();for(const e of p.events){if(e.match_event_kind?.collection!=='goal')continue;const kind=clean(e.match_event_kind.name).toLowerCase();const type=kind==='goal'?'goal':kind==='penalty'?'penalty':/^(?:own|own[- ]?goal)$/.test(kind)?'own-goal':null;if(!type||!e.id||ids.has(e.id)||/cancel|disallow/i.test(e.decision||''))throw Error('Tipo de gol no confirmado');ids.add(e.id);const teamId=String(e.lineup?.team?.id);let side=teamId===String(a.home_team.id)?'home':teamId===String(a.away_team.id)?'away':null;if(!side)throw Error('Equipo del gol no identificado');if(type==='own-goal')side=side==='home'?'away':'home';const minute=clean(e.clock??e.time);const name=canName(t,m,side,type)?clean(e.lineup?.person?.nickname||e.lineup?.person?.name):'';if(canName(t,m,side,type)&&!name)throw Error('Goleador del Córdoba no identificado');events.push({side,type,minute,...(name?{name}:{})})}if(!totalsOK(events,m.score))throw Error('Goles LALIGA no cuadran con el marcador');return {source:url,events:redact(t,m,events),verifiedAt:new Date().toISOString()}}
// La jornada identifica el acta a partir de los dos equipos y el código oficial del Córdoba.
// Esta función se ejecuta en el DOM público; no lee scripts ni cifras ocultas.
function findActa({home,away,ownHome,teamCode,season,round}){const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');const txt=x=>(x?.innerText||'').trim();const heads=[...document.querySelectorAll('h3')].map(txt);if(!heads.some(x=>x.includes(season))||!heads.some(x=>new RegExp('^Jornada\\s+'+round+'$','i').test(x)))return null;const hits=[];for(const row of document.querySelectorAll('tr')){const c=[...row.cells];if(c.length!==3||norm(txt(c[0]))!==norm(home)||norm(txt(c[2]))!==norm(away))continue;const own=c[ownHome?0:2].querySelector('a[href*="NFG_VisEquipos"]');let code=own?[...new URL(own.href).searchParams].find(([k])=>k.toLowerCase()==='codigo_equipo')?.[1]:null;if(!code){const compare=c[1].querySelector('a[href*="NFG_LstComparativaEquipos"]');if(compare){const params=new URL(compare.href).searchParams;code=params.get(ownHome?'equipo1':'equipo2')}}if(String(code)!==String(teamCode))continue;const hrefs=[...c[1].querySelectorAll('a[href*="NFG_CmpPartido"]')].map(a=>a.href);if(hrefs.length===1)hits.push(hrefs[0])}return [...new Set(hits)].length===1?hits[0]:null}
function readFederationActa(){
 const txt=e=>(e?.innerText||'').replace(/\u00a0/g,' ').trim();
 const shown=s=>s.display!=='none'&&s.visibility!=='hidden'&&s.visibility!=='collapse'&&s.opacity!=='0';
 const visible=e=>{for(let p=e;p;p=p.parentElement)if(!shown(getComputedStyle(p)))return false;return true};
 // El número puede combinar texto visible y glifos CSS (p. ej. 1 + 9 = 19).
 // Recorrerlos en orden visual, sin leer estilos, scripts ni dígitos ocultos.
 const digit=e=>{
  if(!e||!visible(e))return null;let bad=false;
  const pseudo=(el,p)=>{const cs=getComputedStyle(el,p);const n=cs.content?.replace(/^[\"']|[\"']$/g,'');return shown(cs)&&/^\d+$/.test(n||'')?n:''};
  const walk=n=>{
   if(n.nodeType===3){const v=(n.nodeValue||'').replace(/\s+/g,'');if(v&&!/^\d+$/.test(v))bad=true;return v}
   if(n.nodeType!==1||n.matches('script,style,template,noscript')||!shown(getComputedStyle(n)))return '';
   return pseudo(n,'::before')+[...n.childNodes].map(walk).join('')+pseudo(n,'::after');
  };
  const value=walk(e);return !bad&&/^\d{1,3}$/.test(value)?Number(value):null;
 };
 const pair=e=>{if(!e)return null;const parts=[...e.children].filter(c=>c.matches('i.fa-solid,span')&&!c.closest('a'));if(parts.length===2){const ds=parts.map(digit);return ds.every(n=>n!==null)?ds:null}const m=txt(e).match(/^(\d{1,3})\s*-\s*(\d{1,3})$/);return m?m.slice(1).map(Number):null};
 const scoreEl=document.querySelector('h2.ntype strong');const table=scoreEl?.closest('table');const identity=table?.rows[0];const headed=[...document.querySelectorAll('h5')].map(txt).find(s=>/Temporada\s+\d{4}-\d{4}\s+Jornada\s+\d+/i.test(s));const g=[...document.querySelectorAll('.number')].filter(e=>txt(e)==='Goles');let goals=null;if(g.length===1){const block=g[0].parentElement;const rows=[...block.querySelectorAll('table tr')];goals=rows.map(r=>{const c=[...r.cells];if(c.length!==2&&!(c.length===3&&c[2].querySelector('img')&&!txt(c[2])))return null;const typeTitle=c[0].querySelector('a[title]')?.title||'';const type=/propia puerta/i.test(typeTitle)?'own-goal':/penalti/i.test(typeTitle)?'penalty':/gol normal/i.test(typeTitle)?'goal':null;const result=pair(c[0].querySelector('strong'));const stamp=txt(c[1].querySelector('.font-blue'));const minute=stamp.match(/^\((\d{1,3}(?:\+\d{1,2})?)['’]\)$/)?.[1]||stamp.match(/^\((\d{1,3})['’]\s*\+\s*(\d{1,2})\)$/)?.slice(1).join('+');const name=txt(c[1]).replace(stamp,'').trim();return {type,result,minute,name}})}
 return {heading:headed,competition:[...document.querySelectorAll('h4')].map(txt).find(s=>/Campeonato Nacional de Liga de Segunda División/i.test(s)),home:txt(identity?.cells[0]),away:txt(identity?.cells[2]),score:pair(scoreEl),goals};
}
function validateFederationMatch(p,m){
 const s=scoreParts(m.score);const tag=clean(p?.heading).match(/Temporada\s+(\d{4}-\d{4})\s+Jornada\s+(\d+)\s+(\d{2})[-/](\d{2})[-/](\d{4})/i);
 if(!s||!tag||tag[1]!==SEASON||Number(tag[2])!==Number(m.round)||tag[5]+'-'+tag[4]+'-'+tag[3]!==m.date||norm(p.home)!==norm(m.home)||norm(p.away)!==norm(m.away)||!Array.isArray(p.score)||p.score.join(' - ')!==m.score)throw Error('Acta no coincide con el partido');
 return s;
}
function parseFederationDetails(p,m,t,url){
 const s=validateFederationMatch(p,m);
 if(s[0]===0&&s[1]===0){if(Array.isArray(p.goals)&&p.goals.length)throw Error('Acta incompatible con 0-0');return {source:url,events:[],verifiedAt:new Date().toISOString()}}
 if(!Array.isArray(p.goals))throw Error('Acta sin sección de goles');
 let h=0,a=0;const events=[];
 for(const row of p.goals){
  if(!row||!row.type||!Array.isArray(row.result)||row.result.length!==2||!row.result.every(n=>Number.isInteger(n)&&n>=0&&n<=999))throw Error('Gol del acta incompleto');
  const [nh,na]=row.result;const side=nh===h+1&&na===a?'home':na===a+1&&nh===h?'away':null;if(!side)throw Error('Secuencia de goles incompatible');
  const name=canName(t,m,side,row.type)?clean(row.name):'';if(canName(t,m,side,row.type)&&!name)throw Error('Goleador del Córdoba no identificado');
  const event={side,type:row.type,minute:row.minute,...(name?{name}:{})};if(!eventOK(event))throw Error('Gol del acta incompleto');events.push(event);h=nh;a=na;
 }
 const side=cappedSide(t,m);
 if(side){
  // Única excepción a la igualdad de totales: acta de prebenjamín con marcador
  // oficial 10-0/0-10 y secuencia unilateral completa hasta el gol real final.
  const official=events.slice(0,10);
  if(!totalsOK(official,m.score)||!events.every(e=>e.side===side)||events.length>999)throw Error('Goles no cuadran con el marcador limitado');
  return {source:url,events:redact(t,m,official),scorerEvents:redact(t,m,events),verifiedAt:new Date().toISOString()};
 }
 // Si la propia RFAF completa la ficha, se usan sus cuatro eventos sin excepción.
 if(h===3&&a===0&&confirmedPrefix(t,m,url,events)){events.push({side:'home',type:'own-goal',minute:null,club:true});h++}
 if(!totalsOK(events,m.score)||h!==s[0]||a!==s[1])throw Error('Goles no cuadran con el marcador');
 return {source:url,events:redact(t,m,events),verifiedAt:new Date().toISOString()};
}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function loadDetails(t,m,ctx,helpers,needStats){if(t.provider==='LALIGA'){const url=safeDetailURL(m.matchUrl,t);if(!url||!pro.isLaligaURL(url))throw Error('Ficha LALIGA no identificada');const html=await helpers.requestText(url);const raw=html.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);if(!raw)throw Error('Datos LALIGA no disponibles');const p=JSON.parse(raw[1]).props?.pageProps;validateLaligaMatch(p,m,t,url);let goals=null,goalError=null;try{goals=parseLaligaDetails(p,m,t,url)}catch(e){goalError=e}let statistical=null;if(needStats){try{statistical=stats.parseLaligaStats(p,t,{...m,goalDetails:goals||m.goalDetails},url)}catch{statistical={detail:null,warnings:['LECTOR_LALIGA_ESTADISTICAS']}}}return {goals,goalError,statistical}}
 const journey=new URL('NFG_CmpJornada',t.urls.calendar);journey.search=new URLSearchParams({cod_primaria:'1000120',CodTemporada:FED_SEASON,CodGrupo:t.groupId,CodCompeticion:t.competitionId,CodJornada:String(m.round)}).toString();
 let page;try{page=await helpers.federationPage(ctx,journey.href,'table');const here=new URL(page.url());const params=new Map([...here.searchParams].map(([k,v])=>[k.toLowerCase(),v]));if(here.pathname!==journey.pathname||!['codtemporada','codgrupo','codcompeticion','codjornada'].every(key=>params.get(key)===new Map([...journey.searchParams].map(([k,v])=>[k.toLowerCase(),v])).get(key)))throw Error('Jornada incorrecta');const href=await page.evaluate(findActa,{home:m.home,away:m.away,ownHome:m.ownHome,teamCode:t.teamCode,season:SEASON,round:m.round});const url=safeDetailURL(href,t);if(!url)throw Error('Acta no enlazada o sin identidad inequívoca');m.matchUrl=url;await page.close();page=null;page=await helpers.federationPage(ctx,url,'h2.ntype');if(safeDetailURL(page.url(),t)!==url){const getId=v=>[...new URL(v).searchParams].find(([k])=>k.toLowerCase()==='codacta'||k.toLowerCase()==='cod_acta')?.[1];if(!safeDetailURL(page.url(),t)||getId(page.url())!==getId(url))throw Error('Acta redirigida')};await page.waitForLoadState('load',{timeout:12000});await page.evaluate(()=>document.fonts?.ready.then(()=>true));await page.waitForTimeout(1000);let a=await page.evaluate(readFederationActa);await page.waitForTimeout(600);let b=await page.evaluate(readFederationActa);if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Acta inestable');validateFederationMatch(b,m);let goals=null,goalError=null;try{goals=parseFederationDetails(b,m,t,url)}catch(e){goalError=e}let statistical=null;if(needStats){try{const params={home:m.home,away:m.away,ownSide:m.ownHome?'home':'away'};const x=await page.evaluate(stats.readFederationStats,params);await page.waitForTimeout(300);const y=await page.evaluate(stats.readFederationStats,params);statistical=JSON.stringify(x)===JSON.stringify(y)?stats.parseFederationStats(y,t,{...m,goalDetails:goals||m.goalDetails},url):{detail:null,warnings:['ESTADISTICAS_INESTABLES']}}catch{statistical={detail:null,warnings:['LECTOR_FEDERACION_ESTADISTICAS']}}}return {goals,goalError,statistical}}finally{if(page)await page.close().catch(()=>{})}}
// Se conserva la caché y se aplaza la consulta de actas cuando el proveedor no
// ha podido actualizar ningún calendario ni clasificación en la misma ejecución.
function planDetails(teams,now,limit){
 const ready=new Set(teams.filter(x=>[x.fixtures,x.table].some(v=>Array.isArray(v?.value)&&!v.error&&v.updatedAt)).map(x=>x.team.provider));
 const pools={LALIGA:[],RFAF:[],RFEF:[]},deferred=[];
 for(const x of teams){if(!Array.isArray(x.fixtures.value))continue;for(const m of x.fixtures.value){
  if(!finished(m))continue;const d=m.goalDetails;
  const capped=cappedSide(x.team,m),full=fullCappedEvents(x.team,m,d);
  const detailEvents=full||d?.events;
  const missingNames=Array.isArray(detailEvents)&&detailEvents.some(e=>eventOK(e)&&canName(x.team,m,e.side,e.type)&&!e.name);
  const goalOK=!!d&&validDetails(x.team,m,d)&&!missingNames&&(!capped||!!full);
  if(d&&validDetails(x.team,m,d))m.goalDetails=sanitizeGoalDetails(x.team,m,d,d.source);else if(d?.events?.some(e=>e?.club!==undefined))delete m.goalDetails;
  const valid=stats.validStats(m.statsDetails,x.team,m);
  const needStats=stats.allows(x.team)&&(!valid||!stats.complete(m.statsDetails,x.team));
  if(goalOK&&!needStats)continue;
  if(!ready.has(x.team.provider)){if(!deferred.includes(x.team.provider))deferred.push(x.team.provider);continue}
  const recent=m.date&&now-Date.parse(m.date+'T12:00:00Z')<72*3600000;
  const retryMs=recent?30*60000:6*3600000,statRetry=recent?2*3600000:24*3600000;
  const goalDue=!goalOK&&!(m.goalAttemptVersion===goalVersion(x.team,m)&&m.goalAttemptAt&&now-Date.parse(m.goalAttemptAt)<retryMs);
  const statsDue=needStats&&(clubMatch(x.team,m)&&goalDue||!(m.statsAttemptVersion===stats.QUERY_VERSION&&m.statsAttemptAt&&now-Date.parse(m.statsAttemptAt)<statRetry));
  // Las estadísticas pendientes pueden consultarse independientemente del
  // intervalo de reintento de un listado de goleadores incompleto.
  if(!goalDue&&!statsDue)continue;
  if(pools[x.team.provider])pools[x.team.provider].push({m,t:x.team,goalDue,needStats:statsDue,recent:!!recent,cappedRetry:!!((capped||clubMatch(x.team,m))&&goalDue&&m.goalAttemptVersion!==goalVersion(x.team,m))});
 }}
 for(const p of Object.values(pools))p.sort((a,b)=>Number(b.cappedRetry)-Number(a.cappedRetry)||Number(b.recent)-Number(a.recent)||Number(b.goalDue)-Number(a.goalDue)||(b.m.date||'').localeCompare(a.m.date||'')||a.t.order-b.t.order);
 const selected={LALIGA:[],RFAF:[],RFEF:[]};let count=0;
 while(count<limit){let added=false;for(const key of ['LALIGA','RFAF','RFEF'])if(count<limit&&pools[key].length){selected[key].push(pools[key].shift());count++;added=true}if(!added)break}
 return {selected,deferred};
}
function diagnostic(e){const line=String(e?.message||'Error no identificado').split('\n')[0];if(/^(?:Ficha LALIGA|Acta|Jornada|Gol|Tipo de gol|Equipo del gol|Secuencia|Datos LALIGA|HTTP \d+|Fuente no disponible|Fuente sin contenido|Redirecci)/i.test(line))return line.slice(0,180);if(/timeout|timed out/i.test(line))return 'Tiempo de espera agotado';return 'Error al consultar o interpretar la ficha'}
async function refreshDetails(teams,helpers,{limit=12,budgetMs=180000,now=Date.now()}={}){
 const report={consultados:0,validados:0,pendientes:0,fuentesAplazadas:[],diagnostico:[],estadisticas:{consultados:0,alineaciones:0,tarjetas:0,minutos:0,pendientes:0,diagnostico:[]}};
 const {selected,deferred}=planDetails(teams,now,limit);report.fuentesAplazadas=deferred;
 const deadline=Date.now()+budgetMs;let ctx,timer;
 const run=async(queue,context)=>{const failures=new Map();for(const {m,t,goalDue,needStats} of queue){
  if(Date.now()>=deadline-25000)break;if((failures.get(t.provider)||0)>=2){if(!report.fuentesAplazadas.includes(t.provider))report.fuentesAplazadas.push(t.provider);continue}
  if(goalDue){m.goalAttemptAt=new Date().toISOString();m.goalAttemptVersion=goalVersion(t,m);report.consultados++}
  if(needStats){m.statsAttemptAt=new Date().toISOString();m.statsAttemptVersion=stats.QUERY_VERSION;report.estadisticas.consultados++}
  try{
   const detail=await loadDetails(t,m,context,helpers,needStats);
   if(detail.goals){
    if(!(t.provider==='LALIGA'&&pro.verifiedGoals(m)))m.goalDetails=detail.goals;
    delete m.goalError;if(goalDue)report.validados++;
   }else if(goalDue){
    // La identidad del partido ha sido comprobada: un listado de goles
    // incompleto no invalida alineaciones, sustituciones ni tarjetas.
    if(!m.goalDetails)m.goalError='Goleadores pendientes de verificación';
    report.pendientes++;
    const motivo=diagnostic(detail.goalError);report.diagnostico.push({equipo:t.name,jornada:m.round,motivo});console.log('Goles '+t.name+' J'+m.round+': '+motivo);
   }
   failures.set(t.provider,0);
   if(needStats){
    const r=detail.statistical||{detail:null,warnings:['ESTADISTICAS_PENDIENTES']};
    if(r.detail&&stats.validStats(r.detail,t,m)&&safeDetailURL(r.detail.source,t)){
     // Nunca reemplazar tarjetas oficiales ya contrastadas por el feed LALIGA.
     // La siguiente consulta federativa recalculará los campos pendientes.
     if(!(t.provider==='LALIGA'&&pro.verifiedCards(m,t)))m.statsDetails=stats.mergeStats(m.statsDetails,r.detail,t,m);
     report.estadisticas.alineaciones++;
     if(r.detail.cards)report.estadisticas.tarjetas++;if(r.detail.minutes)report.estadisticas.minutos++;
    }
    if(!stats.complete(m.statsDetails,t)){report.estadisticas.pendientes++;const motivo=(r.warnings||[]).filter(x=>/^[A-Z_]{1,60}$/.test(x)).join(', ')||'ESTADISTICAS_PENDIENTES';report.estadisticas.diagnostico.push({equipo:t.name,jornada:m.round,motivo});console.log('Estadísticas '+t.name+' J'+m.round+': '+motivo)}
   }
  }catch(e){
   if(goalDue){if(!m.goalDetails)m.goalError='Goleadores pendientes de verificación';report.pendientes++}
   if(needStats){report.estadisticas.pendientes++;report.estadisticas.diagnostico.push({equipo:t.name,jornada:m.round,motivo:'ACTA_NO_DISPONIBLE'})}
   const motivo=diagnostic(e);report.diagnostico.push({equipo:t.name,jornada:m.round,motivo});if(/HTTP|tiempo de espera|timeout|fuente no disponible|fuente sin contenido|redirecci/i.test(motivo))failures.set(t.provider,(failures.get(t.provider)||0)+1);console.log('Ficha '+t.name+' J'+m.round+': '+motivo)
  }
  await delay(400)
 }};
 // LALIGA usa su propia cola HTTP: no espera a que se inicie Chromium ni a las federaciones.
 const runFederations=async()=>{const fed=[];while(selected.RFAF.length||selected.RFEF.length){for(const key of ['RFAF','RFEF'])if(selected[key].length)fed.push(selected[key].shift())}if(!fed.length||Date.now()>=deadline-25000)return;try{ctx=await (await helpers.getBrowser()).newContext({locale:'es-ES',timezoneId:'Europe/Madrid'});timer=setTimeout(()=>ctx.close().catch(()=>{}),Math.max(1,deadline-Date.now()));await run(fed,ctx)}catch(e){for(const {t} of fed)if(!report.fuentesAplazadas.includes(t.provider))report.fuentesAplazadas.push(t.provider);console.log('Fichas federativas aplazadas: '+diagnostic(e))}finally{if(timer)clearTimeout(timer);if(ctx)await ctx.close().catch(()=>{})}};
 await Promise.all([run(selected.LALIGA,null),runFederations()]);
 // Contraste independiente y acotado: si RFEF no responde no se pierde ningún
 // dato LALIGA, ni se impide publicar calendarios de los otros 19 equipos.
 if(typeof helpers.getBrowser==='function'&&typeof helpers.federationPage==='function'){
  try{report.contrasteRFEF=await pro.refreshProfessional(teams,helpers,{now,limit:2,budgetMs:70000})}
  catch{report.contrasteRFEF={consultadas:0,pendientes:0,diagnostico:[{motivo:'CONTRASTE_RFEF_APLAZADO'}]}}
 }
 return report;
}
module.exports={restoreDetails,refreshDetails,parseLaligaDetails,validateLaligaMatch,parseFederationDetails,readFederationActa,findActa,safeDetailURL,totalsOK,finished,redact,sameMatch,planDetails};
