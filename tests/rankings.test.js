'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {seasonRankings,goalEvents,minute,positionRows,PDF_LOGO}=require('../rankings');
const {teams,SEASON}=require('../providers');
const stamp='2026-12-22T09:00:00Z';
const t=teams[0],pb=teams.find(t=>t.id==='prebenjamin-a');
const fixture=(t,id,score,home=true,date='2026-09-01',events=null)=>({id:String(id),round:id,date,time:'12:00',home:home?t.name:'Rival',away:home?'Rival':t.name,ownHome:home,ownAway:!home,score,status:'Resultado publicado',...(events?{goalDetails:{source:t.provider==='LALIGA'?'https://www.laliga.com/partido/temporada-2026-2027-laliga-hypermotion-cordoba-cf-rival-1':'https://www.rfaf.es/pnfg/NPcd/NFG_CmpPartido?cod_primaria=1000120&CodActa=123',events,verifiedAt:stamp}}:{})});
function team(t,games,{mismatch=false}={}){
 const row={own:true,played:games.length,won:0,drawn:0,lost:0,gf:0,ga:0};
 for(const m of games){let [gf,ga]=m.score.split(' - ').map(Number);if(m.ownAway)[gf,ga]=[ga,gf];row.gf+=gf;row.ga+=ga;row[gf>ga?'won':gf===ga?'drawn':'lost']++}
 if(mismatch)row.gf++;
 return {team:t,fixtures:{value:games},table:{value:[row]}};
}
const get=(r,id)=>r.groups.flatMap(g=>g.metrics).find(m=>m.id===id);
test('totales oficiales, orientación local y visitante, porcentajes y rachas de temporada y actuales',()=>{
 const games=[fixture(t,1,'2 - 0',true,'2026-09-01'),fixture(t,2,'0 - 1',false,'2026-09-08'),fixture(t,3,'1 - 1',true,'2026-09-15'),fixture(t,4,'1 - 0',false,'2026-09-22'),fixture(t,5,'2 - 0',true,'2026-09-29')];
 const r=seasonRankings([team(t,games)],stamp);const v=id=>get(r,id).rows[0].display;
 assert.equal(v('wins'),'3');assert.equal(v('gf'),'6');assert.equal(v('ga'),'2');assert.equal(v('attack'),'1,20');assert.equal(v('defense'),'0,40');assert.equal(v('clean'),'3');assert.equal(v('home'),'77,78 %');assert.equal(v('away'),'50,00 %');assert.equal(v('winRun'),'2');assert.equal(v('unbeaten'),'3');assert.equal(v('currentWins'),'1');assert.equal(v('currentUnbeaten'),'1');assert.equal(v('largest'),'2');assert.equal(v('mostGoals'),'2');assert.equal(r.counts.calendar,1);
});
test('clasificación oficial se conserva; rachas y porterías excluyen calendario discordante',()=>{
 const r=seasonRankings([team(t,[fixture(t,1,'2 - 0')],{mismatch:true})],stamp);
 assert.equal(get(r,'gf').rows[0].display,'3');assert.equal(get(r,'clean').rows.length,0);assert.equal(get(r,'winRun').rows.length,0);assert.equal(r.counts.calendar,0);assert.equal(get(r,'largest').rows[0].display,'2');
});
test('prebenjamines: resultado oficial 10-0 y todos los goles atribuidos del acta, sin contar goles en propia',()=>{
 const events=Array.from({length:10},(_,i)=>({name:'Jugador A',side:'home',minute:String(i+1),type:'goal'}));
 const m=fixture(pb,1,'10 - 0',true,'2026-09-01',events);m.goalDetails.scorerEvents=[...events,{...events[0],minute:'15'},{...events[0],minute:'16'},{side:'home',minute:'17',type:'own-goal'}];
 const r=seasonRankings([team(pb,[m])],stamp);
 assert.equal(get(r,'gf').rows[0].display,'10');assert.equal(get(r,'largest').rows[0].display,'10');assert.equal(get(r,'scorers').rows[0].display,'12');assert.equal(get(r,'hat').rows[0].display,'12');assert.equal(get(r,'fastest').rows[0].display,'1′');
 assert.equal(goalEvents(pb,{...m,goalDetails:{...m.goalDetails,scorerEvents:[{...events[0],name:'Otro'},...events.slice(1)]}}).length,10);
});
test('múltiples goles en un mismo minuto empatan; 45+5 precede a 46; desconocidos no se imputan',()=>{
 assert(minute('45+5')<minute('46'));assert.equal(minute('95'),minute('90+5'));assert.equal(minute('0'),0);assert.equal(minute(null),null);assert.equal(minute('999'),null);
 const rows=positionRows([{name:'B',value:1,detail:''},{name:'A',value:1,detail:''},{name:'C',value:2,detail:''}],true);assert.deepEqual(rows.map(x=>x.rank),[1,1,3]);
});
test('snapshots previos conservan los 20 equipos, fuentes oficiales, cobertura de las fichas y no hay minutos para equipos sin cálculo',()=>{
 const s=require('../data/snapshot.json');const r=seasonRankings(s.teams,stamp);
 assert.equal(r.season,SEASON);assert(r.counts.table<=20);assert(r.counts.calendar<=20);assert.equal(r.groups.reduce((n,g)=>n+g.metrics.length,0),27);
 assert(get(r,'gf').rows.length<=20);assert(get(r,'wins').rows.length<=20);
 assert(r.counts.goals<=r.counts.matches);assert(r.counts.cards<=r.counts.matches);
 const allowed=new Set(teams.slice(0,6).map(t=>t.name));assert(get(r,'mins').rows.every(x=>allowed.has(x.detail)));assert(PDF_LOGO.startsWith('data:image/webp;base64,'));
 for(const g of r.groups)for(const m of g.metrics){assert(m.coverage);assert(m.rows.every((x,i)=>x.rank>=1&&x.rank<=i+1))}
});
