'use strict';
// Rankings de temporada, exclusivamente a partir de datos deportivos ya validados.
const {SEASON}=require('./providers');
// Imagen idéntica a la versión anterior del PDF.
const PDF_LOGO='data:image/webp;base64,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';
const {finished,totalsOK,safeDetailURL}=require('./goleadores');
const stats=require('./estadisticas');
const {localDate}=require('./adapters');
const nameKey=s=>String(s).normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('es');
const nat=n=>Number.isInteger(n)&&n>=0;
const fmt=(n,d=0)=>n.toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const matchName=(x,m)=>x.name+' · J'+(m.round||'—')+' · '+(m.ownHome?'Local':'Visitante')+' · '+(m.ownHome?m.away:m.home)+' ('+m.score+')';
const percent=(n,d)=>d?100*n/d:null;
const row=(name,value,detail='',display)=>({name,value,detail,...(display!==undefined?{display}:{})});
function goalEvents(t,m){
 const d=m.goalDetails;
 if(!d||!Number.isFinite(Date.parse(d.verifiedAt))||!safeDetailURL(d.source,t)||!totalsOK(d.events,m.score))return null;
 const all=d.scorerEvents;
 if(!Array.isArray(all)||!['prebenjamin-a','prebenjamin-b'].includes(t.id)||!['10 - 0','0 - 10'].includes(m.score))return d.events;
 const side=m.score==='10 - 0'?'home':'away';
 if(all.length<10||all.length>999||!all.every(e=>e.side===side&&['goal','penalty','own-goal'].includes(e.type)&&/^\d{1,3}(?:\+\d{1,2})?$/.test(String(e.minute))&&(!e.name||typeof e.name==='string'))||!d.events.every((e,i)=>['side','type','minute','name'].every(k=>e[k]===all[i]?.[k])))return d.events;
 return all;
}
function positionRows(metric,ascending=false){
 const rows=metric.filter(r=>Number.isFinite(r.value)).sort((a,b)=>(ascending?a.value-b.value:b.value-a.value)||a.name.localeCompare(b.name,'es')||a.detail.localeCompare(b.detail,'es'));
 let prev=null,rank=0;
 return rows.map((r,i)=>{if(prev===null||r.value!==prev)rank=i+1;prev=r.value;return {rank,name:r.name,detail:r.detail,display:r.display??fmt(r.value)}});
}
function minute(raw){
 if(raw==null||!/^\d{1,3}(?:\+\d{1,2})?$/.test(String(raw)))return null;
 const [base,extra=0]=String(raw).split('+').map(Number);
 if(base<0||base>120||extra>30)return null;
 // El descuento de la primera parte precede al minuto 46.
 return base>90?90+(base-90+extra)/100:base+extra/100;
}
function seasonRankings(teams,now=new Date().toISOString()){
 const today=localDate(now),totalTeams=teams.length;
 const counts={table:0,calendar:0,streak:0,stale:0,matches:0,expected:0,goals:0,namedGoals:0,cards:0,lineup:0,participation:0,minutes:0,minuteMatches:0};
 const groups=['Rendimiento colectivo','Rachas','Récords de partidos','Récords individuales'].map(title=>({title,metrics:[]}));
 const M={};
 function metric(group,id,title,unit,note,coverage,asc=false){const a=[];M[id]=a;groups[group].metrics.push({id,title,unit,note,coverage,asc,a})}
 const tc=()=>counts.table+'/'+totalTeams+' equipos con clasificación';
 const fc=()=>counts.calendar+'/'+totalTeams+' equipos con resultados conciliados';
 const rc=()=>counts.streak+'/'+totalTeams+' equipos con secuencia de resultados verificable';
 const mc=()=>counts.matches+'/'+counts.expected+' partidos publicados';
 const gc=()=>counts.goals+'/'+counts.expected+' fichas de gol verificadas';
 const ng=()=>counts.namedGoals+'/'+counts.expected+' fichas con atribución completa';
 const cc=()=>counts.cards+'/'+counts.expected+' fichas con tarjetas verificadas';
 const lc=()=>counts.lineup+'/'+counts.expected+' alineaciones verificadas';
 const pc=()=>counts.participation+'/'+counts.expected+' fichas con participación completa';
 const mic=()=>counts.minutes+'/'+counts.minuteMatches+' fichas con minutos verificados';
 metric(0,'wins','Más victorias','Victorias','Total de liga.',tc);
 metric(0,'gf','Más goles a favor','Goles','Marcadores oficiales, incluidos los límites federativos.',tc);
 metric(0,'ga','Menos goles encajados','Goles','Total de liga; los equipos pueden tener distinto número de partidos.',tc,true);
 metric(0,'attack','Mejor ataque','Goles/PJ','Promedio de goles a favor por partido.',tc);
 metric(0,'defense','Mejor defensa','Goles/PJ','Promedio de goles encajados por partido.',tc,true);
 metric(0,'clean','Más porterías a cero','Partidos','Partidos finalizados sin encajar.',fc);
 metric(0,'draws','Más empates','Empates','Total de liga.',tc);
 metric(0,'losses','Más derrotas','Derrotas','Total de liga.',tc);
 metric(0,'home','Mejor equipo como local','% puntos','Puntos obtenidos sobre los posibles en casa (3 por victoria, 1 por empate).',fc);
 metric(0,'away','Mejor equipo como visitante','% puntos','Puntos obtenidos sobre los posibles fuera de casa.',fc);
 metric(1,'winRun','Mayor racha de victorias','Partidos','Récord de victorias consecutivas durante la temporada.',rc);
 metric(1,'unbeaten','Mayor racha sin perder','Partidos','Récord de partidos consecutivos sin perder durante la temporada.',rc);
 metric(1,'cleanRun','Mayor racha de porterías a cero','Partidos','Récord de partidos seguidos sin encajar.',rc);
 metric(1,'scoreRun','Mayor racha marcando','Partidos','Récord de partidos seguidos anotando.',rc);
 metric(1,'currentWins','Racha vigente de victorias','Partidos','Racha al último resultado publicado de cada equipo.',rc);
 metric(1,'currentUnbeaten','Racha vigente sin perder','Partidos','Racha al último resultado publicado de cada equipo.',rc);
 metric(2,'largest','Mayor goleada','Diferencia','Victorias del Córdoba CF: diferencia del marcador oficial.',mc);
 metric(2,'mostGoals','Partido con más goles','Goles','Suma de goles de ambos equipos en el marcador oficial.',mc);
 metric(2,'yellows','Más amarillas en un partido','Amarillas','Solo jugadores del Córdoba CF; las dobles amarillas cuentan como dos.',cc);
 metric(2,'reds','Más rojas en un partido','Rojas','Solo jugadores del Córdoba CF; incluye expulsiones por doble amarilla.',cc);
 metric(2,'cards','Más tarjetas en un partido','Tarjetas','Suma de amarillas y rojas de jugadores del Córdoba CF.',cc);
 metric(3,'scorers','Máximo goleador del club','Goles','Goles atribuidos y verificados por equipo; incluye todos los del acta en prebenjamines. Excluye goles en propia puerta.',ng);
 metric(3,'fastest','Gol más rápido','Minuto','Goles propios atribuidos con minuto oficial; varios goles en el mismo minuto empatan.',gc,true);
 metric(3,'hat','Más goles de un jugador en un partido','Goles','Goles atribuidos por acta; incluye todos los de prebenjamines aunque el marcador tenga límite.',ng);
 metric(3,'appear','Más partidos disputados','Partidos','Apariciones confirmadas; suplencias sin confirmar no se cuentan. Datos por equipo.',pc);
 metric(3,'starters','Más titularidades','Titularidades','Titularidades verificadas; datos por equipo.',lc);
 metric(3,'mins','Más minutos disputados','Minutos','Solo los seis equipos con minutos reglamentarios disponibles; datos por equipo.',mic);
 const add=(id,name,n,detail='',display)=>{if(Number.isFinite(n))M[id].push(row(name,n,detail,display))};
 for(const x of teams){
  const t=x.team;
  if(!t||t.season!==SEASON)continue;
  const name=t.name,F=x.fixtures?.value,T=x.table?.value;
  const own=Array.isArray(T)?T.filter(r=>r.own):[],r=own.length===1?own[0]:null;
  const valid=r&&['played','won','drawn','lost','gf','ga'].every(k=>nat(r[k]))&&r.played===r.won+r.drawn+r.lost;
  if(x.fixtures?.error||x.table?.error)counts.stale++;
  if(valid){counts.table++;counts.expected+=r.played;
   const d=r.played+' PJ';
   if(r.played){add('wins',name,r.won,d);add('draws',name,r.drawn,d);add('losses',name,r.lost,d);add('gf',name,r.gf,d);add('ga',name,r.ga,d);add('attack',name,r.gf/r.played,d,fmt(r.gf/r.played,2));add('defense',name,r.ga/r.played,d,fmt(r.ga/r.played,2))}
   if(stats.wantsMinutes(t))counts.minuteMatches+=r.played;
  }
  if(!Array.isArray(F))continue;
  const ids=new Set(),games=[];
  for(const m of F){
   if(!finished(m)||typeof m.ownHome!=='boolean'||typeof m.ownAway!=='boolean'||m.ownHome===m.ownAway||m.id==null||ids.has(String(m.id)))continue;
   ids.add(String(m.id));let [gf,ga]=m.score.split(/\s*-\s*/).map(Number);if(m.ownAway)[gf,ga]=[ga,gf];
   if(!nat(gf)||!nat(ga))continue;
   games.push({m,gf,ga});counts.matches++;
  }
  if(!valid){counts.expected+=games.length;if(stats.wantsMinutes(t))counts.minuteMatches+=games.length}
  const sizes=[games.length,...['gf','ga'].map(k=>games.reduce((n,g)=>n+g[k],0)),...['won','drawn','lost'].map((k,i)=>games.filter(g=>i===0?g.gf>g.ga:i===1?g.gf===g.ga:g.gf<g.ga).length)];
  const reconciled=valid&&sizes.every((n,i)=>n===[r.played,r.gf,r.ga,r.won,r.drawn,r.lost][i]);
  if(reconciled){counts.calendar++;
   if(games.length){
    const d=games.length+' PJ';add('clean',name,games.filter(g=>g.ga===0).length,d);
    for(const [id,home] of [['home',true],['away',false]]){
     const a=games.filter(g=>g.m.ownHome===home),n=a.reduce((n,g)=>n+(g.gf>g.ga?3:g.gf===g.ga?1:0),0);
     if(a.length){const v=percent(n,a.length*3);add(id,name,v,n+'/'+(a.length*3)+' pts · '+a.length+' PJ',fmt(v,2)+' %')}
    }
    const chronological=games.every(g=>/^\d{4}-\d{2}-\d{2}$/.test(g.m.date||''));
    // Una incidencia sin resultado y ya vencida puede esconder un partido.
    const pending=F.some(m=>!m.score&&m.date&&m.date<today&&!/Descanso|Aplazado|suspendido/i.test(m.status||''));
    if(chronological&&!pending){counts.streak++;
     const a=[...games].sort((a,b)=>a.m.date.localeCompare(b.m.date)||(a.m.time||'').localeCompare(b.m.time||'')||Number(a.m.round)-Number(b.m.round));
     const checks=[['winRun','currentWins',g=>g.gf>g.ga],['unbeaten','currentUnbeaten',g=>g.gf>=g.ga],['cleanRun',null,g=>g.ga===0],['scoreRun',null,g=>g.gf>0]];
     for(const [id,current,check] of checks){let len=0,best=0;for(const g of a){len=check(g)?len+1:0;best=Math.max(best,len)}if(best)add(id,name,best,d);if(current&&len)add(current,name,len,d)}
    }
   }
  }
  const players=new Map();
  const player=n=>{const key=nameKey(n);if(!players.has(key))players.set(key,{name:n,g:0,pj:0,tit:0,min:0});return players.get(key)};
  for(const {m,gf,ga} of games){
   const desc=matchName(t,m), match=desc.slice(name.length+3);
   if(gf>ga)add('largest',name,gf-ga,match);
   add('mostGoals',name,gf+ga,match);
   const goals=goalEvents(t,m);
   if(goals){
    counts.goals++;const own=goals.filter(e=>e.side===(m.ownHome?'home':'away')&&e.type!=='own-goal');
    if(own.every(e=>e.name))counts.namedGoals++;
    const single=new Map();
    for(const e of own){
     if(!e.name||typeof e.name!=='string')continue;
     const p=player(e.name);p.g++;single.set(p,(single.get(p)||0)+1);
     const min=minute(e.minute);if(min!==null)add('fastest',p.name,min,desc,String(e.minute)+"′");
    }
    for(const [p,n] of single)add('hat',p.name,n,desc);
   }
   const sd=m.statsDetails;
   if(!stats.validStats(sd,t,m))continue;
   counts.lineup++;if(sd.participation)counts.participation++;if(sd.minutes)counts.minutes++;
   if(sd.cards){
    counts.cards++;const ys=sd.players.reduce((n,p)=>n+p.yellow,0),rs=sd.players.reduce((n,p)=>n+p.red,0);
    if(ys)add('yellows',name,ys,match);if(rs)add('reds',name,rs,match);if(ys+rs)add('cards',name,ys+rs,match);
   }
   for(const p of sd.players){const a=player(p.name);a.pj+=Number(p.played===true);a.tit+=Number(p.starter===true);if(sd.minutes&&stats.wantsMinutes(t))a.min+=p.minutes}
  }
  for(const p of players.values()){if(p.g)add('scorers',p.name,p.g,name);if(p.pj)add('appear',p.name,p.pj,name);if(p.tit)add('starters',p.name,p.tit,name);if(p.min)add('mins',p.name,p.min,name)}
 }
 return {version:1,season:SEASON,updatedAt:now,counts,groups:groups.map(g=>({title:g.title,metrics:g.metrics.map(({a,asc,coverage,...m})=>({...m,coverage:coverage(),rows:positionRows(a,asc)}))}))};
}
module.exports={seasonRankings,goalEvents,minute,positionRows,PDF_LOGO};
