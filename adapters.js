'use strict';
const {SEASON}=require('./providers');
const expectedYear=Number(SEASON.slice(0,4));
const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
const normal=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const own=(s,t)=>normal(s)===normal(t.registeredName);
const num=v=>typeof v==='number'&&Number.isInteger(v)&&v>=0?v:/^\d+$/.test(clean(v))?Number(v):null;
const int=v=>/^-?\d+$/.test(clean(v))?Number(v):null;
function localDate(iso){const d=new Date(iso);if(!Number.isFinite(d.getTime()))return null;const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day}
function localTime(iso){const d=new Date(iso);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d):null}
function validDate(s){let m=String(s).match(/\b(\d{2})[-/](\d{2})[-/](\d{4})\b/);if(!m)return null;let date=m[3]+'-'+m[2]+'-'+m[1];const d=new Date(date+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===date?date:null}
function nextProps(html){const m=html.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);if(!m)throw Error('LALIGA: datos estructurados ausentes');let p=JSON.parse(m[1]).props?.pageProps;if(!p||Number(p.season)!==expectedYear||p.competition!=='segunda-division')throw Error('LALIGA: temporada o competición incorrecta');return p}
async function requestText(url){const res=await fetch(url,{headers:{'Accept':'text/html','Accept-Language':'es-ES,es;q=0.9'},signal:AbortSignal.timeout(22000)});if(!res.ok)throw Error('HTTP '+res.status);return res.text()}
function parseLaligaMatches(p,t){if(!Array.isArray(p.matches))throw Error('LALIGA: lista ausente');let out=[];for(const m of p.matches){
 if(m.competition?.slug!=='segunda-division'||Number(m.season?.year)!==expectedYear||![m.home_team?.id,m.away_team?.id].includes(Number(t.teamCode)))continue;
 const date=localDate(m.date);if(!date)continue;
 const h=m.home_team,a=m.away_team;
 // "time" nulo/ausente significa sin horario confirmado; nunca usar la hora de medianoche de la fecha.
 const hh=m.time?localTime(m.time):null;
 const finished=['FullTime','Finished','AfterExtraTime','AfterPenalties'].includes(m.status);
 const homeGoals=num(m.home_score),awayGoals=num(m.away_score);
 const score=finished&&homeGoals!==null&&awayGoals!==null?homeGoals+' - '+awayGoals:null;
 const status=score?'Resultado publicado':/postpon|suspend|cancel/i.test(m.status||'')?'Aplazado / suspendido':finished?'Resultado pendiente':/Live|HalfTime|InPlay/i.test(m.status||'')?'En juego':'Programado';
 out.push({id:String(m.id),date,time:hh,home:h.boundname||h.nickname||h.name,away:a.boundname||a.nickname||a.name,ownHome:h.id===Number(t.teamCode),ownAway:a.id===Number(t.teamCode),score,status,venue:m.venue?.name||'',round:m.gameweek?.week??null,dateType:hh?'confirmada':'prevista',source:t.urls[score?'results':'calendar'],matchUrl:typeof m.slug==='string'&&/^temporada-\d{4}-\d{4}-laliga-hypermotion-[a-z0-9-]+$/.test(m.slug)?'https://www.laliga.com/partido/'+m.slug:null});
 }if(p.matches.length&&!out.length)throw Error('LALIGA: ningún partido del equipo en la respuesta');return out}
function parseLaligaTable(p,t){if(!Array.isArray(p.standings)||!p.standings.some(r=>r.team?.id===Number(t.teamCode)))throw Error('LALIGA: clasificación sin equipo');return p.standings.map(r=>({position:num(r.position),team:r.team.boundname||r.team.nickname||r.team.name,points:int(r.points),played:num(r.played),won:num(r.won),drawn:num(r.drawn),lost:num(r.lost),gf:num(r.goals_for),ga:num(r.goals_against),own:r.team.id===Number(t.teamCode)}))}
async function laliga(t){const [a,b,c]=await Promise.allSettled([requestText(t.urls.calendar).then(nextProps).then(p=>parseLaligaMatches(p,t)),requestText(t.urls.results).then(nextProps).then(p=>parseLaligaMatches(p,t)),requestText(t.urls.table).then(nextProps).then(p=>parseLaligaTable(p,t))]);return {
 fixtures:a.status==='fulfilled'&&b.status==='fulfilled'?{value:[...new Map([...a.value,...b.value].map(m=>[m.id,m])).values()].sort(sortMatches)}:{error:[a,b].filter(x=>x.status==='rejected').map(x=>x.reason.message).join('; ')},
 table:c.status==='fulfilled'?{value:c.value}:{error:c.reason.message}
}}
function sortMatches(a,b){return (a.date||'9999').localeCompare(b.date||'9999')||(a.time||'99:99').localeCompare(b.time||'99:99')||(a.round||0)-(b.round||0)}
// Este extractor corre en el navegador sobre el DOM público ya renderizado; no descifra scripts,
// no suplanta sesiones, no intenta eludir controles de acceso.
function extractCalendar({registeredName,season}){
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const text=e=>(e?.innerText||'').replace(/\u00a0/g,' ').trim();
 const isOwn=s=>norm(s)===norm(registeredName);
 const getDigit=e=>{
  if(!e)return null;
  // RFEF oculta textos auxiliares; solo se leen los glifos numéricos realmente visibles.
  const visible=el=>{for(let p=el;p&&p!==e.parentElement;p=p.parentElement){const cs=getComputedStyle(p);if(cs.display==='none'||cs.visibility==='hidden'||cs.visibility==='collapse'||cs.opacity==='0')return false}return true};
  const vs=[e,...e.querySelectorAll('i,span')].filter(visible).flatMap(el=>['::before','::after'].map(p=>{const cs=getComputedStyle(el,p);return cs.display!=='none'&&cs.visibility!=='hidden'&&cs.visibility!=='collapse'&&cs.opacity!=='0'?cs.content?.replace(/^["']|["']$/g,''):null})).filter(x=>/^\d+$/.test(x||''));
  if(vs.length){const value=vs.join('');return /^\d{1,3}$/.test(value)?Number(value):null}
  const txt=text(e);return /^\d{1,3}$/.test(txt)&&visible(e)?Number(txt):null;
 };
 const getScore=c=>{let ss=[...c.querySelectorAll('strong')];if(ss.length===2){let a=getDigit(ss[0]),b=getDigit(ss[1]);return a!==null&&b!==null?a+' - '+b:null}
 let m=text(c).match(/^\s*(\d+)\s*[-–]\s*(\d+)\s*$/);if(m)return m[1]+' - '+m[2];return null};
 const matches=[];let recognized=0;
 for(const row of document.querySelectorAll('tr')){
  let cells=[...row.cells];if(cells.length!==3)continue;
  const h=text(cells[0]),a=text(cells[2]);if(!isOwn(h)&&!isOwn(a))continue;
  const card=row.closest('.card-body');const enclosingTable=row.closest('table');
  const label=text(card?.querySelector('h5.card-title,h5,h4'))||text(enclosingTable?.rows?.[0]);
  const j=label.match(/Jornada\s*(\d+)/i);if(!j)continue;recognized++;
  const wrap=row.closest('div.row');
  const info=wrap?text(wrap.querySelector('.col-sm-5,.right')):'';
  const lines=info.split('\n').map(s=>s.trim()).filter(Boolean);
  const explicit=lines.find(s=>/\b\d{2}[-/]\d{2}[-/]\d{4}\b/.test(s))||'';
  const nominal=label.match(/\b\d{2}[-/]\d{2}[-/]\d{4}\b/)?.[0]||'';
  const score=getScore(cells[1]);
  const statusText=text(wrap||row);
  const status=/aplazad|suspendid|cancelad/i.test(statusText)?'Aplazado / suspendido':/descans[oa]|retirad/i.test(h+' '+a)?'Descanso':score?'Resultado publicado':'Programado';
  matches.push({round:+j[1],home:h,away:a,ownHome:isOwn(h),ownAway:isOwn(a),score,status,rawDate:explicit||nominal,time:explicit.match(/\b([01]\d|2[0-3]):[0-5]\d\b/)?.[0]||null,dateType:explicit?'especifica':'jornada',venue:lines.filter(s=>s!==explicit&&!/pendiente de asignar/i.test(s)).join(' '),source:location.href});
 }
 return {validSeason:(document.body.innerText||'').includes(season),recognized,matches,detail:document.body.innerText.slice(0,300)};
}
function extractTable({registeredName,season}){
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const txt=e=>(e.innerText||'').replace(/\s+/g,' ').trim();
 const n=x=>/^-?\d+$/.test(x||'')?Number(x):null;
 const all=[],retiredTeams=[];
 const tables=[...document.querySelectorAll('table')];
 const retiredHeading=r=>[...r.cells].some(c=>/equipos\s+retirados/i.test(txt(c)));
 // La federación conserva los retirados en el calendario y publica una tabla separada.
 // No se deduce una retirada por no aparecer en la clasificación activa.
 for(const table of tables){
  const rows=[...table.rows];const heading=rows.findIndex(retiredHeading);
  if(heading<0)continue;
  for(const row of rows.slice(heading+1)){
   const c=[...row.cells].map(txt);
   // El bloque federativo identifica la posición del retirado con 0, seguida del nombre.
   // Los encabezados y totales no tienen esta estructura.
   const pos=c.findIndex((v,i)=>i<=2&&v==='0'&&c[i+1]&&n(c[i+1])===null&&n(c[i+2])!==null);
   if(pos>=0&&/[a-záéíóúñ]/i.test(c[pos+1]))retiredTeams.push(c[pos+1]);
  }
 }
 for(const table of tables){
  const rows=[...table.rows];const header=rows.findIndex(r=>[...r.cells].some(c=>/^pts\.?$|^puntos$/i.test(txt(c)))&&[...r.cells].some(c=>/^(?:J|PJ)$/i.test(txt(c))));
  if(header<0||rows.slice(0,header+1).some(retiredHeading))continue;
  const head=[...rows[header].cells].map(txt);
  const detailed=head.filter(v=>/^J$|^PJ$/i.test(v)).length>=2;
  // En grupos con distinto número de partidos, RFAF incluye un coeficiente Pts/PJ antes de Pts.
  const extra=head.some(v=>/^Pts\s*\/\s*PJ$/i.test(v))?1:0;
  for(let row of rows.slice(header+1)){
   if(retiredHeading(row))break;
   const c=[...row.cells].map(txt);
   const p=c.findIndex((v,i)=>/^\d+$/.test(v)&&i<=2&&c[i+1]&&n(c[i+2+extra])!==null);
   if(p<0||n(c[p])===0)continue;
   const team=c[p+1],position=n(c[p]),points=n(c[p+2+extra]),vals=c.slice(p+3+extra);
   const plus=(x,y)=>n(x)!==null&&n(y)!==null?n(x)+n(y):null;
   const played=detailed?plus(vals[0],vals[4]):n(vals[0]), won=detailed?plus(vals[1],vals[5]):n(vals[1]),drawn=detailed?plus(vals[2],vals[6]):n(vals[2]),lost=detailed?plus(vals[3],vals[7]):n(vals[3]);
   if(played===null||won===null||drawn===null||lost===null||played!==won+drawn+lost)continue;
   all.push({position,team,points,played,won,drawn,lost,gf:detailed?n(vals[8]):null,ga:detailed?n(vals[9]):null,own:norm(team)===norm(registeredName)});
  }
  if(all.some(r=>r.own)&&all.length>1)break;all.length=0;
 }
 const active=new Set(all.map(r=>norm(r.team)));
 const unique=[...new Map(retiredTeams.map(name=>[norm(name),name])).values()].filter(name=>!active.has(norm(name)));
 return {validSeason:document.body.innerText.includes(season),table:all,retiredTeams:unique};
}
// Solo marcamos como descanso un rival expresamente retirado de ese grupo.
// Un rival ausente de la tabla, sin declaración explícita, no se considera retirado.
function applyConfirmedWithdrawals(matches,table,retiredTeams,previous,source){
 const active=new Set((table||[]).map(r=>normal(r.team)));
 const confirmed=new Map((retiredTeams||[]).map(name=>[normal(name),{name,source}]));
 for(const old of previous?.value||[]){
  if(old.status!=='Descanso'||!old.retiredOpponent||!old.withdrawalSource)continue;
  const key=normal(old.retiredOpponent);
  if(key&&!confirmed.has(key)&&!active.has(key))confirmed.set(key,{name:old.retiredOpponent,source:old.withdrawalSource});
 }
 return matches.map(m=>{
  if(m.score||m.status==='En juego'||m.ownHome===m.ownAway)return m;
  const opponent=m.ownHome?m.away:m.home,key=normal(opponent),record=confirmed.get(key);
  if(!record||active.has(key))return m;
  return {...m,status:'Descanso',time:null,score:null,retiredOpponent:record.name,withdrawalSource:record.source};
 });
}
// RFAF publica una ficha de grupo por identificador de equipo. Cada fila contiene
// jornada, local/visitante, fecha/hora y marcador explícito (o guion).
function extractRfafTeam({registeredName,season}){
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const text=e=>(e?.innerText||'').replace(/\u00a0/g,' ').trim();
 const isOwn=s=>norm(s)===norm(registeredName);
 const matches=[];
 for(const table of document.querySelectorAll('table')){
  const rows=[...table.rows];if(!rows.length||!/Jor\./i.test(text(rows[0]))||!/Resultado/i.test(text(rows[0])))continue;
  for(const row of rows.slice(1)){
   const c=[...row.cells];if(c.length!==3)continue;
   const round=Number(text(c[0]));if(!Number.isInteger(round)||round<1)continue;
   const h5=[...c[1].querySelectorAll('h5')].map(text);if(h5.length<2)continue;
   let [home,away,rawDate='']=h5;
   // En descansos, RFAF escribe «Descansa» como texto fuera de h5.
   // Reconstruir los tres campos desde las líneas visibles, sin tratar una fecha como rival.
   if(h5.length===2&&/\bdescansa\b/i.test(text(c[1]))){
    const lines=text(c[1]).split('\n').map(s=>s.trim()).filter(Boolean);
    const rest=lines.findIndex(s=>/^descansa$/i.test(s)),team=lines.findIndex(isOwn);
    if(rest<0||team<0||rest===team)continue;
    rawDate=h5.find(s=>/\b\d{2}[-/]\d{2}[-/]\d{4}\b/.test(s))||'';
    [home,away]=rest<team?['Descansa',registeredName]:[registeredName,'Descansa'];
   }
   if((!isOwn(home)&&!isOwn(away))||isOwn(home)===isOwn(away)||!home||!away||[home,away].some(s=>/\b\d{2}[-/]\d{2}[-/]\d{4}\b/.test(s)))continue;
   const sc=text(c[2]),m=sc.match(/^(\d+)\s*[-–]\s*(\d+)(?:\s+[GEP])?$/i);
   const score=m?m[1]+' - '+m[2]:null;
   const status=/aplazad|suspendid|cancelad/i.test(sc)?'Aplazado / suspendido':/descans[oa]|retirad/i.test(home+' '+away)?'Descanso':score?'Resultado publicado':'Programado';
   const time=rawDate.match(/\b([01]\d|2[0-3]):[0-5]\d\b/)?.[0]||null;
   matches.push({round,home,away,ownHome:isOwn(home),ownAway:isOwn(away),score,status,rawDate,time,dateType:time?'confirmada':'prevista',venue:'',source:location.href});
  }
 }
 return {validSeason:document.body.innerText.includes(season),recognized:matches.length,matches};
}
let browserPromise;
async function getBrowser(){
 if(!browserPromise){browserPromise=(async()=>{const {chromium}=require('playwright');return chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),...(process.env.BROWSER_PROXY?{proxy:{server:process.env.BROWSER_PROXY}}:{})})})();browserPromise.catch(()=>{browserPromise=null})}
 return browserPromise;
}
async function closeBrowser(){if(browserPromise){try{await (await browserPromise).close()}catch{}browserPromise=null}}
async function federationPage(context,url,selector){
 const page=await context.newPage();
 try{
  let response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:35000});
  if(/\/NLogin(?:\?|$)/i.test(page.url())){
   // Inicialización normal de una sesión pública, sin credenciales ni cookies inventadas.
   const home=new URL('/pnfg/NPortada',url).href;
   await page.goto(home,{waitUntil:'domcontentloaded',timeout:30000});
   const reject=page.getByRole('button',{name:/Reject All|Rechazar todas|Rechazar todo|Solo necesarias/i});
   if(await reject.count()&&await reject.first().isVisible())await reject.first().click();
   response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:35000});
  }
  if(!response||!response.ok()||/\/NLogin/i.test(page.url()))throw Error('Fuente no disponible sin sesión pública (HTTP '+(response?.status()??'sin respuesta')+')');
  try{await page.locator(selector).first().waitFor({state:'attached',timeout:20000})}catch(e){
   if(!/timeout/i.test(String(e.message)))throw e;
   const path=new URL(page.url()).pathname;const login=/\/NLogin/i.test(path);
   throw Error('Fuente sin contenido esperado tras 20 s (HTTP '+response.status()+', ruta '+path+', sesión '+(login?'solicitada':'no solicitada')+')');
  }
  const expected=new URL(url),seen=new URL(page.url());
  if(expected.hostname!==seen.hostname&&expected.hostname.replace(/^www\./,'')!==seen.hostname.replace(/^www\./,''))throw Error('Redirección fuera de la fuente');
  for(const key of ['codcompeticion','codgrupo','codequipo']){
   if(expected.searchParams.has(key)&&seen.searchParams.get(key)!==expected.searchParams.get(key))throw Error('El identificador de '+key+' no coincide');
  }
  return page;
 }catch(e){await page.close();throw e}
}
// Verificación cruzada: un marcador de la competición nacional solo se acepta
// cuando el calendario completo reproduce los PJ, G/E/P y goles de su tabla oficial.
function validateScoreTotals(matches, table){
 const ownRows=Array.isArray(table)?table.filter(r=>r.own):[];
 if(ownRows.length!==1)return {ok:false,detail:'No hay clasificación oficial inequívoca para contrastar'};
 const row=ownRows[0], totals={played:0,won:0,drawn:0,lost:0,gf:0,ga:0};
 for(const m of matches){
  if(!m.score)continue;
  const score=String(m.score).match(/^(\d+) - (\d+)$/);
  if(!score||m.ownHome===m.ownAway)return {ok:false,detail:'Marcador sin identificación inequívoca'};
  if(m.status!=='Resultado publicado')return {ok:false,detail:'Marcador sin estado de resultado publicado'};
  const [a,b]=score.slice(1).map(Number),gf=m.ownHome?a:b,ga=m.ownHome?b:a;
  totals.played++;totals.won+=Number(gf>ga);totals.drawn+=Number(gf===ga);totals.lost+=Number(gf<ga);totals.gf+=gf;totals.ga+=ga;
 }
 const keys=['played','won','drawn','lost','gf','ga'];
 const differences=keys.filter(k=>!Number.isInteger(row[k])||row[k]!==totals[k]);
 return {ok:differences.length===0,detail:differences.map(k=>k+': '+totals[k]+' / '+(row[k]??'sin dato')).join(', ')};
}
// En RFEF las cifras visuales pueden diferir entre lecturas.
// Conservamos los marcadores ya validados para los mismos enfrentamientos, siempre
// que sigan constando como disputados y que el conjunto cuadre con la tabla actual.
// Ningún resultado nuevo se deduce de la tabla: tiene que estar publicado.
function reconcileRfefWithPrevious(parsed,previous,table){
 if(!parsed?.validSeason||!parsed.recognized||!Array.isArray(previous?.value))return null;
 const oldByRound=new Map(previous.value.map(m=>[m.round,m]));
 let reused=0;
 const matches=parsed.matches.map(m=>{
  const old=oldByRound.get(m.round);
  if(!old||!m.score||m.status!=='Resultado publicado'||old.status!=='Resultado publicado'||!/^\d+ - \d+$/.test(old.score||'')||
   normal(m.home)!==normal(old.home)||normal(m.away)!==normal(old.away)||m.ownHome!==old.ownHome||m.ownAway!==old.ownAway||m.score===old.score)return {...m};
  reused++;
  return {...m,score:old.score,scoreValidation:'Marcador anterior contrastado con la clasificación oficial actual',scoreVerifiedAt:old.scoreVerifiedAt||previous.updatedAt||null};
 });
 if(!reused||!validateScoreTotals(matches,table).ok)return null;
 return {...parsed,matches,reconciled:true,reused};
}
// Acta oficial + clasificación: nunca deducir un marcador a partir de totales.
// Solo se corrigen partidos recientes inequívocamente identificados en el calendario
// de la temporada, y únicamente si el conjunto de resultados cuadra con la tabla.
async function reconcileRfefActas(t,matches,table,previous=[],options={}){
 const g=require('./goleadores');
 if(t.provider!=='RFEF'||!Array.isArray(matches)||!Array.isArray(table)||table.filter(r=>r.own&&own(r.team,t)).length!==1||table.filter(r=>r.own).length!==1||new Set(matches.map(m=>m.round)).size!==matches.length)return null;
 const alreadyValid=validateScoreTotals(matches,table).ok;
 const oldById=new Map((previous||[]).map(m=>[String(m.id),m]));
 const today=localDate(new Date(options.now??Date.now()));
 const firstDate=new Date(Date.parse(today+'T12:00:00Z')-7*86400000).toISOString().slice(0,10);
 const candidates=[];
 for(const [index,m] of matches.entries()){
  if(!g.finished(m)||!m.date||m.date<firstDate||m.date>today||m.ownHome!==own(m.home,t)||m.ownAway!==own(m.away,t))continue;
  const old=oldById.get(String(m.id));
  const sameIdentity=old&&g.sameMatch({...m,score:old.score,status:old.status},old);
  const links=[m.matchUrl,m.goalDetails?.source,...(sameIdentity?[old.matchUrl,old.goalDetails?.source]:[])].map(u=>g.safeDetailURL(u,t)).filter(Boolean);
  if(!links.length)continue;
  // Do not repeatedly fetch an already validated score/goal sheet.
  if(alreadyValid&&(!(sameIdentity&&old.score!==m.score)||g.totalsOK(m.goalDetails?.events,m.score)))continue;
  candidates.push({index,m,url:links[0]});
 }
 candidates.sort((a,b)=>b.m.date.localeCompare(a.m.date)||b.m.round-a.m.round);
 if(!candidates.length)return null;
 let context,timer;
 const read=options.readActa|| (async url=>{
  if(!context){
   context=await (await getBrowser()).newContext({locale:'es-ES',timezoneId:'Europe/Madrid'});
   timer=setTimeout(()=>context.close().catch(()=>{}),45000);
  }
  let page;try{
   page=await federationPage(context,url,'h2.ntype');
   const actual=g.safeDetailURL(page.url(),t);
   const id=u=>[...new URL(u).searchParams].find(([k])=>['codacta','cod_acta'].includes(k.toLowerCase()))?.[1];
   if(!actual||id(actual)!==id(url))throw Error('Acta redirigida');
   await page.waitForLoadState('load',{timeout:12000});
   await page.evaluate(()=>document.fonts?.ready.then(()=>true));
   await page.waitForTimeout(1000);
   const a=await page.evaluate(g.readFederationActa);
   await page.waitForTimeout(600);
   const b=await page.evaluate(g.readFederationActa);
   if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Acta inestable');
   return b;
  }finally{if(page)await page.close().catch(()=>{})}
 });
 const corrected=matches.slice(),changed=[];
 try{
  for(const {index,m,url} of candidates.slice(0,3)){
   try{
    const p=await read(url,m);
    if(!Array.isArray(p?.score)||p.score.length!==2||!p.score.every(n=>Number.isInteger(n)&&n>=0&&n<=999))continue;
    const score=p.score.join(' - ');
    // If the calendar already agrees with the table, only fill its goal sheet,
    // never replace its score with a different reading.
    if(alreadyValid&&score!==m.score)continue;
    // Do not turn a nonzero result into a possibly misread 0-0 without evidence.
    if(score==='0 - 0'&&m.score!==score)continue;
    if(!alreadyValid&&score===m.score)continue;
    const candidate={...m,score,matchUrl:url,scoreValidation:'Acta oficial RFEF contrastada con clasificación',scoreVerifiedAt:new Date().toISOString()};
    // The existing parser verifies season, round, date, both teams, scoring
    // progression and minutes, and removes all rival player names.
    const goals=g.parseFederationDetails(p,candidate,t,url);
    for(const key of ['goalDetails','goalError','goalAttemptAt','goalAttemptVersion','statsDetails','statsAttemptAt','statsAttemptVersion'])delete candidate[key];
    candidate.goalDetails=goals;
    corrected[index]=candidate;changed.push({round:m.round,from:m.score,to:score});
    if(!alreadyValid&&validateScoreTotals(corrected,table).ok)break;
   }catch(e){if(!options.readActa)console.log('Acta de contraste '+t.name+' J'+m.round+': no validada')}
  }
  return changed.length&&validateScoreTotals(corrected,table).ok?{matches:corrected,changed}:null;
 }finally{if(timer)clearTimeout(timer);if(context)await context.close().catch(()=>{})}
}
// Fuente secundaria de contraste (no sustituye la identificación, fechas, campos
// ni clasificación de RFEF). Registro explícito de temporada y grupo; sin buscar por texto.
const LP = {
 'cordoba-femenino': {
  competition:'26763', rounds:26, url:'https://www.lapreferente.com/C26763-1/segunda-federacion--grupo-3/calendario.html',
  aliases:[
   ['EM Féminas Soliss Fuensalida','E.M.F. Fuensalida'],
   ['Guiniguada Apolinario CD','CD Guiniguada'],
   ['CF Pozuelo de Alarcón','C.F. Pozuelo'],
   ['CDB FF Olympia Las Rozas','Olympia Las Rozas'],
   ['Cacereño Femenino Atlético','Cacereño Femenino'],
   ['CD Sporting Club','Sporting de Huelva'],
   ['Sección Deportiva Fundación Real Betis Balompié','Fundación Real Betis'],
   ['CD Getafe Femenino','Getafe Femenino'],
   ['CD Femarguin Spar Gran Canaria','C.D. Femarguín']
  ]
 },
 'juvenil-a': {
  competition:'26720', rounds:34, url:'https://www.lapreferente.com/C26720-1/division-de-honor-grupo-4/calendario.html',
  aliases:[
   ['Atlético Melilla CF','Atlético Melilla'],
   ['Real Betis Balompié','Real Betis'],
   ['Arenas de Armilla Cultura y Deporte CF','Arenas de Armilla'],
   ['CF Alhendín Balompié','Alhendín Balompié']
  ]
 }
};
function extractLaPreferente({competition,rounds,season}){
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const text=e=>(e?.innerText||'').replace(/\s+/g,' ').trim();
 const isOwn=s=>norm(s)==='cordobacf';
 const seasonOk=[...document.querySelectorAll('select')].some(s=>text(s.selectedOptions?.[0])==='Temp. '+season.replace('-','/'));
 const matches=new Map();
 let issue=null;
 for(const table of document.querySelectorAll('table[id^="panelResultados"]')){
  const id=String(table.id).match(/^panelResultados(\d+)-(\d+)$/);
  if(!id||id[1]!==competition)continue;
  const round=Number(id[2]);
  if(round<1||round>rounds||!new RegExp('JORNADA\\s+'+round+'\\s*-','i').test(text(table.rows[0])))continue;
  const ownRows=[...table.rows].slice(1).map(row=>[...row.cells].map(text)).filter(c=>c.length===3&&isOwn(c[0])!==isOwn(c[2]));
  if(ownRows.length!==1){issue='Jornada sin encuentro inequívoco: '+round;continue}
  const [home,raw,away]=ownRows[0], hit=raw.match(/^(\d+)\s*[-–]\s*(\d+)$/);
  // Nunca se confunde D-12:00, guiones, datos pendientes o marcadores parciales con un resultado.
  const candidate={round,home,away,ownHome:isOwn(home),ownAway:isOwn(away),score:hit?hit[1]+' - '+hit[2]:null};
  const previous=matches.get(round);
  if(previous&&JSON.stringify(candidate)!==JSON.stringify(previous)){issue='Lecturas duplicadas incompatibles: '+round;continue}
  matches.set(round,candidate);
 }
 return {validSeason:seasonOk,recognized:matches.size,matches:[...matches.values()].sort((a,b)=>a.round-b.round),issue,source:location.href};
}
function reconcileRfefWithSecondary(parsed,secondary,table,teamId){
 const cfg=LP[teamId];
 if(!cfg||!parsed?.validSeason||parsed.recognized!==cfg.rounds||!secondary?.validSeason||secondary.issue||secondary.recognized!==cfg.rounds||parsed.matches.length!==cfg.rounds||secondary.matches.length!==cfg.rounds)return null;
 const matchesByRound=new Map(secondary.matches.map(m=>[m.round,m]));
 if(matchesByRound.size!==cfg.rounds||new Set(parsed.matches.map(m=>m.round)).size!==cfg.rounds)return null;
 const canonical=new Map(cfg.aliases.map(([rfef,lp])=>[normal(lp),normal(rfef)]));
 const same=(official,alternate)=>normal(official)===(canonical.get(normal(alternate))||normal(alternate));
 const out=[];
 let corrected=0;
 for(const official of parsed.matches){
  const alt=matchesByRound.get(official.round);
  if(!alt||!same(official.home,alt.home)||!same(official.away,alt.away)||official.ownHome!==alt.ownHome||official.ownAway!==alt.ownAway)return null;
  // Se requieren resultados publicados en ambos sitios. Si una fuente va
  // adelantada o atrasada, se conserva la caché en vez de adivinar.
  if(Boolean(official.score)!==Boolean(alt.score))return null;
  if(official.score){
   if(official.status!=='Resultado publicado'||!/^\d+ - \d+$/.test(alt.score))return null;
   const changed=official.score!==alt.score;
   if(changed)corrected++;
   out.push({...official,score:alt.score,scoreValidation:'Contraste LaPreferente y clasificación RFEF',scoreContrast:cfg.url,scoreCheckedAt:new Date().toISOString()});
  }else out.push({...official});
 }
 if(!validateScoreTotals(out,table).ok)return null;
 return {...parsed,matches:out,contrast:'LaPreferente',corrected};
}
async function loadLaPreferente(ctx,teamId){
 const cfg=LP[teamId];if(!cfg)throw Error('Sin fuente secundaria registrada');
 const page=await ctx.newPage();
 try{
  // Una sola consulta pública por equipo y ejecución; no se reintenta ante una denegación.
  const response=await page.goto(cfg.url,{waitUntil:'domcontentloaded',timeout:22000});
  if(!response?.ok()||new URL(page.url()).origin!==new URL(cfg.url).origin||new URL(page.url()).pathname!==new URL(cfg.url).pathname)throw Error('LaPreferente no disponible');
  await page.locator('table[id^="panelResultados'+cfg.competition+'-"]').first().waitFor({state:'visible',timeout:10000});
  const result=await page.evaluate(extractLaPreferente,{competition:cfg.competition,rounds:cfg.rounds,season:SEASON});
  if(!result.validSeason||result.issue||result.recognized!==cfg.rounds)throw Error('LaPreferente: calendario incompleto o temporada incorrecta');
  return result;
 }finally{await page.close()}
}

async function readVerifiedRfefCalendar(page,params,table,previous,contrast){
 if(!Array.isArray(table)||table.filter(r=>r.own).length!==1)throw Error('RFEF: clasificación oficial no disponible para validar marcadores');
 await page.waitForLoadState('load',{timeout:25000});
 await page.evaluate(()=>document.fonts?.ready.then(()=>true));
 await page.waitForTimeout(8000);
 const fingerprint=p=>JSON.stringify(p.matches.map(m=>[m.round,m.home,m.away,m.score,m.status,m.rawDate,m.time]));
 let lastKey=null,stable=0,detail='Sin respuesta',secondary=null,contrastAttempted=false,badReadings=0;
 for(let attempt=0;attempt<12;attempt++){
  const p=await page.evaluate(extractCalendar,params);
  if(!p.validSeason||!p.recognized){stable=0;lastKey=null;detail='Formato o temporada no reconocidos'}
  else{
   const valid=validateScoreTotals(p.matches,table).ok;
   const oldByRound=new Map((previous?.value||[]).map(m=>[m.round,m]));
   const historicalMismatch=p.matches.some(m=>{
    const old=oldByRound.get(m.round);
    return old?.score&&m.score&&old.score!==m.score&&normal(old.home)===normal(m.home)&&normal(old.away)===normal(m.away);
   });
   const discrepancy=!valid||historicalMismatch;
   if(discrepancy)badReadings++;
   // Primero la fuente oficial. Si tres lecturas discrepan de la tabla o de
   // marcadores anteriores, se realiza un único contraste secundario.
   if(discrepancy&&badReadings>=3&&contrast&&!contrastAttempted){
    contrastAttempted=true;
    try{secondary=await contrast.load()}catch(e){console.warn('Contraste '+contrast.teamId+': '+e.message)}
   }
   const compared=secondary?reconcileRfefWithSecondary(p,secondary,table,contrast.teamId):null;
   const reconciled=reconcileRfefWithPrevious(p,previous,table);
   // Si ha fallado el contraste, no reemplazar un marcador histórico
   // contradictorio sin confirmación. Se mantienen los últimos datos válidos.
   const candidate=compared||(!contrast||!discrepancy?reconciled||(valid?p:null):contrastAttempted?reconciled||(valid&&!historicalMismatch?p:null):null);
   if(candidate){
    const key=fingerprint(candidate);
    stable=key===lastKey?stable+1:1;lastKey=key;
    if(stable>=3){
     if(candidate.contrast)console.log('Contraste '+contrast.teamId+': '+candidate.corrected+' discrepancias conciliadas con RFEF');
     return candidate;
    }
    detail='Esperando estabilidad de los marcadores';
   }else{stable=0;lastKey=null;detail=validateScoreTotals(p.matches,table).detail}
  }
  if(attempt<11)await page.waitForTimeout(2000);
 }
 throw Error('RFEF: resultados no conciliados con la clasificación oficial ('+detail+'). Se conservan los últimos datos verificados.');
}
async function federation(t,previous){
 let ctx;
 try{
 const browser=await getBrowser();ctx=await browser.newContext({locale:'es-ES',timezoneId:'Europe/Madrid'});
 const params={registeredName:t.registeredName,season:SEASON};
 let fixtures,table,calendarUrl=t.urls.calendar,retiredTeams=[];
 try{
  const page=await federationPage(ctx,t.urls.table,'table');
  try{
   // El calendario de RFEF enlazado desde la clasificación incluye la jornada dinámica.
   const cal=page.getByText('Ver Calendario',{exact:true});
   if(t.provider==='RFEF'&&await cal.count()){
    const raw=await cal.first().getAttribute('href');
    if(raw){const u=new URL(raw,page.url());const configured=new URL(t.urls.calendar);if(u.origin===configured.origin&&u.searchParams.get('codcompeticion')===t.competitionId&&u.searchParams.get('codgrupo')===t.groupId){u.searchParams.set('CDetalle','1');calendarUrl=u.href}}
   }
   const p=await page.evaluate(extractTable,params);
   if(!p.validSeason||p.table.filter(r=>r.own).length!==1)throw Error('La clasificación no contiene de forma inequívoca al equipo de esta temporada');
   table={value:p.table};retiredTeams=p.retiredTeams||[];
  }finally{await page.close()}
 }catch(e){table={error:e.message}}
 try{
  const page=await federationPage(ctx,t.provider==='RFAF'?t.urls.team:calendarUrl,'table');
  try{
   // Si RFEF abre el resumen, utilizar su control oficial de versión extendida.
   if(t.provider==='RFEF'){
    const extended=page.getByText('Versión Extendida',{exact:true});
    if(await extended.count())await extended.first().click({timeout:10000});
   }
   const contrast=process.env.AGENDA_CONTRASTE_LP==='1'&&LP[t.id]?{teamId:t.id,load:()=>loadLaPreferente(ctx,t.id)}:null;
   const parsed=t.provider==='RFEF'?await readVerifiedRfefCalendar(page,params,table.value,previous?.fixtures,contrast):await page.evaluate(extractRfafTeam,params);
   if(!parsed.validSeason||parsed.recognized===0)throw Error('Formato o temporada del calendario no reconocido');
   const today=localDate(new Date());
   const normalized=parsed.matches.map(m=>{const date=validDate(m.rawDate);return {...m,id:t.id+'-j'+m.round,date,dateType:m.time?'confirmada':m.dateType==='jornada'?'jornada':'prevista',status:!m.score&&date&&date<today&&m.status==='Programado'?'Resultado pendiente':m.status}});
   const ms=applyConfirmedWithdrawals(normalized,table.value,retiredTeams,previous?.fixtures,t.urls.table);
   if(!ms.length||new Set(ms.map(m=>m.round)).size!==ms.length)throw Error('Partidos no identificados de forma inequívoca');
   // Hay temporadas con jornada de descanso sin fecha. No fingimos un partido.
   fixtures={value:ms.sort(sortMatches)};
  }finally{await page.close()}
 }catch(e){fixtures={error:e.message}}
 return {fixtures,table};
 }catch(e){return {fixtures:{error:e.message},table:{error:e.message}}}
 finally{if(ctx)await ctx.close()}
}
async function loadTeam(t,previous){return t.provider==='LALIGA'?laliga(t):federation(t,previous)}
module.exports={loadTeam,closeBrowser,getBrowser,federationPage,requestText,nextProps,parseLaligaMatches,parseLaligaTable,extractCalendar,extractRfafTeam,extractTable,applyConfirmedWithdrawals,validDate,localDate,localTime,sortMatches,normal,own,validateScoreTotals,readVerifiedRfefCalendar,reconcileRfefWithPrevious,reconcileRfefActas,extractLaPreferente,reconcileRfefWithSecondary,LP};
