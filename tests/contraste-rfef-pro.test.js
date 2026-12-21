'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
process.env.AGENDA_ESTADISTICAS='1';
const g=require('../goleadores'),s=require('../estadisticas'),pro=require('../contraste-rfef'),{teams}=require('../providers');
const url='https://resultados.rfef.es/pnfg/NPcd/NFG_CmpPartido?cod_primaria=1000120&CodActa=70695094&cod_acta=70695094';
const llUrl='https://www.laliga.com/partido/temporada-2026-2027-laliga-hypermotion-cordoba-cf-cd-castellon-18';
function fixture(){
 const t=teams[0],m={id:'102818',round:18,date:'2026-12-13',home:'Córdoba CF',away:'CD Castellón',ownHome:true,ownAway:false,score:'1 - 4',status:'Resultado publicado',matchUrl:llUrl};
 // Alineaciones reales verificadas en ambas fichas oficiales de J18.
 const names=[
 [1,'ALVAREZ DE EULATE MOLNE, IKER','Iker Álvarez','Iker Álvarez'],[5,'GUTIÉRREZ MARTÍNEZ, JUAN','Juan G.','Juan Gutiérrez'],[8,'RUIZ SANCHEZ, ISMAEL','Isma Ruiz','Ismael Ruiz'],[9,'PERTEJO CANSECO, DIEGO','Percan','Diego Pertejo Canseco'],[11,'BRI CARRAZONI, DIEGO VICENTE','Diego Bri','Diego Bri'],[14,'GHAILAN BENKTIB, ADNANE','A. Ghailan','Adnane Ghailan'],[16,'GONZALEZ ALVES, RUBEN','Rubén Alves','Rubén Alves'],[21,'ALBARRÁN SANZ, CARLOS','Albarrán','Carlos Albarrán'],[23,'CARRACEDO GARCIA, CHRISTIAN','Carracedo','Cristian Carracedo'],[28,'GARCIA ALTUNA, EDER','Eder García','Eder García'],[30,'BUDESCA LOPEZ, DANIEL','Budesca','Daniel Budesca'],
 [13,'DE SOUZA CARVALHO FERNANDES, GUILHERME','Guilherme F.','Guilherme Sousa Carvalho Fernandes'],[4,'MARTIN VALERON, JOSE ALEJANDRO','Alex Martín','José Alejandro Martín Valerón'],[6,'CACERES RODRIGUEZ, DAMIAN','Damián','Damián Cáceres'],[7,'ZIDANE, THEO','Theo','Théo Zidane'],[10,'MEDINA VILLODRES, KEVIN','Kevin Medina','Kevin Medina'],[15,'SÁNCHEZ MORALES, VÍCTOR','Victor','Victor Sánchez'],[18,'RODRIGUEZ HERES, ENOL','Enol','Enol Rodríguez'],[19,'SANZ BANCALERO, IBAI','Ibai Sanz','Ibai Sanz'],[20,'MACEDO MONTE, NELSON','Nelson Monte','Nélson Macedo Monte'],[22,'DIARRA DRAME, YOUSSOUF','Diarra','Youssouf Diarra'],[24,'EL JEBARI EL HANNOUNI, SALIM','El Jebari','Salim El Jebari'],[27,'MUÑOZ LARREA, EGOITZ','Egoitz M.l.','Egoitz Muñoz']];
 const ll=names.map(([number,_,nickname,name],i)=>({shirt_number:number,person:{nickname,name},status:i<11?'start':'sub',team:{id:25}}));
 const llPlayer=n=>ll.find(x=>x.shirt_number===n);
 const yellows=[[16,5],[28,19],[14,33],[23,35],[4,42],[5,45]];
 const changes=[[20,5,46],[18,21,75],[22,28,75],[10,11,82],[15,23,86]];
 const event=(id,n,minute,kind,collection,off)=>({id,lineup:llPlayer(n),clock:String(minute),match_event_kind:{name:kind,collection},...(off?{lineup_off:llPlayer(off)}:{})});
 const p={match:{id:102818,slug:new URL(llUrl).pathname.split('/').pop(),season:{year:2026},competition:{slug:'segunda-division'},gameweek:{week:18},date:'2026-12-13T17:30:00Z',status:'FullTime',home_score:1,away_score:4,home_team:{id:25,name:m.home},away_team:{id:77,name:m.away}},data:{lineups:{home:{starts:ll.slice(0,11),subs:ll.slice(11)}}},events:[...yellows.slice(0,5).map(([n,min],i)=>event(i+1,n,min,'Yellow','booking')),...changes.map(([n,off,min],i)=>event(i+20,n,min,'Change','substitution',off))]};
 const own=names.map(([number,name])=>({number,name,person:'A'+number})),rival=Array.from({length:23},(_,i)=>({number:i+1,person:'R'+(i+1)}));
 const block=(section,sideHint,rows)=>({section,sideHint,rows,unrecognized:0,rowCount:rows.length});
 const structure={sections:[block('Titulares','home',own.slice(0,11)),block('Suplentes','home',own.slice(11)),block('Titulares','away',rival.slice(0,11)),block('Suplentes','away',rival.slice(11)),block('Tarjetas','home',yellows.map(([n,minute])=>({person:'A'+n,minute:String(minute),icon:'tarj_amar.gif'}))),block('Tarjetas','away',[{person:'R14',minute:'6',icon:'tarj_amar.gif'}])]};
 const acta={heading:'Temporada 2026-2027 Jornada 18 13-12-2026 18:30 h',competition:'Campeonato Nacional de Liga de Segunda División (Liga Regular - Único)',home:m.home,away:m.away,score:[1,4],goals:[{type:'goal',result:[1,0],minute:'43',name:names[3][1]},...[[1,'45','goal'],[2,'52','penalty'],[3,'71','goal'],[4,'86','goal']].map(([n,minute,type])=>({type,result:[1,n],minute,name:'RIVAL PRIVADO'}))]};
 const inc={yellow:yellows.map(([n])=>n),red:[]};
 return {t,m,p,acta,structure,inc};
}
const contrast=f=>pro.applyContrast(f.t,f.m,f.p,f.acta,f.structure,f.inc,url,llUrl);
const row=(f,m=f.m)=>({team:f.t,fixtures:{value:[m],updatedAt:'2026-12-21T18:00:00Z'},table:{value:[],updatedAt:'2026-12-21T18:00:00Z'}});
test('J18: añade solo la amarilla de Juan, conserva nombres, alineaciones y minutos de LALIGA',()=>{
 const f=fixture(),old=s.parseLaligaStats(f.p,f.t,f.m,llUrl).detail,r=contrast(f);
 assert(r.individual?.cards);assert(r.individual.minutes);assert.equal(r.goals.events[0].name,'Percan');
 assert.equal(r.goals.source,url);assert.equal(r.individual.players.reduce((n,p)=>n+p.yellow,0),6);
 assert.equal(old.players.find(p=>p.name==='Juan G.').yellow,0);
 assert.deepEqual(r.individual.players,old.players.map(p=>p.name==='Juan G.'?{...p,yellow:1}:p));
 assert.equal(r.individual.players.find(p=>p.name==='Juan G.').minutes,46);
 assert.equal(r.individual.players.find(p=>p.name==='Alex Martín').minutes,0);
 assert.equal(r.individual.players.reduce((n,p)=>n+p.minutes,0),990);
 assert(!JSON.stringify(r).includes('RIVAL PRIVADO'));
});
test('rechaza actas de otro partido, marcador, temporada, competición o convocatoria',()=>{
 for(const bad of [
 f=>f.acta.score=[0,4],f=>f.acta.heading=f.acta.heading.replace('Jornada 18','Jornada 19'),f=>f.acta.heading=f.acta.heading.replace('2026-2027','2025-2026'),f=>f.acta.heading=f.acta.heading.replace('13-12','12-12'),f=>f.acta.competition='Copa del Rey',f=>f.acta.away='Otro equipo',
 f=>f.structure.sections[0].rows[1].number=1,f=>f.structure.sections[0].rows[1].name='Otro futbolista',f=>f.p.match.id=999,f=>f.acta.goals.pop()
 ]){const f=fixture();bad(f);assert.throws(()=>contrast(f))}
 assert.equal(pro.officialURL(url.replace('resultados.rfef.es','ejemplo.com')),null);
 assert.equal(pro.officialURL(url.replace('cod_acta=70695094','cod_acta=123')),null);
});
test('goles confirmados sin tarjetas cuando las dos secciones discrepan',()=>{
 const f=fixture();f.inc.yellow.pop();const r=contrast(f);
 assert(r.goals);assert.equal(r.individual,null);assert(r.warnings.includes('ACTA_RFEF_TARJETAS_NO_CONCILIADAS'));
});
test('reconsulta los partidos ya verificados con LALIGA y restaura el contraste sin duplicar tarjetas',()=>{
 const f=fixture(),r=contrast(f),now=Date.parse('2026-12-21T18:00:00Z');
 const m={...f.m,goalDetails:r.goals,statsDetails:r.individual,officialContrast:{version:pro.VERSION,source:url,verifiedAt:'2026-12-21T17:00:00Z',goals:true,cards:true}};
 assert.equal(pro.plan([row(f,{...m,officialContrast:undefined})],now).length,1);
 assert.equal(pro.plan([row(f,m)],now).length,0);
 const restored=g.restoreDetails(f.t,[f.m],[m])[0];
 assert(pro.verifiedGoals(restored));assert(pro.verifiedCards(restored,f.t));
 assert.equal(restored.statsDetails.players.find(p=>p.name==='Juan G.').yellow,1);
 assert.equal(g.restoreDetails(f.t,[{...f.m,score:'1 - 3'}],[m])[0].officialContrast,undefined);
});
test('ejecución integrada de dos consultas simuladas: conserva el contraste en caché y un fallo no borra el dato',async()=>{
 const f=fixture(),now=Date.parse('2026-12-21T18:00:00Z'),x=row(f);let closed=0,broken=false;
 const helpers={getBrowser:async()=>({newContext:async()=>({close:async()=>{}})}),federationPage:async(ctx,link)=>({url:()=>link,locator:()=>({first:()=>({waitFor:async()=>{}})}),waitForLoadState:async()=>{},waitForTimeout:async()=>{},close:async()=>{closed++},evaluate:async(fn)=>({findActa:url,readFederationActa:broken?{...f.acta,score:[0,0]}:f.acta,readFederationStats:f.structure,readPlayerIncidents:f.inc}[fn.name]??true)}),requestText:async()=>'<script id="__NEXT_DATA__">'+JSON.stringify({props:{pageProps:f.p}})+'</script>'};
 // Simular una ficha LALIGA previamente completa, como el snapshot de J18.
 f.m.goalDetails={...contrast(f).goals,source:llUrl};f.m.statsDetails=s.parseLaligaStats(f.p,f.t,f.m,llUrl).detail;
 const a=await g.refreshDetails([x],helpers,{now});
 assert.equal(a.contrasteRFEF.tarjetas,1);assert.equal(closed,2);
 const prev=JSON.stringify(f.m.statsDetails);f.m.officialContrast.verifiedAt='2026-11-01T10:00:00Z';delete f.m.officialContrastAttemptAt;broken=true;
 const b=await pro.refreshProfessional([x],helpers,{now});
 assert.equal(b.pendientes,1);assert.equal(JSON.stringify(f.m.statsDetails),prev);assert(pro.verifiedCards(f.m,f.t));
});
