'use strict';
// Históricos oficiales por jornada; no se reconstruyen posiciones desde la tabla actual.
const {SEASON,FED_SEASON}=require('./providers');
const DAY=86400000;
function source(team){
 if(team.id==='cordoba-cf')return {url:'https://resultados.rfef.es/pnfg/NPcd/NFG_VisClasificacion?'+new URLSearchParams({cod_primaria:'1000120',codtemporada:FED_SEASON,codcompeticion:'33836086',codgrupo:'33836087'}),provider:'RFEF',competitionId:'33836086',groupId:'33836087'};
 return {url:team.urls.table,provider:team.provider,competitionId:team.competitionId,groupId:team.groupId};
}
function urlFor(team,round){const u=new URL(source(team).url);u.searchParams.set('codjornada',String(round));return u.href}
function eligible( team, today ){
 // El calendario fija las jornadas ya disputadas o cuya fecha publicada ya pasó
 // (incluye descansos y aplazamientos; la tabla es la publicada por la federación).
 const rounds=(team.fixtures?.value||[]).filter(m=>m.status==='Resultado publicado'&&m.score||m.date&&m.date<today).map(m=>Number(m.round)).filter(n=>Number.isInteger(n)&&n>=1&&n<=60);
 return Math.max(0,...rounds);
}
function stored(team){
 const s=source(team.team), h=team.history;
 const base={version:1,season:SEASON,competitionId:s.competitionId,groupId:s.groupId,provider:s.provider,through:0,entries:[],attempts:{}};
 if(!h||h.version!==1||h.season!==SEASON||h.competitionId!==s.competitionId||h.groupId!==s.groupId||h.provider!==s.provider)return base;
 return {...base,...h,entries:Array.isArray(h.entries)?h.entries.filter(e=>validEntry(e,team.team)):[],attempts:h.attempts&&typeof h.attempts==='object'?h.attempts:{}};
}
function validEntry(e,t){
 return e&&Number.isInteger(e.round)&&e.round>=1&&e.round<=60&&Number.isInteger(e.total)&&e.total>=2&&e.total<=60&&Number.isInteger(e.position)&&e.position>=1&&e.position<=e.total&&Number.isInteger(e.points)&&Number.isInteger(e.played)&&e.played>=0&&e.played<=e.round&&e.source===urlFor(t,e.round)&&Number.isFinite(Date.parse(e.verifiedAt));
}
function verify(raw,meta,team,round,now){
 const expected=new URL(urlFor(team,round)), actual=new URL(meta.url);
 if(actual.protocol!=='https:'||actual.hostname.replace(/^www\./,'')!==expected.hostname.replace(/^www\./,'')||actual.pathname!==expected.pathname)throw Error('FUENTE_INCORRECTA');
 for(const k of ['codtemporada','codcompeticion','codgrupo','codjornada'])if(expected.searchParams.get(k)!==actual.searchParams.get(k))throw Error('IDENTIFICADOR_INCORRECTO');
 if(!raw?.validSeason||!meta.headings.some(h=>new RegExp('^Jornada\\s+'+round+'(?:\\s|$)','i').test(h.trim())))throw Error('JORNADA_NO_VERIFICADA');
 const rows=raw.table||[], own=rows.filter(r=>r.own);
 if(own.length!==1||rows.length<2||rows.length>60||new Set(rows.map(r=>r.position)).size!==rows.length||rows.some(r=>!Number.isInteger(r.position)||r.position<1||r.position>rows.length||!Number.isInteger(r.played)||r.played<0||r.played>round||!Number.isInteger(r.points)))throw Error('TABLA_NO_VERIFICADA');
 return {round,position:own[0].position,points:own[0].points,played:own[0].played,total:rows.length,source:expected.href,verifiedAt:now};
}
function coverage(teams){return teams.map(x=>({equipo:x.team.name,verificadas:x.history?.entries.filter(e=>e.round<=x.history.through).length||0,jornadas:x.history?.through||0}))}
function plan(teams,now,limit){
 const list=[];
 for(const x of teams){
  const h=x.history, e=new Map(h.entries.map(r=>[r.round,r]));
  for(let n=h.through;n>=1;n--){
   const previous=e.get(n),last=Date.parse(h.attempts[n]||'')||0, age=now-last;
   // Backfill first; check latest more frequently, and older classifications weekly.
   if(age<(previous?(n===h.through?6*3600000:7*DAY):2*3600000))continue;
   list.push({x,round:n,last,priority:previous?2:0,coverage:e.size});
  }
 }
 // Round-robin across teams: never spend all requests on one group.
 list.sort((a,b)=>a.priority-b.priority||a.coverage-b.coverage||a.last-b.last||b.round-a.round||a.x.team.order-b.x.team.order);
 const taken=new Set(),out=[];
 for(const p of list){if(taken.has(p.x.team.id))continue;taken.add(p.x.team.id);out.push(p);if(out.length>=limit)break}
 return out;
}
async function refreshHistory(teams,adapters,{budgetMs=85000,limit=10,now=Date.now()}={}){
 const stamp=new Date(now).toISOString(),today=adapters.localDate(stamp);
 for(const x of teams){x.history=stored(x);x.history.through=Math.max(x.history.through,eligible(x,today))}
 const report={consultadas:0,verificadas:0,pendientes:0,diagnostico:[],equipos:[]};
 const jobs=plan(teams,now,Math.max(1,Math.min(12,limit)));
 const start=Date.now(),interrupted=new Set(), failures=new Map();
 let context,timer;
 try{
  if(jobs.length&&budgetMs>=10000){
   context=await (await adapters.getBrowser()).newContext({locale:'es-ES'});
   timer=setTimeout(()=>context.close().catch(()=>{}),budgetMs);
   for(const {x,round} of jobs){
    if(Date.now()-start>budgetMs-8000)break;
    const provider=x.history.provider;
    if(interrupted.has(provider))continue;
    let page;
    x.history.attempts[round]=stamp;report.consultadas++;
    try{
     page=await adapters.federationPage(context,urlFor(x.team,round),'table');
     const meta=await page.evaluate(()=>({url:location.href,headings:[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(e=>e.innerText)}));
     const data=await page.evaluate(adapters.extractTable,{registeredName:x.team.registeredName,season:SEASON});
     const row=verify(data,meta,x.team,round,stamp);
     x.history.entries=[...x.history.entries.filter(e=>e.round!==round),row].sort((a,b)=>a.round-b.round);
     report.verificadas++;failures.set(provider,0);
    }catch(error){
     report.pendientes++;const reason=String(error.message||error);
     report.diagnostico.push({equipo:x.team.name,jornada:round,motivo:/^[A-Z_]+$/.test(reason)?reason:'FUENTE_NO_DISPONIBLE'});
     const count=(failures.get(provider)||0)+1;failures.set(provider,count);if(count>=2)interrupted.add(provider);
    }finally{if(page)await page.close().catch(()=>{})}
   }
  }
 }finally{if(timer)clearTimeout(timer);if(context)await context.close().catch(()=>{})}
 report.equipos=coverage(teams);return report;
}
module.exports={source,urlFor,eligible,stored,verify,validEntry,coverage,plan,refreshHistory};
