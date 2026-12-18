const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const {teams}=require('../providers'), a=require('../adapters');
test('20 equipos, nombres, orden y competiciones sin cruces',()=>{
 assert.deepEqual(teams.map(t=>t.name),['Córdoba CF','Córdoba B','Córdoba Femenino','Senior B Femenino','Juvenil A','Juvenil B','Cadete A','Cadete B','Cadete Femenino','Infantil A','Infantil B','Infantil Femenino','Alevín A','Alevín B','Alevín Femenino','Benjamín A','Benjamín B','Benjamín Femenino','Prebenjamín A','Prebenjamín B']);
 assert.equal(new Set(teams.map(t=>t.id)).size,20);assert.equal(new Set(teams.filter(t=>t.provider!=='LALIGA').map(t=>t.groupId)).size,19);
 assert.equal(teams[4].groupId,'33836120');assert.equal(teams[5].provider,'RFAF');assert.equal(teams[2].groupId,'33836149');assert.equal(teams[8].competition,'1ª Andaluza Femenina Cadete');assert.equal(teams[11].competition,'2ª Andaluza Femenina Cadete');
 assert.equal(teams[3].teamCode,'12884112');assert.equal(teams[3].competitionId,'48466533');assert.equal(teams[3].groupId,'48621916');assert.equal(teams[3].provider,'RFAF');
 const c={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../public/directory.js'),'utf8'),c);assert.equal(JSON.stringify(c.window.AgendaDirectory),JSON.stringify(teams));
});
test('zona horaria y fechas válidas',()=>{assert.equal(a.localDate('2026-07-18T22:30:00Z'),'2026-07-19');assert.equal(a.localTime('2026-07-18T22:30:00Z'),'00:30');assert.equal(a.validDate('14/12/2026 18:30'),'2026-12-14');assert.equal(a.validDate('31/02/2026'),null)});
test('juego terminado 0-0 y un 0-0 sin jugar no se confunden',()=>{
 const t=teams[0];const m={id:1,date:'2026-12-19T00:00:00Z',time:'2026-12-19T17:30:00Z',competition:{slug:'segunda-division'},season:{year:2026},home_team:{id:25,name:'Córdoba CF'},away_team:{id:1,name:'Rival de prueba'},home_score:0,away_score:0,status:'FullTime'};
 const [done]=a.parseLaligaMatches({matches:[m]},t);assert.equal(done.score,'0 - 0');assert.equal(done.time,'18:30');
 const [upcoming]=a.parseLaligaMatches({matches:[{...m,status:'Fixture',time:null}]},t);assert.equal(upcoming.score,null);assert.equal(upcoming.time,null);
});
test('rechaza competición o temporada erróneas',()=>{
 const html=p=>'<script id="__NEXT_DATA__">'+JSON.stringify({props:{pageProps:p}})+'</script>';
 assert.throws(()=>a.nextProps(html({season:2025,competition:'segunda-division'})));
 assert.throws(()=>a.nextProps(html({season:2026,competition:'primera-division'})));
 assert.equal(a.nextProps(html({season:2026,competition:'segunda-division'})).season,2026);
});
test('instantánea real inicial sin datos de demostración',()=>{
 const s=JSON.parse(fs.readFileSync(require.resolve('../data/snapshot.json'),'utf8'));assert.equal(s.teams.length,teams.length);
 for(const x of s.teams){assert.ok(teams.some(t=>t.id===x.team.id));for(const m of x.fixtures.value||[]){assert.notEqual(m.ownHome,m.ownAway);if(m.score)assert.match(m.score,/^\d+ - \d+$/)}}
 assert.deepEqual(s.teams.map(x=>x.team),teams);
 const b=s.teams.find(x=>x.team.id==='senior-b-femenino');assert.ok(Array.isArray(b.fixtures.value)&&b.fixtures.value.length>0);assert.ok(Array.isArray(b.table.value)&&b.table.value.filter(r=>r.own).length===1);
 assert.ok(s.teams[0].fixtures.value.length);assert.equal(s.teams[0].table.value.filter(r=>r.own).length,1);
});
test('lector RFAF: local/visitante, dato confirmado, sin inventar marcador',()=>{
 const el=(innerText)=>({innerText}); const row=(round,date,score)=>({cells:[el(String(round)),{querySelectorAll:()=>[el('CORDOBA C.F.'),el('Equipo de prueba'),el(date)]},el(score)]});
 global.document={body:{innerText:'Temporada 2026-2027'},querySelectorAll:()=>[{rows:[el('Jor. Partido Resultado'),row(1,'12/12/2026 12:00','0 - 0 E'),row(2,'19/12/2026','-')]}]};
 global.location={href:'https://www.rfaf.es/'};
 try{const p=a.extractRfafTeam({registeredName:'CORDOBA C.F.',season:'2026-2027'});assert.equal(p.recognized,2);assert.equal(p.matches[0].score,'0 - 0');assert.equal(p.matches[1].score,null);assert.equal(p.matches[1].time,null)}finally{delete global.document;delete global.location}
});
