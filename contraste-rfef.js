'use strict';
// Contraste oficial de Segunda División 26/27. El calendario, el marcador,
// las alineaciones, los cambios y los nombres públicos siguen siendo LALIGA.
// Solo el acta identificada de RFEF puede sustituir goles y tarjetas.
const stats=require('./estadisticas');
const {SEASON,FED_SEASON}=require('./providers');
const VERSION=1;
const BASE='https://resultados.rfef.es/pnfg/NPcd/';
const COMP='33836086',GROUP='33836087',CLUB='206105';
const clean=x=>String(x??'').normalize('NFC').replace(/\s+/g,' ').trim();
const norm=x=>clean(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const validDate=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const aliases=new Map([
 ['albacetebp','Albacete Balompié'],['cesabadell','CE Sabadell FC'],
 ['celtafortuna','RC Celta Fortuna'],['rsociedadb','Real Sociedad de Fútbol SAD "B"'],
 ['realsporting','Real Sporting de Gijón']
]);
const federationName=name=>aliases.get(norm(name))||name;
const identity=m=>({...m,home:federationName(m.home),away:federationName(m.away)});
const isLaligaURL=raw=>{try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname.replace(/^www\./,'')==='laliga.com'&&!u.username&&!u.password&&!u.port&&/^\/partido\/temporada-2026-2027-laliga-hypermotion-[a-z0-9-]+$/.test(u.pathname)}catch{return false}};
function officialURL(raw){
 try{
  const u=new URL(raw);
  if(u.protocol!=='https:'||u.hostname!=='resultados.rfef.es'||u.username||u.password||u.port||!/^\/pnfg\/NPcd\/NFG_CmpPartido$/i.test(u.pathname))return null;
  const ids=[...u.searchParams].filter(([k])=>/^cod_?acta$/i.test(k)).map(([,v])=>v);
  if(!ids.length||!ids.every(v=>/^\d+$/.test(v)&&v===ids[0]))return null;
  return u.href;
 }catch{return null}
}
function actId(raw){const u=new URL(officialURL(raw));return [...u.searchParams].find(([k])=>/^cod_?acta$/i.test(k))[1]}
function journeyURL(round){
 if(!Number.isInteger(Number(round))||Number(round)<1||Number(round)>42)throw Error('JORNADA_RFEF_INVALIDA');
 const u=new URL('NFG_CmpJornada',BASE);
 u.search=new URLSearchParams({cod_primaria:'1000120',CodTemporada:FED_SEASON,CodGrupo:GROUP,CodCompeticion:COMP,CodJornada:String(round)});return u.href
}
function verifiedGoals(m){return m.officialContrast?.version===VERSION&&m.officialContrast.goals===true&&!!officialURL(m.officialContrast.source)&&officialURL(m.goalDetails?.source)===officialURL(m.officialContrast.source)&&validDate(m.officialContrast.verifiedAt)}
function verifiedCards(m,t){return m.officialContrast?.version===VERSION&&m.officialContrast.cards===true&&!!officialURL(m.officialContrast.source)&&validDate(m.officialContrast.verifiedAt)&&stats.validStats(m.statsDetails,t,m)&&m.statsDetails.cards}
function restoreContrast(copy,prev){
 const o=prev.officialContrast,url=officialURL(o?.source);
 if(o?.version===VERSION&&url&&validDate(o.verifiedAt)){
  copy.officialContrast={version:VERSION,source:url,verifiedAt:o.verifiedAt,goals:!!(o.goals&&officialURL(copy.goalDetails?.source)===url),cards:!!(o.cards&&copy.statsDetails?.cards)};
 }
 // La espera solo afecta al contraste, nunca a otras fichas.
 if(validDate(prev.officialContrastAttemptAt))copy.officialContrastAttemptAt=prev.officialContrastAttemptAt;
}
function nameTokens(x){return new Set(clean(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=4))}
function crossRoster(fed,ll){
 if(!Array.isArray(fed)||!Array.isArray(ll)||fed.length!==ll.length||fed.length<11)return null;
 const numbers=new Map(),fedNumbers=new Set();
 for(const x of ll){if(!Number.isInteger(x.number)||numbers.has(x.number))return null;numbers.set(x.number,x)}
 const byAlias=new Map(),byName=new Map(),byNumber=new Map();
 for(const f of fed){
  const n=numbers.get(f.number);
  if(!n||fedNumbers.has(f.number)||n.starter!==f.starter||!f.name)return null;
  const ft=nameTokens(f.name),lt=new Set([...nameTokens(n.fullName),...nameTokens(n.name)]);
  // Dorsal único en el mismo partido, convocatoria completa y rol coincidente;
  // además exige al menos una palabra significativa común del nombre real.
  if(![...ft].some(x=>lt.has(x)))return null;
  fedNumbers.add(f.number);byAlias.set(f.person,n);byName.set(norm(f.name),n);byNumber.set(f.number,f);
 }
 return {byAlias,byName,byNumber};
}
// Comprobación independiente de las amonestaciones/expulsiones en INCIDENCIAS.
// Solo devuelve dorsal y naturaleza de la sanción del propio equipo.
function readPlayerIncidents({ownName,otherName}){
 const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const text=e=>(e?.innerText||'').replace(/\s+/g,' ').trim();
 const heads=[...document.querySelectorAll('h4')].filter(x=>norm(text(x))==='jugadores');
 if(heads.length!==1)return null;
 const tab=heads[0].closest('table');if(!tab)return null;
 const rows=[...tab.rows],out={yellow:[],red:[]};let sections=0;
 for(let i=0;i<rows.length;i++){
  const label=norm(text(rows[i])),key=label==='amonestaciones'?'yellow':label==='expulsiones'?'red':null;
  if(!key)continue;
  sections++;const next=rows[i+1];if(!next)return null;
  if(norm(text(next))==='ninguna')continue;
  const inner=[...next.querySelectorAll('table tr')].filter(r=>![...r.cells].some(c=>c.querySelector('table')));
  if(!inner.length)return null;
  for(const row of inner){
   const line=text(row),colon=line.indexOf(':');if(colon<0)return null;
   const side=norm(line.slice(0,colon));
   if(side===norm(otherName))continue;
   if(side!==norm(ownName))return null;
   const m=line.slice(colon+1).match(/jugador(?:a)?\s*\((\d{1,3})\)\s+.+?\s+fue\s+(amonestad[oa]|expulsad[oa])\b/i);
   if(!m||key==='yellow'&&!/^amonestad/i.test(m[2])||key==='red'&&!/^expulsad/i.test(m[2]))return null;
   out[key].push(Number(m[1]));
  }
 }
 return sections===2?out:null;
}
function cardsMatchIncidents(parsed,cross,inc){
 if(!inc||!Array.isArray(inc.yellow)||!Array.isArray(inc.red)||!parsed.detail?.cards)return false;
 const y=new Map(),r=new Map();
 for(const [list,map] of [[inc.yellow,y],[inc.red,r]])for(const n of list){if(!cross.byNumber.has(n))return false;map.set(n,(map.get(n)||0)+1)}
 const persons=new Map(parsed.detail.players.map(x=>[norm(x.name),x]));
 for(const [n,p] of cross.byNumber){
  const card=persons.get(norm(p.name));if(!card)return false;
  const yellow=y.get(n)||0,red=r.get(n)||0;
  // Una expulsión por doble amarilla puede expresarse como dos amonestaciones
  // o una primera amarilla más una expulsión. No contar dirigentes/técnicos.
  if(card.yellow===2&&card.red===1){if(!((yellow===2&&(red===0||red===1))||(yellow===1&&red===1)))return false}
  else if(card.yellow!==yellow||card.red!==red)return false;
 }
 return true;
}
function applyContrast(t,m,p,acta,structure,inc,url,llUrl,{cardsEnabled=stats.allows(t)}={}){
 const g=require('./goleadores'),safe=officialURL(url),f=identity(m);
 if(!safe||!isLaligaURL(llUrl))throw Error('ACTA_RFEF_URL_INVALIDA');
 // Validar el ID y la identidad LALIGA incluso si su lista de goles es incompleta.
 g.validateLaligaMatch(p,m,t,llUrl);
 if(!/Campeonato Nacional de Liga de Segunda División/i.test(acta?.competition||''))throw Error('ACTA_RFEF_COMPETICION_INCORRECTA');
 const fedTeam={...t,provider:'RFEF',teamCode:CLUB},fed=stats.parseFederationStats(structure,fedTeam,f,safe,true);
 const llRoster=stats.extractLaligaRoster(p,t,m);
 const cross=crossRoster(fed.inputs?.roster,llRoster);
 if(!cross)throw Error('ACTA_RFEF_CONVOCATORIA_NO_INEQUIVOCA');
 // Valida temporada, fecha, jornada, ambos equipos y resultado con el lector
 // ya usado para los otros equipos. No se modifica nunca el marcador LALIGA.
 const goals=g.parseFederationDetails(acta,f,fedTeam,safe);
 for(const e of goals.events){
  if(e.name){const who=cross.byName.get(norm(e.name));if(!who)throw Error('ACTA_RFEF_GOLEADOR_NO_IDENTIFICADO');e.name=who.name}
 }
 let individual=null,warnings=[];
 if(cardsEnabled){
  if(!cardsMatchIncidents(fed,cross,inc))warnings.push('ACTA_RFEF_TARJETAS_NO_CONCILIADAS');
  else{
   const events=fed.inputs.cards.map(e=>({person:cross.byAlias.get(e.person)?.person,kind:e.kind,minute:e.minute}));
   if(events.some(e=>!e.person))warnings.push('ACTA_RFEF_TARJETA_SIN_JUGADOR');
   else{
    const result=stats.parseLaligaStats(p,t,{...m,goalDetails:goals},llUrl,events);
    if(result.detail?.cards&&stats.validStats(result.detail,t,m)){individual=stats.sanitized(result.detail);warnings.push(...result.warnings)}
    else warnings.push('ACTA_RFEF_TARJETAS_NO_VALIDADAS');
   }
  }
 }
 return {goals,individual,warnings,source:safe};
}
function plan(teams,now,limit=2){
 const item=teams.find(x=>x.team.id==='cordoba-cf'&&x.team.provider==='LALIGA');
 if(!item||!Array.isArray(item.fixtures?.value)||![item.fixtures,item.table].some(x=>Array.isArray(x?.value)&&x.updatedAt&&!x.error))return [];
 const t=item.team;
 return item.fixtures.value.filter(m=>{
  if(m.status!=='Resultado publicado'||!m.score||m.ownHome===m.ownAway||!isLaligaURL(m.matchUrl))return false;
  const age=now-Date.parse(m.date+'T12:00:00Z'),waiting=age<7*86400000?2*3600000:12*3600000;
  if(validDate(m.officialContrastAttemptAt)&&now-Date.parse(m.officialContrastAttemptAt)<waiting)return false;
  const complete=verifiedGoals(m)&&(!stats.allows(t)||verifiedCards(m,t));
  if(!complete)return true;
  return now-Date.parse(m.officialContrast.verifiedAt)>(age<7*86400000?24:14*24)*3600000;
 }).sort((a,b)=>{
  const missing=m=>Number(!verifiedGoals(m)||stats.allows(t)&&!verifiedCards(m,t));
  return missing(b)-missing(a)||(b.date||'').localeCompare(a.date||'');
 }).slice(0,limit).map(m=>({t,m}));
}
async function load(t,m,ctx,helpers){
 const g=require('./goleadores'),f=identity(m),j=journeyURL(m.round);let page;
 try{
  page=await helpers.federationPage(ctx,j,'table');
  const here=new URL(page.url()),want=new URL(j),param=u=>new Map([...u.searchParams].map(([k,v])=>[k.toLowerCase(),v]));
  const a=param(here),b=param(want);
  if(here.hostname!==want.hostname||here.pathname!==want.pathname||!['codtemporada','codgrupo','codcompeticion','codjornada'].every(k=>a.get(k)===b.get(k)))throw Error('JORNADA_RFEF_INCORRECTA');
  // Esperar al enlace del calendario real, no a una tabla vacía.
  await page.locator('a[href*="NFG_CmpPartido"]').first().waitFor({state:'attached',timeout:12000});
  const found=await page.evaluate(g.findActa,{home:f.home,away:f.away,ownHome:m.ownHome,teamCode:CLUB,season:SEASON,round:m.round});
  const url=officialURL(found);if(!url)throw Error('ACTA_RFEF_NO_LOCALIZADA');
  await page.close();page=null;
  page=await helpers.federationPage(ctx,url,'h2.ntype');
  if(!officialURL(page.url())||actId(page.url())!==actId(url))throw Error('ACTA_RFEF_REDIRECCION');
  await page.waitForLoadState('load',{timeout:12000});
  await page.evaluate(()=>document.fonts?.ready.then(()=>true));
  const read=async()=>({
   acta:await page.evaluate(g.readFederationActa),
   roster:await page.evaluate(stats.readFederationStats,{home:f.home,away:f.away,ownSide:m.ownHome?'home':'away'}),
   incidents:await page.evaluate(readPlayerIncidents,{ownName:m.ownHome?f.home:f.away,otherName:m.ownHome?f.away:f.home})
  });
  const first=await read();await page.waitForTimeout(500);const second=await read();
  if(JSON.stringify(first)!==JSON.stringify(second))throw Error('ACTA_RFEF_INESTABLE');
  await page.close();page=null;
  const llUrl=m.matchUrl,html=await helpers.requestText(llUrl);
  const raw=html.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if(!raw)throw Error('LALIGA_FICHA_NO_DISPONIBLE');
  const p=JSON.parse(raw[1]).props?.pageProps;
  return applyContrast(t,m,p,second.acta,second.roster,second.incidents,url,llUrl);
 }finally{if(page)await page.close().catch(()=>{})}
}
async function refreshProfessional(teams,helpers,{now=Date.now(),limit=2,budgetMs=70000}={}){
 const report={consultadas:0,goles:0,tarjetas:0,pendientes:0,diagnostico:[]},queue=plan(teams,now,limit);if(!queue.length)return report;
 let ctx,timer;const stop=Date.now()+budgetMs;
 try{
  ctx=await (await helpers.getBrowser()).newContext({locale:'es-ES',timezoneId:'Europe/Madrid'});
  timer=setTimeout(()=>ctx.close().catch(()=>{}),Math.max(1,stop-Date.now()));
  let consecutiveFailures=0;
  for(const {t,m} of queue){
   if(Date.now()>stop-10000||consecutiveFailures>=2)break;
   report.consultadas++;m.officialContrastAttemptAt=new Date().toISOString();
   try{
    const result=await load(t,m,ctx,helpers),previous=m.officialContrast;
    m.goalDetails=result.goals;delete m.goalError;report.goles++;
    if(result.individual){m.statsDetails=stats.mergeStats(m.statsDetails,result.individual,t,m);report.tarjetas++}
    const retained=verifiedCards(m,t)&&previous?.source===result.source;
    m.officialContrast={version:VERSION,source:result.source,verifiedAt:new Date().toISOString(),goals:true,cards:!!result.individual||retained};
    if(stats.allows(t)&&!result.individual){report.pendientes++;report.diagnostico.push({jornada:m.round,motivo:result.warnings.join(', ')||'TARJETAS_PENDIENTES'})}
    // Si hay contradicción de los minutos no sobreescribirla con un valor inventado.
    if(result.individual&&!m.statsDetails?.minutes)report.diagnostico.push({jornada:m.round,motivo:'MINUTOS_PENDIENTES'});
    consecutiveFailures=0;
   }catch(e){
    consecutiveFailures++;report.pendientes++;
    const code=/^[A-Z_]{1,70}$/.test(e?.message||'')?e.message:'ACTA_RFEF_NO_VERIFICADA';
    report.diagnostico.push({jornada:m.round,motivo:code});
    // Mantener todos los datos previos, tanto de LALIGA como ya contrastados.
   }
  }
 }catch{report.diagnostico.push({motivo:'CONTRASTE_RFEF_APLAZADO'})}
 finally{if(timer)clearTimeout(timer);if(ctx)await ctx.close().catch(()=>{})}
 return report;
}
module.exports={VERSION,officialURL,isLaligaURL,journeyURL,federationName,verifiedGoals,verifiedCards,restoreContrast,crossRoster,readPlayerIncidents,cardsMatchIncidents,applyContrast,plan,refreshProfessional};
