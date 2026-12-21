'use strict';
// Estadísticas de la competición liguera. Solo se guardan jugadores del Córdoba CF.
// La falta de campos no invalida calendarios, resultados, clasificación ni goleadores.
const VERSION=1; // Formato de datos: conservar las estadísticas ya validadas.
const QUERY_VERSION=5; // Reintentar fichas pendientes con verificación independiente de los goles.
const long=new Set(['cordoba-cf','cordoba-b','cordoba-femenino','senior-b-femenino','juvenil-a','juvenil-b']);
const senior=new Set(['cordoba-cf','cordoba-b','cordoba-femenino','senior-b-femenino']);
// Activación voluntaria: la rama main puede recibir los archivos sin que
// una actualización programada publique estadísticas sin probar.
let activeFile=false;try{activeFile=JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'estadisticas-activo.json'),'utf8')).enabled===true}catch{}
const enabled=()=>process.env.AGENDA_ESTADISTICAS==='1'||(process.env.AGENDA_ESTADISTICAS!=='0'&&activeFile);
const allows=t=>enabled()&&(senior.has(t.id)||(process.env.AGENDA_GOLEADORES_CANTERA!=='0'&&process.env.AGENDA_ESTADISTICAS_CANTERA!=='0'));
const wantsMinutes=t=>long.has(t.id);
const clean=x=>String(x??'').normalize('NFC').replace(/\s+/g,' ').trim();
const normal=x=>clean(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const nameOK=x=>typeof x==='string'&&clean(x).length>1&&clean(x).length<=150&&/\p{L}/u.test(x)&&!/^(?:sin nombre|desconocido|no identificado|jugador|futbolista)$/i.test(clean(x));
const stamp=x=>/^\d{1,3}(?:\+\d{1,2})?$/.test(String(x??''))&&Number(String(x).split('+')[0])<=120;
// Las actas federativas usan 999 para incidencias fuera del tiempo
// reglamentario (incluida una expulsión después del final observada en RFEF).
// Conservar el orden con 90+N, pero no descontar minutos del partido.
const isFederation=t=>t.provider==='RFEF'||t.provider==='RFAF';
const endCard=(t,x)=>isFederation(t)&&String(x)==='999';
const cardStamp=(t,x)=>stamp(x)||endCard(t,x);
// Conservar el orden de las incidencias: 95 y 90+5 representan el mismo minuto.
// El descuento de la primera parte conserva su posición anterior al minuto 46.
const timeValue=x=>{const [m,a]=String(x).split('+').map(Number);return m>90&&m<=120?90+(m-90+(a||0))/100:m+(a||0)/100};
const regulatory=x=>Math.min(90,Number(String(x).split('+')[0]));
const knownCard=icon=>{const s=clean(icon).toLowerCase();if(s==='tarj_amar.gif'||s==='yellow'||s==='yellowcard')return 'yellow';if(s==='tarj_roja.gif'||s==='red'||s==='redcard'||s==='straightred'||s==='straight red')return 'red';if(/^(?:secondyellow|secondyellowcard|yellowred|doubleyellow|2ndyellow|tarj_(?:doble_amar|segunda_amar|2amar)\.gif)$/.test(s.replace(/[ -]/g,'')))return 'second-yellow';return null};
const warning=(arr,code)=>{if(!arr.includes(code))arr.push(code)};
const validBool=x=>x===true||x===false;
function validStats(d,t,m){
 if(!d||d.version!==VERSION||!d.source||typeof d.source!=='string'||!Number.isFinite(Date.parse(d.verifiedAt))||!Array.isArray(d.players)||!d.players.length||d.players.length>30||!['lineup','participation','cards','minutes'].every(k=>validBool(d[k]))||!d.lineup||(!wantsMinutes(t)&&d.minutes))return false;
 const n=d.players.filter(p=>p.starter===true).length;
 if(n!==(t.id.startsWith('alevin-')||t.id.startsWith('benjamin-')||t.id.startsWith('prebenjamin-')?7:11))return false;
 if(new Set(d.players.map(p=>normal(p.name))).size!==d.players.length)return false;
 return d.players.every(p=>nameOK(p.name)&&validBool(p.starter)&&(p.played===null||validBool(p.played))&&(!p.starter||p.played===true)&&(p.minutes===null||(Number.isInteger(p.minutes)&&p.minutes>=0&&p.minutes<=90))&&(!d.minutes||p.minutes!==null)&&(!d.participation||p.played!==null)&&(!d.cards||(Number.isInteger(p.yellow)&&p.yellow>=0&&p.yellow<=2&&Number.isInteger(p.red)&&p.red>=0&&p.red<=1&&(p.yellow!==2||p.red===1)))&&(d.cards||p.yellow===null&&p.red===null)&&(!d.minutes||p.played!==null)&&(!p.played?!p.minutes:true));
}
function sanitized(d){return {version:VERSION,source:d.source,verifiedAt:d.verifiedAt,lineup:true,participation:d.participation,cards:d.cards,minutes:d.minutes,players:d.players.map(p=>({name:clean(p.name),starter:p.starter,played:p.played,minutes:p.minutes,yellow:p.yellow,red:p.red}))}}
function complete(d,t){return !!d&&d.lineup&&d.cards&&(!wantsMinutes(t)||d.minutes&&d.participation)}
// Se conserva la mejor instantánea validada por campo. No se conserva una alineación
// si cambia el conjunto de nombres/titularidades de ese mismo partido.
function mergeStats(old,next,t,m){
 if(!validStats(next,t,m))return old;
 if(!validStats(old,t,m))return sanitized(next);
 const key=d=>d.players.map(p=>normal(p.name)+':'+p.starter).sort().join('|');
 if(key(old)!==key(next))return sanitized(next);
 const previous=new Map(old.players.map(p=>[normal(p.name),p]));
 const sameCards=!next.cards||next.players.every(p=>p.red===previous.get(normal(p.name)).red);
 const samePj=!next.participation||next.players.every(p=>p.played===previous.get(normal(p.name)).played);
 const keepMinutes=old.minutes&&!next.minutes&&sameCards&&samePj,keepCards=old.cards&&!next.cards,keepPj=old.participation&&!next.participation;
 const merged={...next,minutes:next.minutes||keepMinutes,cards:next.cards||keepCards,participation:next.participation||keepPj,players:next.players.map(p=>{
  const q=previous.get(normal(p.name));return {...p,played:keepPj?q.played:p.played===null&&q.played===true?true:p.played,minutes:keepMinutes?q.minutes:p.minutes,yellow:keepCards?q.yellow:p.yellow,red:keepCards?q.red:p.red};
 })};
 return validStats(merged,t,m)?sanitized(merged):sanitized(next);
}
// Computa los campos de los jugadores sin imputar minutos ni apariciones desconocidas.
function buildStats(t,m,url,roster,pairs,events,{subsComplete=false,cardsComplete=false,warnings=[]}={}){
 const by=new Map(roster.map(p=>[p.person,{name:clean(p.name),starter:p.starter,played:p.starter?true:null,minutes:null,yellow:null,red:null}]));
 const ownSide=m.ownHome?'home':'away';
 if(by.size!==roster.length||new Set(roster.map(p=>normal(p.name))).size!==roster.length||roster.some(p=>!nameOK(p.name)||!validBool(p.starter)))return {detail:null,warnings:['ALINEACION_NO_INEQUIVOCA']};
 const starterCount=roster.filter(p=>p.starter).length;
 const expected=/^(alevin|benjamin|prebenjamin)-/.test(t.id)?7:11;
 if(starterCount!==expected)return {detail:null,warnings:['NUMERO_TITULARES_INCORRECTO']};
 // Los goles nominativos previamente verificados también prueban que el jugador participó.
 for(const g of m.goalDetails?.events||[]){if(g.side!==ownSide||g.type==='own-goal'||!g.name)continue;const found=roster.filter(p=>normal(p.name)===normal(g.name));if(found.length===1)by.get(found[0].person).played=true}
 for(const s of pairs){if(by.has(s.in))by.get(s.in).played=true;if(by.has(s.out))by.get(s.out).played=true}
 if(subsComplete&&wantsMinutes(t)){
  const active=new Set(roster.filter(p=>p.starter).map(p=>p.person)),ever=new Set(active);
  for(const s of [...pairs].sort((a,b)=>timeValue(a.minute)-timeValue(b.minute))){
   if(!stamp(s.minute)||!active.has(s.out)||ever.has(s.in)||!by.has(s.in)){subsComplete=false;warning(warnings,'CAMBIOS_INCOMPATIBLES');break}
   active.delete(s.out);active.add(s.in);ever.add(s.in);
  }
  if([...by].some(([id,p])=>p.played===true&&!ever.has(id))){subsComplete=false;warning(warnings,'PARTICIPACION_INCOMPATIBLE')}
  if(subsComplete)for(const p of by.values())if(p.played===null)p.played=false
 }
 let participation=[...by.values()].every(p=>p.played!==null);
 // Tarjetas: una segunda amarilla implica expulsión, aunque la fuente no muestre
 // un icono de roja adicional (caso observado en Córdoba Femenino). No duplicar rojas.
 const cardCounts=new Map(roster.map(p=>[p.person,{yellow:0,red:0,redAt:null}]));
 // Una expulsión puede venir como dos amarillas, como segunda amarilla, o
 // además con una fila de roja. Agrupar por futbolista evita contarla dos veces
 // y hace independiente el orden de filas del mismo minuto.
 const eventsByPerson=new Map(),keys=new Set();
 for(const ev of events){
  if(!cardCounts.has(ev.person)||!cardStamp(t,ev.minute)||!['yellow','red','second-yellow'].includes(ev.kind)){
   cardsComplete=false;warning(warnings,'TARJETA_NO_INEQUIVOCA');continue
  }
  const key=ev.person+'|'+ev.minute+'|'+ev.kind;
  // Los identificadores LALIGA se validan en su lector. Las dos filas amarillas
  // federativas pueden tener el mismo minuto y representar dos amonestaciones.
  if(keys.has(key)&&ev.kind!=='yellow')continue;
  keys.add(key);
  if(!eventsByPerson.has(ev.person))eventsByPerson.set(ev.person,[]);
  eventsByPerson.get(ev.person).push(ev);
 }
 let cardTimelineOK=true;
 for(const [person,rows] of eventsByPerson){
  const c=cardCounts.get(person);
  rows.sort((a,b)=>timeValue(a.minute)-timeValue(b.minute));
  const yellows=rows.filter(e=>e.kind==='yellow');
  const seconds=rows.filter(e=>e.kind==='second-yellow');
  const reds=rows.filter(e=>e.kind==='red');
  if(yellows.length>2||seconds.length>1){
   cardsComplete=false;warning(warnings,'TARJETA_NO_INEQUIVOCA');continue
  }
  // Una segunda amarilla explícita ya acredita la doble amonestación.
  // Si el acta muestra también la segunda como amarilla normal, no sumar una tercera.
  c.yellow=seconds.length?2:yellows.length;
  const second=seconds[0]?.minute??yellows[1]?.minute??null;
  if(seconds.length&&yellows.length===2&&timeValue(yellows[1].minute)!==timeValue(second)){
   cardTimelineOK=false;warning(warnings,'SECUENCIA_TARJETAS_INCOMPATIBLE');
  }
  if(seconds.length&&yellows.some(e=>timeValue(e.minute)>timeValue(second))){
   cardTimelineOK=false;warning(warnings,'SECUENCIA_TARJETAS_INCOMPATIBLE');
  }
  const redTimes=[...(second?[second]:[]),...reds.map(e=>e.minute)].sort((a,b)=>timeValue(a)-timeValue(b));
  if(redTimes.length){c.red=1;c.redAt=redTimes[0]}
  // Una roja posterior a la doble amarilla puede ser representación redundante.
  // Si la roja precede a una amarilla, o hay dos rojas directas en minutos
  // distintos, el número de expulsiones sigue siendo uno, pero no sus minutos.
  if(c.redAt&&(yellows.some(e=>timeValue(e.minute)>timeValue(c.redAt))||
      seconds.some(e=>timeValue(e.minute)>timeValue(c.redAt))||
      (!second&&new Set(reds.map(e=>e.minute)).size>1))){
   cardTimelineOK=false;warning(warnings,'SECUENCIA_TARJETAS_INCOMPATIBLE');
  }
 }
 if(cardsComplete)for(const [id,p] of by){const c=cardCounts.get(id);p.yellow=c.yellow;p.red=c.red}
 let minutes=false;
 if(wantsMinutes(t)&&subsComplete&&cardsComplete&&cardTimelineOK){
  const active=new Map(roster.filter(p=>p.starter).map(p=>[p.person,0])),ever=new Set(active.keys()),mins=new Map(roster.map(p=>[p.person,0]));
  const exp=[...cardCounts.entries()].filter(([,p])=>p.red&&!endCard(t,p.redAt)).map(([person,p])=>({kind:'red',person,minute:p.redAt}));
  const timeline=[...pairs.map(x=>({...x,kind:'sub'})),...exp];// Aceptar el descuento expresado como 91, 95, 90+5, etc.; regulatory
  // limita los minutos computados a 90, sin perder el orden de los hechos.
  let ok=timeline.every(x=>stamp(x.minute));
  // Si a una misma persona le afecta un cambio y una expulsión exactamente en
  // el mismo minuto y la fuente no indica el orden, no calcular minutos.
  if(exp.some(r=>pairs.some(s=>timeValue(s.minute)===timeValue(r.minute)&&(s.in===r.person||s.out===r.person))))ok=false;
  for(const e of timeline.sort((a,b)=>timeValue(a.minute)-timeValue(b.minute))){
   if(!ok)break;const at=regulatory(e.minute);
   if(e.kind==='sub'){
    if(!active.has(e.out)||ever.has(e.in)||!by.has(e.in)||!by.has(e.out)||at<active.get(e.out)){ok=false;break}
    mins.set(e.out,mins.get(e.out)+at-active.get(e.out));active.delete(e.out);active.set(e.in,at);ever.add(e.in);
   }else if(active.has(e.person)){
    const start=active.get(e.person);if(at<start){ok=false;break}mins.set(e.person,mins.get(e.person)+at-start);active.delete(e.person);
   }
  }
  if(ok){for(const [id,start] of active)mins.set(id,mins.get(id)+90-start);if([...mins.values()].some(n=>n<0||n>90)||[...mins.values()].reduce((a,b)=>a+b,0)>90*starterCount)ok=false}
  // Un goleador verificado que no estaba en el terreno según las sustituciones
  // revela que falta al menos un cambio: no publicar el cálculo.
  if(ok&&[...by].some(([id,p])=>p.played===true&&!ever.has(id)))ok=false;
  if(ok){minutes=true;participation=true;for(const [id,p] of by){p.minutes=mins.get(id);p.played=ever.has(id)}}else warning(warnings,'SECUENCIA_MINUTOS_INCOMPATIBLE');
 }
 if(wantsMinutes(t)&&!minutes&&!warnings.includes('SECUENCIA_MINUTOS_INCOMPATIBLE'))warning(warnings,'MINUTOS_PENDIENTES');
 if(!cardsComplete)warning(warnings,'TARJETAS_PENDIENTES');
 const detail={version:VERSION,source:url,verifiedAt:new Date().toISOString(),lineup:true,participation,cards:cardsComplete,minutes,players:[...by.values()]};
 return validStats(detail,t,m)?{detail:sanitized(detail),warnings}:{detail:null,warnings:['ESTADISTICAS_NO_VALIDAS']};
}
function readFederationStats({home,away,ownSide}){
 const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const text=e=>(e?.innerText||'').replace(/\u00a0/g,' ').trim();
 const wanted=new Map([['titulares','Titulares'],['suplentes','Suplentes'],['sustituciones','Sustituciones'],['tarjetas','Tarjetas']]);
 const headings=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6,.number')];
 const sections=headings.filter(e=>wanted.has(norm(text(e))));
 const aliases=new Map();
 function alias(value){const key=norm(value);if(!key)return null;if(!aliases.has(key))aliases.set(key,'J'+(aliases.size+1));return aliases.get(key)}
 const visible=e=>{for(let p=e;p;p=p.parentElement){let s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||s.opacity==='0')return false}return true};
 const preceding=(a,b)=>!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);
 const afterHeading=(h,row)=>preceding(h,row)&&!h.contains(row)&&!row.contains(h);
 const minute=(raw)=>{const s=String(raw||'').replace(/\s+/g,'');const m=s.match(/^\(?(\d{1,3})(?:['’](?:\+(\d{1,2}))?|\+(\d{1,2})['’]?)\)?$/);return m?m[1]+((m[2]||m[3])?'+'+(m[2]||m[3]):''):null};
 const roster=(r,includeName)=>{
  const cells=[...r.cells],num=text(cells[0]);
  if(![2,3].includes(cells.length)||!/^\d{1,3}$/.test(num))return null;
  const name=text(cells.at(-1));if(!name)return null;
  return {number:Number(num),person:alias(name),...(includeName?{name}:{})};
 };
 const substitution=(r)=>{
  const c=[...r.cells],icon=c.at(-1)?.querySelector('i');if(!icon)return null;
  const classes=[...icon.classList];
  const entry=classes.some(x=>['fa-arrow-left','fa-arrow-up-long','font-green-meadow'].includes(x));
  const exit=classes.some(x=>['fa-arrow-right','fa-arrow-down-long','font-red'].includes(x));
  if(entry===exit)return null;
  if(c.length===4||c.length===3&&/^\d{1,3}$/.test(text(c[0].querySelector('strong')))&&c[1].querySelector('strong')===null){
   // La RFEF imprime el minuto en una celda adicional de la primera fila.
   const shift=c.length===4?1:0;const num=text(c[shift]),name=text(c[shift+1]);
   if(!/^\d{1,3}$/.test(num)||!name)return null;
   const stamp=shift?minute(text(c[0])):null;if(shift&&!stamp)return null;
   return {direction:entry?'in':'out',number:Number(num),person:alias(name),minute:stamp,layout:'rfef'};
  }
  // La RFAF imprime el minuto en un span de la fila de salida.
  if(c.length!==3||!/^\d{1,3}$/.test(text(c[0])))return null;
  const stampText=text(c[1].querySelector('.font-blue'));const stamp=stampText?minute(stampText):null;
  if(stampText&&!stamp)return null;
  const name=text(c[1]).replace(stampText,'').trim();if(!name)return null;
  return {direction:entry?'in':'out',number:Number(text(c[0])),person:alias(name),minute:stamp,layout:'rfaf'};
 };
 function card(r){
  const c=[...r.cells];if(c.length!==2)return null;const image=c[0].querySelector('img');if(!image)return null;
  const stampText=text(c[1].querySelector('.font-blue')),stamp=minute(stampText);const name=text(c[1]).replace(stampText,'').trim();
  if(!stamp||!name)return null;
  // El archivo iconográfico se guarda solo como nombre del icono, no una URL.
  let icon='desconocido';try{const u=new URL(image.getAttribute('src'),location.href);const b=u.pathname.split('/').pop();if(/^[a-zA-Z0-9_.-]{1,60}\.(?:png|gif|jpe?g|svg|webp)$/i.test(b))icon=b}catch{}
  return {person:alias(name),minute:stamp,icon:icon.toLowerCase()};
 }
 const staff=new Set();
 const staffRole=/^(?:entrenador(?:a)?|segundo entrenador(?:a)?|delegado(?:a)?(?: (?:campo|equipo))?|preparador(?:a)? físico|fisioterapeuta|médico(?:a)?|auxiliar(?: técnico)?|monitor(?:a)?|encargado(?:a)? de material|ats|dUE)[:.]?$/i;
 for(const h of headings){
  if(!staffRole.test(text(h)))continue;
  const next=h.nextElementSibling;
  const value=next&&!headings.includes(next)?text(next):text(h.parentElement).replace(text(h),'').trim();
  if(value&&value.length<=150&&!/no presenta|sin entrenador|sin delegado/i.test(value)&&!value.includes('\n')&&/\p{L}/u.test(value))staff.add(alias(value));
 }
 const records=[];
 for(const h of sections){
  const label=wanted.get(norm(text(h))),idx=headings.indexOf(h);
  // Todas las filas posteriores al encabezado y anteriores al siguiente encabezado.
  // El antiguo lector se limitaba a la primera tabla hermana.
  const next=headings.slice(idx+1).find(x=>visible(x));
  const rows=[...document.querySelectorAll('tr')].filter(r=>visible(r)&&afterHeading(h,r)&&(!next||preceding(r,next)&&!r.contains(next))&&![...r.cells].some(c=>c.querySelector('table')));
  let sideHint=null;
  for(const x of headings.slice(0,idx)){const n=norm(text(x));if(n===norm(home))sideHint='home';if(n===norm(away))sideHint='away'}
  const parse=label==='Titulares'||label==='Suplentes'?r=>roster(r,sideHint===ownSide):label==='Sustituciones'?substitution:card;
  const data=rows.map(parse);
  records.push({section:label,sideHint,rowCount:rows.length,unrecognized:data.filter(x=>!x).length,rows:data.filter(Boolean)});
 }
 return {sections:records,staff:[...staff],headingCounts:Object.fromEntries([...wanted.values()].map(s=>[s,records.filter(r=>r.section===s).length]))};
}
function parseFederationStats(structure,t,m,url,includeInputs=false){
 const all=structure?.sections||[],lineups={home:[],away:[]},ownSide=m.ownHome?'home':'away',warnings=[];
 for(const label of ['Titulares','Suplentes']){
  const blocks=all.filter(s=>s.section===label);if(blocks.length!==2)return {detail:null,warnings:['SECCIONES_ALINEACION_INCOMPLETAS']};
  for(let i=0;i<2;i++){
   const h=i?'away':'home',s=blocks[i];if(s.unrecognized||s.sideHint!==h)return {detail:null,warnings:['IDENTIDAD_ALINEACION']};
   lineups[h].push(...s.rows.map(r=>({person:r.person,number:r.number,starter:label==='Titulares',...(h===ownSide?{name:r.name}:{})})));
  }
 }
 for(const side of ['home','away']){
  const list=lineups[side],n=list.filter(p=>p.starter).length;
  if(![7,11].includes(n)||new Set(list.map(p=>p.number)).size!==list.length||new Set(list.map(p=>p.person)).size!==list.length)return {detail:null,warnings:['ALINEACION_NO_INEQUIVOCA']};
 }
 const own=lineups[ownSide],rosters=Object.fromEntries(['home','away'].map(side=>[side,new Map(lineups[side].map(p=>[p.person,p]))]));
 const sidesFor=p=>['home','away'].filter(s=>{const r=rosters[s].get(p.person);return r&&(p.number===undefined||r.number===p.number)});
 let subOK=true,cardOK=true,ownBlock=false;const pairs=[],cards=[];
 for(const block of all.filter(s=>s.section==='Sustituciones')){
  const sides=new Set(block.rows.flatMap(sidesFor));const side=sides.size===1?[...sides][0]:null;
  if(side&&side!==ownSide)continue;
  if(block.unrecognized||!side||block.rows.some(r=>sidesFor(r).length!==1)||block.rows.length%2){subOK=false;warning(warnings,'CAMBIOS_NO_INEQUIVOCOS');continue}
  ownBlock=true;
  const blockPairs=[];let valid=true;
  for(let i=0;i+1<block.rows.length;i+=2){const u=block.rows[i],v=block.rows[i+1];const stamps=[u.minute,v.minute].filter(Boolean);if(u.direction!=='in'||v.direction!=='out'||!stamps.length||new Set(stamps).size!==1||!stamp(stamps[0])||u.person===v.person){valid=false;break}blockPairs.push({in:u.person,out:v.person,minute:stamps[0]})}
  if(valid)pairs.push(...blockPairs);else{subOK=false;warning(warnings,'PAREJA_CAMBIO_INCOMPLETA')}
 }
 for(const block of all.filter(s=>s.section==='Tarjetas')){
  // Las dos alineaciones (titulares y suplentes) ya se han validado completas.
  // Una tarjeta de una persona que no figura en ninguna lista corresponde al
  // cuerpo técnico/otro personal. No se guarda ni invalida las de jugadores.
  // Una fila ilegible o un nombre que coincide con AMBOS equipos sigue siendo
  // ambiguo: no inferimos quién recibió esa tarjeta.
  const rows=block.rows.map(r=>({r,sides:sidesFor(r)}));
  const playerRows=rows.filter(x=>x.sides.length);
  const clearlyRival=playerRows.length>0&&playerRows.every(x=>x.sides.length===1&&x.sides[0]!==ownSide);
  if(block.unrecognized&&!clearlyRival){cardOK=false;warning(warnings,'IDENTIDAD_TARJETA')}
  for(const {r,sides} of playerRows){
   if(sides.length!==1){cardOK=false;warning(warnings,'IDENTIDAD_TARJETA');continue}
   if(sides[0]!==ownSide)continue;
   const kind=knownCard(r.icon);
   if(!kind){cardOK=false;warning(warnings,'ICONO_TARJETA_NO_RECONOCIDO');continue}
   if(!cardStamp(t,r.minute)){cardOK=false;warning(warnings,'MINUTO_TARJETA_NO_RECONOCIDO');continue}
   cards.push({person:r.person,kind,minute:r.minute});
  }
 }
 const absentBench=own.every(p=>p.starter);
 // Las categorías de cambios volantes carecen habitualmente de su registro.
 // Nunca atribuir una aparición a todos los suplentes por figurar en acta.
 const subsComplete=wantsMinutes(t)&&subOK&&(ownBlock||absentBench);
 const result=buildStats(t,m,url,own,pairs,cards,{subsComplete,cardsComplete:cardOK,warnings});
 // Solo se exponen internamente los jugadores propios para el contraste profesional.
 return includeInputs?{...result,inputs:{roster:own,pairs,cards}}:result;
}
function llRoleKey(k){
 const n=normal(k);
 if(/^(?:starter|starters|starting|start|startlineup|firstlineup|field|fieldplayers|playing|playingplayers|on|lineupin|lineupon|startingxi|starting11|startingeleven|startxi|start11|startingelevens|firstxi|first11|initialeleven|initialxi|initial11|startinglineupplayers|lineupplayers|startingteamplayers|playersstarting|playersstarter|playersonfield|playersonthefield|playersonpitch|onfield|onpitch|onfieldplayers|firstlineupplayers|startlineup|firsts|lineupfirst|firstlineup|startingformationplayers|formationstarting|startinglineup|startingplayers|firsteleven|initial|initiallineup|initialplayers|initialteam|firstteam|firstlineup|first|regular|main|mainlineup|titular|titulares|once|onceinicial|lineuptitular|lineupstarting|startingteam|startingformation)$/.test(n))return true;
 if(/^(?:sub|subs|off|lineupoff|benchlineup|benchlineupplayers|sublineup|substitution|substitutions|substitute|substitutes|substituteplayers|playerssubstitute|playerssubstitutes|playersbench|playersonbench|benchplayers|benchplayer|substitutexi|substitute11|substituteeleven|substituteslineup|lineupsubstitutes|offfield|offpitch|offfieldplayers|substituteformation|reserveformation|substitutesplayers|second|seconds|lineupsecond|lineupreserve|lineupreserves|lineupsubstitute|substitutelineup|bench|benchplayers|benchlineup|reserve|reserves|reserveplayers|substituteplayers|replacement|replacements|suplente|suplentes|banquillo|secondary|secondteam)$/.test(n))return false;
 return null;
}
function llExplicitRole(v){
 for(const k of ['is_starter','isStarter','starter','is_starting','isStarting','starting','is_starting_player','titular'])if(typeof v?.[k]==='boolean')return v[k];
 for(const k of ['is_substitute','isSubstitute','substitute','is_bench','isBench','reserve'])if(typeof v?.[k]==='boolean')return !v[k];
 for(const k of ['role','status','type','lineup_type','lineupType','lineup_kind','lineupKind','player_type','playerType']){
  const value=typeof v?.[k]==='object'?v[k]?.name:v?.[k];if(typeof value==='string'){const role=llRoleKey(value);if(role!==null)return role}
 }
 return null;
}
function llPerson(v){
 const person=v?.person||v?.player?.person||v?.player||v?.lineup?.person||null;
 if(!person||typeof person!=='object')return null;
 const name=clean(person.nickname||person.name||person.full_name||person.fullName);
 const number=Number(v?.shirt_number??v?.shirtNumber??v?.number);
 return nameOK(name)?{name,person:person.id!==undefined&&person.id!==null?'ID'+String(person.id):'N'+normal(name),
  ...(Number.isInteger(number)&&number>0&&number<1000?{number}:{}),fullName:clean(person.name||person.full_name||person.fullName||name)}:null;
}
function llRoster(data,teamId){
 if(!data||typeof data!=='object')return null;
 const found=new Map(),seen=new Set();let visits=0,ambiguous=false;
 function walk(v,role=null,parentTeam=null,depth=0){
  if(!v||typeof v!=='object'||seen.has(v)||depth>12||++visits>5000)return;
  seen.add(v);if(Array.isArray(v)){for(const item of v)walk(item,role,parentTeam,depth+1);return}
  const ownTeam=v.team?.id??v.team_id??v.teamId??parentTeam;if(ownTeam!=null&&String(ownTeam)!==String(teamId))return;
  const explicit=llExplicitRole(v),r=explicit??role,player=llPerson(v);
  if(player&&r!==null){
   const old=found.get(player.person);
   if(old&&old.starter!==r)ambiguous=true;else found.set(player.person,{...player,starter:r});return;
  }
  for(const [key,value] of Object.entries(v)){
   if(!value||typeof value!=='object'||['team','person','coach','staff','manager','statistics','stats','images','photo'].includes(key))continue;
   const krole=llRoleKey(key);walk(value,krole===null?r:krole,ownTeam,depth+1);
  }
 }
 walk(data);const roster=[...found.values()];return !ambiguous&&roster.filter(p=>p.starter).length===11&&roster.length<=23&&new Set(roster.map(p=>normal(p.name))).size===roster.length?roster:null;
}
// La ficha nacional expone data.lineups.home/away y eventos con lineup y lineup_off.
// Se aceptan exclusivamente roles de titular/suplente inequívocos. Si el proveedor
// cambia su estructura se mantiene el dato pendiente, no se deducen titulares.
function extractLaligaRoster(p,t,m){
 const ownSide=m.ownHome?'home':'away',teamId=String(t.teamCode);
 const direct=p?.data?.lineups?.[ownSide],fallback=p?.lineups?.[ownSide]||p?.match?.lineups?.[ownSide];
 let roster=llRoster(direct,teamId)||llRoster(fallback,teamId);
 if(!roster){
  // Algunos payloads renderizan los jugadores a partir de grupos separados.
  const layout=p?.data?.lineups;const alternatives=[layout?.[ownSide==='home'?'local':'visitor'],p?.data?.[ownSide]?.lineups,p?.data?.[ownSide]?.lineup];
  for(const group of alternatives){roster=llRoster(group,teamId);if(roster)break}
 }
 return roster;
}
function parseLaligaStats(p,t,m,url,officialCards=null){
 const teamId=String(t.teamCode),warnings=[],roster=extractLaligaRoster(p,t,m);
 if(!roster)return {detail:null,warnings:['LALIGA_ALINEACION_NO_RECONOCIDA']};
 const byId=new Map(roster.map(r=>[r.person,r])),byName=new Map(roster.map(r=>[normal(r.name),r]));
 const matchPerson=v=>{const person=llPerson(v);if(!person)return null;return byId.get(person.person)||byName.get(normal(person.name))||null};
 const cardIdentity=v=>{
  const person=v?.person||v?.player?.person||v?.player||v?.lineup?.person;
  if(!person||typeof person!=='object')return {known:false,player:null};
  const id=person.id!=null?'ID'+String(person.id):null;
  if(id&&byId.has(id))return {known:true,player:byId.get(id)};
  const name=clean(person.nickname||person.name||person.full_name||person.fullName);
  const found=nameOK(name)?byName.get(normal(name)):null;
  // No confundir a un técnico con un jugador homónimo con ID diferente.
  return {known:!!id||nameOK(name),player:found&&(!id||!found.person.startsWith('ID'))?found:null};
 };
 const authoritative=Array.isArray(officialCards);
 const pairs=[],cards=authoritative?[...officialCards]:[],ids=new Set();let subOK=Array.isArray(p?.events),cardOK=authoritative||subOK;
 for(const e of p?.events||[]){
  const kind=e?.match_event_kind,c=clean(kind?.collection).toLowerCase();
  // Los eventos VAR/comentarios no son sanciones finales: en J12 coexistía
  // un «Card upgrade / cancelled» con una roja confirmada y dos expulsiones
  // en las estadísticas finales. Usar las tarjetas oficiales (booking/card).
  if(!['substitution','booking','card'].includes(c))continue;
  const id=String(e.id??''),side=e?.lineup?.team?.id??e?.lineup_off?.team?.id??e?.team?.id??e?.team_id??e?.coach?.team?.id;
  if(side!=null&&String(side)!==teamId)continue;
  if(c!=='substitution'){
   if(authoritative)continue; // El acta ya validó las tarjetas de todo el once y banquillo.
   let identity=cardIdentity(e.lineup);if(!identity.known)identity=cardIdentity({person:e.person||e.coach?.person||e.coach});
   // Con alineaciones inequívocas, una identidad que no figura en ellas es
   // personal ajeno a los jugadores del partido. No afecta al recuento.
   if(identity.known&&!identity.player)continue;
   if(!id||ids.has(id)||side==null||!identity.player){cardOK=false;warning(warnings,'LALIGA_TARJETA_NO_INEQUIVOCA');continue}
   ids.add(id);
   const card=knownCard(normal(kind.name)),minute=clean(e.clock??e.time);
   if(!card||!stamp(minute)){cardOK=false;warning(warnings,'LALIGA_TARJETA_NO_INEQUIVOCA');continue}
   cards.push({person:identity.player.person,minute,kind:card});continue
  }
  if(!id||ids.has(id)||side==null){subOK=false;continue}ids.add(id);
  const player=matchPerson(e.lineup),off=matchPerson(e.lineup_off),minute=clean(e.clock??e.time);
  if(!player||!off||String(e.lineup_off?.team?.id)!==teamId||!stamp(minute)||player.person===off.person){subOK=false;warning(warnings,'LALIGA_CAMBIO_NO_INEQUIVOCO');continue}
  pairs.push({in:player.person,out:off.person,minute});
 }
 const result=buildStats(authoritative?{...t,provider:'RFEF'}:t,m,url,roster,pairs,cards,{subsComplete:subOK,cardsComplete:cardOK,warnings});return result;
}
module.exports={VERSION,QUERY_VERSION,allows,wantsMinutes,validStats,sanitized,complete,mergeStats,readFederationStats,parseFederationStats,parseLaligaStats,buildStats,llRoster,extractLaligaRoster,knownCard};
