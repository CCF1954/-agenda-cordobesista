'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const h=require('../historico'),{teams,SEASON}=require('../providers');
const now='2026-12-21T20:00:00Z',stamp=Date.parse(now);
const first=teams[0],filial=teams[1];
const row=(position,own=false,points=0,played=1)=>({position,own,points,played});
const raw={validSeason:true,table:Array.from({length:22},(_,i)=>row(i+1,i===15,i<6?3:0))};
const meta={url:h.urlFor(first,1),headings:['Temporada. '+SEASON,'Jornada 1 (16-08-2026)']};
test('RFEF profesional: enlace oficial independiente de LALIGA, J1 comprobada',()=>{
 const e=h.verify(raw,meta,first,1,now);assert.equal(e.position,16);assert.equal(e.points,0);assert.equal(e.total,22);assert(h.validEntry(e,first));
 assert.equal(new URL(e.source).searchParams.get('codgrupo'),'33836087');assert.equal(new URL(e.source).hostname,'resultados.rfef.es');
});
test('Rechaza tabla actual, competición, temporada, jornada o identidad incorrectas',()=>{
 for(const bad of [{...meta,headings:['Jornada 19 (20-12-2026)']},{...meta,url:meta.url.replace('codjornada=1','codjornada=19')},{...meta,url:meta.url.replace('codgrupo=33836087','codgrupo=123')},{...meta,url:meta.url.replace('codtemporada=22','codtemporada=21')}])assert.throws(()=>h.verify(raw,bad,first,1,now));
 for(const b of [{...raw,validSeason:false},{...raw,table:raw.table.map(r=>({...r,played:19}))},{...raw,table:raw.table.map(r=>({...r,own:false}))},{...raw,table:[...raw.table,row(1)]}])assert.throws(()=>h.verify(b,meta,first,1,now));
});
test('RFAF usa equipo y grupo registrados, y admite descansos, sanciones y jornadas incompletas',()=>{
 const rows=Array.from({length:18},(_,i)=>row(i+1,i===14,i===14?-1:0,i===14?0:1));
 const e=h.verify({validSeason:true,table:rows},{url:h.urlFor(filial,1),headings:['Jornada 1 (06-09-2026)']},filial,1,now);
 assert.equal(e.position,15);assert.equal(e.played,0);assert.equal(e.points,-1);
 assert.equal(new URL(e.source).searchParams.get('codgrupo'),filial.groupId);
});
const fixture=()=>({value:[{round:1,status:'Resultado publicado',score:'1 - 0',date:'2026-08-16'},{round:2,status:'Descanso',date:'2026-08-23'},{round:3,status:'Programado',date:'2027-01-03'}]});
test('20 equipos, límite por ejecución, prioridad a los equipos sin datos y jornadas elegibles',()=>{
 const xs=teams.map(team=>({team,fixtures:fixture()}));for(const x of xs){x.history=h.stored(x);x.history.through=h.eligible(x,'2026-12-21')}
 assert(xs.every(x=>x.history.through===2));const p=h.plan(xs,stamp,10);assert.equal(p.length,10);assert(p.every(r=>r.round===2));assert.equal(new Set(p.map(x=>x.x.team.id)).size,10);
 for(const a of p){a.x.history.attempts[a.round]=now;a.x.history.entries.push({round:2})}
 assert(h.plan(xs,stamp,10).every(a=>!p.some(b=>a.x===b.x)));
});
test('Persistencia, fallo de fuente, recuperación y cierre de contexto sin perder históricos',async()=>{
 const x={team:first,fixtures:fixture()};const entry=h.verify(raw,meta,first,1,now);x.history={...h.stored(x),through:1,entries:[entry],attempts:{1:now}};
 let closed=0,fail=true;
 const adapter={localDate:()=> '2026-12-21',getBrowser:async()=>({newContext:async()=>({close:async()=>closed++})}),extractTable(){},federationPage:async(ctx,url)=>{if(fail)throw Error('Offline');return {evaluate:async(fn)=>fn===adapter.extractTable?{validSeason:true,table:raw.table.map(r=>({...r,played:2}))}:{url,headings:['Jornada 2 (23-08-2026)']},close:async()=>{}}}};
 const a=await h.refreshHistory([x],adapter,{now:stamp+1000,budgetMs:10000});assert.equal(a.pendientes,1);assert.deepEqual(x.history.entries,[entry]);
 fail=false;const b=await h.refreshHistory([x],adapter,{now:stamp+3*3600000,budgetMs:10000});assert.equal(b.verificadas,1);assert.equal(x.history.entries.length,2);assert.equal(closed,2);
});
