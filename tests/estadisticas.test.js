'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
process.env.AGENDA_ESTADISTICAS='1';
const s=require('../estadisticas'),g=require('../goleadores'),{teams}=require('../providers');
const url='https://rfaf.es/pnfg/NPcd/NFG_CmpPartido?CodActa=123&cod_primaria=1000120';
const audit=[{"team":"Córdoba B","ownSide":"home","sections":[{"section":"Titulares","sideHint":"home","rowCount":11,"unrecognized":0,"rows":[{"number":1,"person":"J1","name":"Jugador J1"},{"number":2,"person":"J2","name":"Jugador J2"},{"number":4,"person":"J3","name":"Jugador J3"},{"number":5,"person":"J4","name":"Jugador J4"},{"number":6,"person":"J5","name":"Jugador J5"},{"number":7,"person":"J6","name":"Jugador J6"},{"number":10,"person":"J7","name":"Jugador J7"},{"number":11,"person":"J8","name":"Jugador J8"},{"number":18,"person":"J9","name":"Jugador J9"},{"number":21,"person":"J10","name":"Jugador J10"},{"number":22,"person":"J11","name":"Jugador J11"}]},{"section":"Suplentes","sideHint":"home","rowCount":9,"unrecognized":0,"rows":[{"number":8,"person":"J12","name":"Jugador J12"},{"number":9,"person":"J13","name":"Jugador J13"},{"number":16,"person":"J14","name":"Jugador J14"},{"number":20,"person":"J15","name":"Jugador J15"},{"number":23,"person":"J16","name":"Jugador J16"},{"number":26,"person":"J17","name":"Jugador J17"},{"number":27,"person":"J18","name":"Jugador J18"},{"number":28,"person":"J19","name":"Jugador J19"},{"number":29,"person":"J20","name":"Jugador J20"}]},{"section":"Sustituciones","sideHint":"home","rowCount":6,"unrecognized":0,"rows":[{"direction":"in","number":9,"person":"J13","minute":null,"layout":"rfaf"},{"direction":"out","number":11,"person":"J8","minute":"70","layout":"rfaf"},{"direction":"in","number":20,"person":"J15","minute":null,"layout":"rfaf"},{"direction":"out","number":10,"person":"J7","minute":"70","layout":"rfaf"},{"direction":"in","number":28,"person":"J19","minute":null,"layout":"rfaf"},{"direction":"out","number":7,"person":"J6","minute":"83","layout":"rfaf"}]},{"section":"Titulares","sideHint":"away","rowCount":11,"unrecognized":0,"rows":[{"number":13,"person":"J21"},{"number":3,"person":"J22"},{"number":6,"person":"J23"},{"number":8,"person":"J24"},{"number":9,"person":"J25"},{"number":10,"person":"J26"},{"number":15,"person":"J27"},{"number":16,"person":"J28"},{"number":18,"person":"J29"},{"number":21,"person":"J30"},{"number":22,"person":"J31"}]},{"section":"Suplentes","sideHint":"away","rowCount":9,"unrecognized":0,"rows":[{"number":35,"person":"J32"},{"number":1,"person":"J33"},{"number":7,"person":"J34"},{"number":12,"person":"J35"},{"number":14,"person":"J36"},{"number":17,"person":"J37"},{"number":24,"person":"J38"},{"number":25,"person":"J39"},{"number":26,"person":"J40"}]},{"section":"Sustituciones","sideHint":"away","rowCount":8,"unrecognized":0,"rows":[{"direction":"in","number":24,"person":"J38","minute":null,"layout":"rfaf"},{"direction":"out","number":16,"person":"J28","minute":"45","layout":"rfaf"},{"direction":"in","number":7,"person":"J34","minute":null,"layout":"rfaf"},{"direction":"out","number":6,"person":"J23","minute":"64","layout":"rfaf"},{"direction":"in","number":12,"person":"J35","minute":null,"layout":"rfaf"},{"direction":"out","number":21,"person":"J30","minute":"72","layout":"rfaf"},{"direction":"in","number":14,"person":"J36","minute":null,"layout":"rfaf"},{"direction":"out","number":10,"person":"J26","minute":"78","layout":"rfaf"}]},{"section":"Tarjetas","sideHint":"away","rowCount":1,"unrecognized":0,"rows":[{"person":"J36","minute":"80","icon":"tarj_amar.gif","palette":null}]}]},{"team":"Córdoba Femenino","ownSide":"away","sections":[{"section":"Titulares","sideHint":"home","rowCount":11,"unrecognized":0,"rows":[{"number":1,"person":"J1"},{"number":4,"person":"J2"},{"number":5,"person":"J3"},{"number":6,"person":"J4"},{"number":7,"person":"J5"},{"number":8,"person":"J6"},{"number":9,"person":"J7"},{"number":16,"person":"J8"},{"number":18,"person":"J9"},{"number":20,"person":"J10"},{"number":23,"person":"J11"}]},{"section":"Suplentes","sideHint":"home","rowCount":7,"unrecognized":0,"rows":[{"number":27,"person":"J12"},{"number":3,"person":"J13"},{"number":10,"person":"J14"},{"number":11,"person":"J15"},{"number":14,"person":"J16"},{"number":15,"person":"J17"},{"number":17,"person":"J18"}]},{"section":"Titulares","sideHint":"away","rowCount":11,"unrecognized":0,"rows":[{"number":30,"person":"J19","name":"Jugador J19"},{"number":3,"person":"J20","name":"Jugador J20"},{"number":4,"person":"J21","name":"Jugador J21"},{"number":5,"person":"J22","name":"Jugador J22"},{"number":7,"person":"J23","name":"Jugador J23"},{"number":8,"person":"J24","name":"Jugador J24"},{"number":9,"person":"J25","name":"Jugador J25"},{"number":10,"person":"J26","name":"Jugador J26"},{"number":11,"person":"J27","name":"Jugador J27"},{"number":16,"person":"J28","name":"Jugador J28"},{"number":24,"person":"J29","name":"Jugador J29"}]},{"section":"Suplentes","sideHint":"away","rowCount":7,"unrecognized":0,"rows":[{"number":31,"person":"J30","name":"Jugador J30"},{"number":6,"person":"J31","name":"Jugador J31"},{"number":20,"person":"J32","name":"Jugador J32"},{"number":27,"person":"J33","name":"Jugador J33"},{"number":28,"person":"J34","name":"Jugador J34"},{"number":29,"person":"J35","name":"Jugador J35"},{"number":32,"person":"J36","name":"Jugador J36"}]},{"section":"Sustituciones","sideHint":"away","rowCount":10,"unrecognized":0,"rows":[{"direction":"in","number":10,"person":"J14","minute":"64","layout":"rfef"},{"direction":"out","number":6,"person":"J4","minute":null,"layout":"rfef"},{"direction":"in","number":11,"person":"J15","minute":"74","layout":"rfef"},{"direction":"out","number":20,"person":"J10","minute":null,"layout":"rfef"},{"direction":"in","number":17,"person":"J18","minute":"82","layout":"rfef"},{"direction":"out","number":23,"person":"J11","minute":null,"layout":"rfef"},{"direction":"in","number":15,"person":"J17","minute":"82","layout":"rfef"},{"direction":"out","number":18,"person":"J9","minute":null,"layout":"rfef"},{"direction":"in","number":3,"person":"J13","minute":"82","layout":"rfef"},{"direction":"out","number":7,"person":"J5","minute":null,"layout":"rfef"}]},{"section":"Sustituciones","sideHint":"away","rowCount":6,"unrecognized":0,"rows":[{"direction":"in","number":6,"person":"J31","minute":"50","layout":"rfef"},{"direction":"out","number":3,"person":"J20","minute":null,"layout":"rfef"},{"direction":"in","number":29,"person":"J35","minute":"72","layout":"rfef"},{"direction":"out","number":7,"person":"J23","minute":null,"layout":"rfef"},{"direction":"in","number":27,"person":"J33","minute":"90+4","layout":"rfef"},{"direction":"out","number":9,"person":"J25","minute":null,"layout":"rfef"}]},{"section":"Tarjetas","sideHint":"away","rowCount":4,"unrecognized":0,"rows":[{"person":"J10","minute":"53","icon":"tarj_amar.gif","palette":null},{"person":"J7","minute":"61","icon":"tarj_amar.gif","palette":null},{"person":"J5","minute":"63","icon":"tarj_amar.gif","palette":null},{"person":"J18","minute":"84","icon":"tarj_amar.gif","palette":null}]},{"section":"Tarjetas","sideHint":"away","rowCount":3,"unrecognized":0,"rows":[{"person":"J37","minute":"79","icon":"tarj_amar.gif","palette":null},{"person":"J37","minute":"80","icon":"tarj_amar.gif","palette":null},{"person":"J28","minute":"83","icon":"tarj_amar.gif","palette":null}]}]},{"team":"Senior B Femenino","ownSide":"home","sections":[{"section":"Titulares","sideHint":"home","rowCount":11,"unrecognized":0,"rows":[{"number":13,"person":"J1","name":"Jugador J1"},{"number":2,"person":"J2","name":"Jugador J2"},{"number":3,"person":"J3","name":"Jugador J3"},{"number":5,"person":"J4","name":"Jugador J4"},{"number":6,"person":"J5","name":"Jugador J5"},{"number":8,"person":"J6","name":"Jugador J6"},{"number":10,"person":"J7","name":"Jugador J7"},{"number":11,"person":"J8","name":"Jugador J8"},{"number":15,"person":"J9","name":"Jugador J9"},{"number":17,"person":"J10","name":"Jugador J10"},{"number":18,"person":"J11","name":"Jugador J11"}]},{"section":"Suplentes","sideHint":"home","rowCount":6,"unrecognized":0,"rows":[{"number":4,"person":"J12","name":"Jugador J12"},{"number":12,"person":"J13","name":"Jugador J13"},{"number":14,"person":"J14","name":"Jugador J14"},{"number":20,"person":"J15","name":"Jugador J15"},{"number":24,"person":"J16","name":"Jugador J16"},{"number":28,"person":"J17","name":"Jugador J17"}]},{"section":"Sustituciones","sideHint":"home","rowCount":6,"unrecognized":0,"rows":[{"direction":"in","number":24,"person":"J16","minute":null,"layout":"rfaf"},{"direction":"out","number":11,"person":"J8","minute":"80","layout":"rfaf"},{"direction":"in","number":20,"person":"J15","minute":null,"layout":"rfaf"},{"direction":"out","number":18,"person":"J11","minute":"80","layout":"rfaf"},{"direction":"in","number":4,"person":"J12","minute":null,"layout":"rfaf"},{"direction":"out","number":8,"person":"J6","minute":"89","layout":"rfaf"}]},{"section":"Tarjetas","sideHint":"home","rowCount":2,"unrecognized":0,"rows":[{"person":"J4","minute":"62","icon":"tarj_amar.gif","palette":null},{"person":"J10","minute":"88","icon":"tarj_amar.gif","palette":null}]},{"section":"Titulares","sideHint":"away","rowCount":11,"unrecognized":0,"rows":[{"number":1,"person":"J18"},{"number":2,"person":"J19"},{"number":3,"person":"J20"},{"number":4,"person":"J21"},{"number":6,"person":"J22"},{"number":7,"person":"J23"},{"number":8,"person":"J24"},{"number":10,"person":"J25"},{"number":11,"person":"J26"},{"number":12,"person":"J27"},{"number":21,"person":"J28"}]},{"section":"Suplentes","sideHint":"away","rowCount":6,"unrecognized":0,"rows":[{"number":13,"person":"J29"},{"number":5,"person":"J30"},{"number":17,"person":"J31"},{"number":18,"person":"J32"},{"number":20,"person":"J33"},{"number":24,"person":"J34"}]},{"section":"Sustituciones","sideHint":"away","rowCount":10,"unrecognized":0,"rows":[{"direction":"in","number":5,"person":"J30","minute":null,"layout":"rfaf"},{"direction":"out","number":21,"person":"J28","minute":"37","layout":"rfaf"},{"direction":"in","number":17,"person":"J31","minute":null,"layout":"rfaf"},{"direction":"out","number":6,"person":"J22","minute":"37","layout":"rfaf"},{"direction":"in","number":24,"person":"J34","minute":null,"layout":"rfaf"},{"direction":"out","number":10,"person":"J25","minute":"56","layout":"rfaf"},{"direction":"in","number":18,"person":"J32","minute":null,"layout":"rfaf"},{"direction":"out","number":3,"person":"J20","minute":"68","layout":"rfaf"},{"direction":"in","number":13,"person":"J29","minute":null,"layout":"rfaf"},{"direction":"out","number":1,"person":"J18","minute":"68","layout":"rfaf"}]}]},{"team":"Juvenil A","ownSide":"home","sections":[{"section":"Titulares","sideHint":"home","rowCount":11,"unrecognized":0,"rows":[{"number":1,"person":"J1","name":"Jugador J1"},{"number":2,"person":"J2","name":"Jugador J2"},{"number":5,"person":"J3","name":"Jugador J3"},{"number":7,"person":"J4","name":"Jugador J4"},{"number":8,"person":"J5","name":"Jugador J5"},{"number":14,"person":"J6","name":"Jugador J6"},{"number":17,"person":"J7","name":"Jugador J7"},{"number":20,"person":"J8","name":"Jugador J8"},{"number":21,"person":"J9","name":"Jugador J9"},{"number":23,"person":"J10","name":"Jugador J10"},{"number":28,"person":"J11","name":"Jugador J11"}]},{"section":"Suplentes","sideHint":"home","rowCount":7,"unrecognized":0,"rows":[{"number":13,"person":"J12","name":"Jugador J12"},{"number":3,"person":"J13","name":"Jugador J13"},{"number":4,"person":"J14","name":"Jugador J14"},{"number":9,"person":"J15","name":"Jugador J15"},{"number":10,"person":"J16","name":"Jugador J16"},{"number":11,"person":"J17","name":"Jugador J17"},{"number":22,"person":"J18","name":"Jugador J18"}]},{"section":"Titulares","sideHint":"away","rowCount":11,"unrecognized":0,"rows":[{"number":13,"person":"J19"},{"number":4,"person":"J20"},{"number":7,"person":"J21"},{"number":10,"person":"J22"},{"number":16,"person":"J23"},{"number":18,"person":"J24"},{"number":19,"person":"J25"},{"number":20,"person":"J26"},{"number":22,"person":"J27"},{"number":24,"person":"J28"},{"number":28,"person":"J29"}]},{"section":"Suplentes","sideHint":"away","rowCount":7,"unrecognized":0,"rows":[{"number":1,"person":"J30"},{"number":5,"person":"J31"},{"number":11,"person":"J32"},{"number":17,"person":"J33"},{"number":21,"person":"J34"},{"number":26,"person":"J35"},{"number":27,"person":"J36"}]},{"section":"Sustituciones","sideHint":"away","rowCount":6,"unrecognized":0,"rows":[{"direction":"in","number":10,"person":"J16","minute":"46","layout":"rfef"},{"direction":"out","number":20,"person":"J8","minute":null,"layout":"rfef"},{"direction":"in","number":11,"person":"J17","minute":"46","layout":"rfef"},{"direction":"out","number":28,"person":"J11","minute":null,"layout":"rfef"},{"direction":"in","number":9,"person":"J15","minute":"82","layout":"rfef"},{"direction":"out","number":7,"person":"J4","minute":null,"layout":"rfef"}]},{"section":"Sustituciones","sideHint":"away","rowCount":10,"unrecognized":0,"rows":[{"direction":"in","number":17,"person":"J33","minute":"55","layout":"rfef"},{"direction":"out","number":19,"person":"J25","minute":null,"layout":"rfef"},{"direction":"in","number":21,"person":"J34","minute":"55","layout":"rfef"},{"direction":"out","number":18,"person":"J24","minute":null,"layout":"rfef"},{"direction":"in","number":26,"person":"J35","minute":"74","layout":"rfef"},{"direction":"out","number":24,"person":"J28","minute":null,"layout":"rfef"},{"direction":"in","number":5,"person":"J31","minute":"83","layout":"rfef"},{"direction":"out","number":16,"person":"J23","minute":null,"layout":"rfef"},{"direction":"in","number":27,"person":"J36","minute":"83","layout":"rfef"},{"direction":"out","number":10,"person":"J22","minute":null,"layout":"rfef"}]},{"section":"Tarjetas","sideHint":"away","rowCount":2,"unrecognized":0,"rows":[{"person":"J24","minute":"18","icon":"tarj_amar.gif","palette":null},{"person":"J30","minute":"90+2","icon":"tarj_amar.gif","palette":null}]}]},{"team":"Juvenil B","ownSide":"home","sections":[{"section":"Titulares","sideHint":"home","rowCount":11,"unrecognized":0,"rows":[{"number":13,"person":"J1","name":"Jugador J1"},{"number":2,"person":"J2","name":"Jugador J2"},{"number":3,"person":"J3","name":"Jugador J3"},{"number":6,"person":"J4","name":"Jugador J4"},{"number":9,"person":"J5","name":"Jugador J5"},{"number":10,"person":"J6","name":"Jugador J6"},{"number":17,"person":"J7","name":"Jugador J7"},{"number":18,"person":"J8","name":"Jugador J8"},{"number":19,"person":"J9","name":"Jugador J9"},{"number":20,"person":"J10","name":"Jugador J10"},{"number":22,"person":"J11","name":"Jugador J11"}]},{"section":"Suplentes","sideHint":"home","rowCount":6,"unrecognized":0,"rows":[{"number":1,"person":"J12","name":"Jugador J12"},{"number":5,"person":"J13","name":"Jugador J13"},{"number":7,"person":"J14","name":"Jugador J14"},{"number":11,"person":"J15","name":"Jugador J15"},{"number":16,"person":"J16","name":"Jugador J16"},{"number":21,"person":"J17","name":"Jugador J17"}]},{"section":"Sustituciones","sideHint":"home","rowCount":10,"unrecognized":0,"rows":[{"direction":"in","number":7,"person":"J14","minute":null,"layout":"rfaf"},{"direction":"out","number":22,"person":"J11","minute":"45","layout":"rfaf"},{"direction":"in","number":21,"person":"J17","minute":null,"layout":"rfaf"},{"direction":"out","number":18,"person":"J8","minute":"45","layout":"rfaf"},{"direction":"in","number":11,"person":"J15","minute":null,"layout":"rfaf"},{"direction":"out","number":20,"person":"J10","minute":"45","layout":"rfaf"},{"direction":"in","number":16,"person":"J16","minute":null,"layout":"rfaf"},{"direction":"out","number":17,"person":"J7","minute":"54","layout":"rfaf"},{"direction":"in","number":5,"person":"J13","minute":null,"layout":"rfaf"},{"direction":"out","number":19,"person":"J9","minute":"63","layout":"rfaf"}]},{"section":"Tarjetas","sideHint":"home","rowCount":4,"unrecognized":0,"rows":[{"person":"J9","minute":"61","icon":"tarj_amar.gif","palette":null},{"person":"J4","minute":"86","icon":"tarj_amar.gif","palette":null},{"person":"J15","minute":"89","icon":"tarj_amar.gif","palette":null},{"person":"J16","minute":"89","icon":"tarj_amar.gif","palette":null}]},{"section":"Titulares","sideHint":"away","rowCount":11,"unrecognized":0,"rows":[{"number":1,"person":"J18"},{"number":2,"person":"J19"},{"number":3,"person":"J20"},{"number":4,"person":"J21"},{"number":5,"person":"J22"},{"number":6,"person":"J23"},{"number":7,"person":"J24"},{"number":8,"person":"J25"},{"number":9,"person":"J26"},{"number":10,"person":"J27"},{"number":11,"person":"J28"}]},{"section":"Suplentes","sideHint":"away","rowCount":6,"unrecognized":0,"rows":[{"number":13,"person":"J29"},{"number":12,"person":"J30"},{"number":14,"person":"J31"},{"number":15,"person":"J32"},{"number":16,"person":"J33"},{"number":17,"person":"J34"}]},{"section":"Sustituciones","sideHint":"away","rowCount":6,"unrecognized":0,"rows":[{"direction":"in","number":15,"person":"J32","minute":null,"layout":"rfaf"},{"direction":"out","number":7,"person":"J24","minute":"55","layout":"rfaf"},{"direction":"in","number":14,"person":"J31","minute":null,"layout":"rfaf"},{"direction":"out","number":10,"person":"J27","minute":"63","layout":"rfaf"},{"direction":"in","number":17,"person":"J34","minute":null,"layout":"rfaf"},{"direction":"out","number":11,"person":"J28","minute":"80","layout":"rfaf"}]},{"section":"Tarjetas","sideHint":"away","rowCount":5,"unrecognized":0,"rows":[{"person":"J24","minute":"18","icon":"tarj_amar.gif","palette":null},{"person":"J35","minute":"21","icon":"tarj_amar.gif","palette":null},{"person":"J20","minute":"50","icon":"tarj_amar.gif","palette":null},{"person":"J28","minute":"75","icon":"tarj_amar.gif","palette":null},{"person":"J18","minute":"82","icon":"tarj_amar.gif","palette":null}]}]},{"team":"Cadete A","ownSide":"home","sections":[{"section":"Titulares","sideHint":"home","rowCount":11,"unrecognized":0,"rows":[{"number":1,"person":"J1","name":"Jugador J1"},{"number":2,"person":"J2","name":"Jugador J2"},{"number":3,"person":"J3","name":"Jugador J3"},{"number":4,"person":"J4","name":"Jugador J4"},{"number":5,"person":"J5","name":"Jugador J5"},{"number":6,"person":"J6","name":"Jugador J6"},{"number":7,"person":"J7","name":"Jugador J7"},{"number":8,"person":"J8","name":"Jugador J8"},{"number":9,"person":"J9","name":"Jugador J9"},{"number":10,"person":"J10","name":"Jugador J10"},{"number":11,"person":"J11","name":"Jugador J11"}]},{"section":"Suplentes","sideHint":"home","rowCount":6,"unrecognized":0,"rows":[{"number":13,"person":"J12","name":"Jugador J12"},{"number":14,"person":"J13","name":"Jugador J13"},{"number":15,"person":"J14","name":"Jugador J14"},{"number":16,"person":"J15","name":"Jugador J15"},{"number":17,"person":"J16","name":"Jugador J16"},{"number":18,"person":"J17","name":"Jugador J17"}]},{"section":"Tarjetas","sideHint":"home","rowCount":1,"unrecognized":0,"rows":[{"person":"J10","minute":"55","icon":"tarj_amar.gif","palette":null}]},{"section":"Titulares","sideHint":"away","rowCount":11,"unrecognized":0,"rows":[{"number":13,"person":"J18"},{"number":3,"person":"J19"},{"number":4,"person":"J20"},{"number":5,"person":"J21"},{"number":8,"person":"J22"},{"number":10,"person":"J23"},{"number":12,"person":"J24"},{"number":16,"person":"J25"},{"number":18,"person":"J26"},{"number":19,"person":"J27"},{"number":21,"person":"J28"}]},{"section":"Suplentes","sideHint":"away","rowCount":7,"unrecognized":0,"rows":[{"number":1,"person":"J29"},{"number":2,"person":"J30"},{"number":11,"person":"J31"},{"number":14,"person":"J32"},{"number":15,"person":"J33"},{"number":20,"person":"J34"},{"number":27,"person":"J35"}]},{"section":"Tarjetas","sideHint":"away","rowCount":4,"unrecognized":0,"rows":[{"person":"J20","minute":"32","icon":"tarj_amar.gif","palette":null},{"person":"J18","minute":"42","icon":"tarj_amar.gif","palette":null},{"person":"J25","minute":"61","icon":"tarj_amar.gif","palette":null},{"person":"J28","minute":"89","icon":"tarj_amar.gif","palette":null}]}]},{"team":"Infantil B","ownSide":"away","sections":[{"section":"Titulares","sideHint":"home","rowCount":11,"unrecognized":0,"rows":[{"number":13,"person":"J1"},{"number":2,"person":"J2"},{"number":3,"person":"J3"},{"number":4,"person":"J4"},{"number":5,"person":"J5"},{"number":6,"person":"J6"},{"number":7,"person":"J7"},{"number":8,"person":"J8"},{"number":9,"person":"J9"},{"number":10,"person":"J10"},{"number":11,"person":"J11"}]},{"section":"Suplentes","sideHint":"home","rowCount":5,"unrecognized":0,"rows":[{"number":1,"person":"J12"},{"number":12,"person":"J13"},{"number":14,"person":"J14"},{"number":15,"person":"J15"},{"number":16,"person":"J16"}]},{"section":"Tarjetas","sideHint":"home","rowCount":2,"unrecognized":0,"rows":[{"person":"J6","minute":"47","icon":"tarj_amar.gif","palette":null},{"person":"J7","minute":"60","icon":"tarj_roja.gif","palette":null}]},{"section":"Titulares","sideHint":"away","rowCount":11,"unrecognized":0,"rows":[{"number":13,"person":"J17","name":"Jugador J17"},{"number":3,"person":"J18","name":"Jugador J18"},{"number":4,"person":"J19","name":"Jugador J19"},{"number":6,"person":"J20","name":"Jugador J20"},{"number":9,"person":"J21","name":"Jugador J21"},{"number":10,"person":"J22","name":"Jugador J22"},{"number":11,"person":"J23","name":"Jugador J23"},{"number":15,"person":"J24","name":"Jugador J24"},{"number":17,"person":"J25","name":"Jugador J25"},{"number":18,"person":"J26","name":"Jugador J26"},{"number":19,"person":"J27","name":"Jugador J27"}]},{"section":"Suplentes","sideHint":"away","rowCount":7,"unrecognized":0,"rows":[{"number":1,"person":"J28","name":"Jugador J28"},{"number":2,"person":"J29","name":"Jugador J29"},{"number":5,"person":"J30","name":"Jugador J30"},{"number":7,"person":"J31","name":"Jugador J31"},{"number":8,"person":"J32","name":"Jugador J32"},{"number":12,"person":"J33","name":"Jugador J33"},{"number":16,"person":"J34","name":"Jugador J34"}]}]}];
const find=name=>teams.find(t=>t.name===name);
function parse(c){const t=find(c.team),m={ownHome:c.ownSide==='home',ownAway:c.ownSide==='away'};return s.parseFederationStats(c,t,m,url)}
test('siete muestras reales anonimizadas: alineaciones, sustituciones, tarjetas y cobertura',()=>{
 for(const a of audit){const r=parse(a);assert(r.detail,a.team);assert.equal(r.detail.players.filter(p=>p.starter).length,11);assert(r.detail.players.every(p=>p.name.startsWith('Jugador ')));
  if(['Córdoba B','Senior B Femenino','Juvenil A','Juvenil B'].includes(a.team)){assert(r.detail.cards,a.team);assert(r.detail.minutes,a.team);assert.equal(r.detail.players.reduce((n,p)=>n+p.minutes,0),990)}
  if(a.team==='Córdoba Femenino'){assert.equal(r.detail.cards,true);assert.equal(r.detail.minutes,true);assert.equal(r.detail.participation,true)}
  if(['Cadete A','Infantil B'].includes(a.team)){assert.equal(r.detail.minutes,false);assert.equal(r.detail.participation,false);assert(r.detail.players.some(p=>p.played===null))}
 }
});
test('excluye las tarjetas de quien no figura entre titulares o suplentes',()=>{
 const a=JSON.parse(JSON.stringify(audit.find(x=>x.team==='Córdoba Femenino')));a.staff=['J37'];const r=parse(a);assert(r.detail.cards);assert(r.detail.minutes);assert.equal(r.detail.players.reduce((n,p)=>n+p.minutes,0),990);assert(!r.detail.players.some(p=>p.name==='Jugador J37'));
});
test('expulsión por dos amarillas y minutos reglamentarios; no duplica roja posterior',()=>{
 const t=find('Juvenil A'),m={ownHome:true,ownAway:false};
 const roster=Array.from({length:14},(_,i)=>({person:'P'+i,name:'Jugador '+i,starter:i<11}));
 const pairs=[{in:'P11',out:'P2',minute:'46'},{in:'P12',out:'P3',minute:'65'}];
 const events=[{person:'P5',kind:'yellow',minute:'50'},{person:'P5',kind:'yellow',minute:'80'},{person:'P5',kind:'red',minute:'80'}];
 const r=s.buildStats(t,m,url,roster,pairs,events,{subsComplete:true,cardsComplete:true});
 assert(r.detail.minutes);assert.equal(r.detail.players[5].yellow,2);assert.equal(r.detail.players[5].red,1);assert.equal(r.detail.players[5].minutes,80);assert.equal(r.detail.players[12].minutes,25);assert.equal(r.detail.players[13].played,false);assert.equal(r.detail.players.reduce((sum,p)=>sum+p.minutes,0),980);
 const invalid=s.buildStats(t,m,url,roster,[...pairs,{in:'P2',out:'P4',minute:'80'}],events,{subsComplete:true,cardsComplete:true});assert(!invalid.detail.minutes);assert.equal(invalid.detail.players[13].played,null);
});
test('LALIGA: titular/suplente explícito, lineup_off comprobado y nunca rival',()=>{
 const t=teams[0],m={ownHome:true,ownAway:false};
 const person=i=>({id:i+1,nickname:'Jugador '+i});const players=Array.from({length:14},(_,i)=>({person:person(i),team:{id:25}}));
 const p={data:{lineups:{home:{startingXI:players.slice(0,11),subs:players.slice(11)},away:{startingXI:[{person:{name:'RIVAL PRIVADO'}}]}}},events:[
 {id:1,match_event_kind:{name:'Change',collection:'substitution'},lineup:players[11],lineup_off:players[3],clock:'60'},
 {id:2,match_event_kind:{name:'Yellow',collection:'booking'},lineup:players[4],clock:'50'},
 {id:3,match_event_kind:{name:'Red',collection:'booking'},lineup:players[4],clock:'80'},
 {id:4,match_event_kind:{name:'Yellow',collection:'booking'},lineup:{person:{name:'RIVAL PRIVADO'},team:{id:999}},clock:'51'}]};
 const r=s.parseLaligaStats(p,t,m,'https://laliga.com/partido/temporada-2026-2027-laliga-hypermotion-ccf-rival-1');assert(r.detail.minutes);assert.equal(r.detail.players.find(p=>p.name==='Jugador 11').minutes,30);assert.equal(r.detail.players.find(p=>p.name==='Jugador 4').red,1);assert(!JSON.stringify(r.detail).includes('RIVAL PRIVADO'));
 assert.equal(s.parseLaligaStats({...p,data:{lineups:{home:{unknown:players}}}},t,m,url).detail,null);
});
test('caché: solo mismo partido, campos autorizados, sin nombres rivales ni campos extra',()=>{
 const c=audit[0],t=find(c.team),r=parse(c),m={id:'j17',round:17,date:'2026-12-19',home:'CORDOBA C.F.',away:'RIVAL',score:'2 - 0',ownHome:true,ownAway:false,status:'Resultado publicado'},prev={...m,statsDetails:{...r.detail,debug:'RIVAL PRIVADO'}};
 const a=g.restoreDetails(t,[m],[prev])[0];assert(a.statsDetails);assert(!JSON.stringify(a.statsDetails).includes('RIVAL PRIVADO'));assert.equal(g.restoreDetails(t,[{...m,score:'1 - 0'}],[prev])[0].statsDetails,undefined);
 process.env.AGENDA_ESTADISTICAS='0';assert.equal(g.restoreDetails(t,[m],[prev])[0].statsDetails,undefined);process.env.AGENDA_ESTADISTICAS='1';
});
test('reutiliza una ficha con goles verificados para enriquecer estadísticas y respeta espera',()=>{
 const t=find('Juvenil B'),m={id:'j1',status:'Resultado publicado',date:'2026-12-19',round:1,score:'0 - 0',ownHome:true,ownAway:false,goalDetails:{source:url,events:[],verifiedAt:'2026-12-19T13:00:00Z'}};
 const now=Date.parse('2026-12-19T14:00:00Z'),x={team:t,fixtures:{value:[m],updatedAt:new Date(now).toISOString()},table:{value:[],updatedAt:new Date(now).toISOString()}};
 let q=g.planDetails([x],now,12).selected.RFAF;assert.equal(q.length,1);assert.equal(q[0].goalDue,false);assert.equal(q[0].needStats,true);
 m.statsAttemptAt=new Date(now).toISOString();m.statsAttemptVersion=s.QUERY_VERSION;assert.equal(g.planDetails([x],now,12).selected.RFAF.length,0);
});

// Acta RFAF 2639702, Jornada 3 (Tomares-Córdoba B). Datos deportivos
// observados, con identificadores de prueba en lugar de nombres.
function tomaresFixture(){
 const t=find('Córdoba B'),m={id:'cordoba-b-j3',round:3,date:'2026-09-20',home:'U.D. TOMARES',away:'CORDOBA C.F.',score:'2 - 0',status:'Resultado publicado',ownHome:false,ownAway:true};
 const block=(section,sideHint,rows)=>({section,sideHint,rows,rowCount:rows.length,unrecognized:0});
 const roster=(side,nums)=>nums.map(number=>({number,person:side+number,...(side==='A'?{name:'Jugador A'+number}:{})}));
 const card=(person,minute,icon='tarj_amar.gif')=>({person,minute:String(minute),icon});
 const pairs=[[6,16,46],[17,7,46],[28,4,46],[9,29,61],[23,21,80]].flatMap(([a,b,minute])=>[{person:'A'+a,number:a,direction:'in',minute:null,layout:'rfaf'},{person:'A'+b,number:b,direction:'out',minute:String(minute),layout:'rfaf'}]);
 const sections=[
  block('Titulares','home',roster('H',[13,3,5,6,7,10,11,14,18,20,22])),
  block('Suplentes','home',roster('H',[1,4,8,12,15,19,21,23,25])),
  block('Tarjetas','home',[card('H11',39),card('H14',82)]),
  block('Titulares','away',roster('A',[1,2,4,5,7,11,16,18,20,21,29])),
  block('Suplentes','away',roster('A',[26,3,6,9,17,23,28])),
  block('Sustituciones','away',pairs),
  block('Tarjetas','away',[card('A20',15),card('A20',18),card('TECNICO',26),card('A16',42),card('A18',50)])
 ];
 return {t,m,structure:{sections,staff:[]},card,block,url:'https://www.rfaf.es/pnfg/NPcd/NFG_CmpPartido?cod_primaria=1000120&CodActa=2639702&cod_acta=2639702'};
}
test('Acta real J3: doble amarilla 15 y 18, sin roja explícita, entrenador 26 no cuenta',()=>{
 const f=tomaresFixture(),r=s.parseFederationStats(f.structure,f.t,f.m,f.url);
 assert(r.detail.cards);assert(r.detail.minutes);assert(r.detail.participation);
 const player=r.detail.players.find(p=>p.name==='Jugador A20');
 assert.equal(player.yellow,2);assert.equal(player.red,1);assert.equal(player.minutes,18);
 assert.equal(r.detail.players.reduce((n,p)=>n+p.yellow,0),4);
 assert.equal(r.detail.players.reduce((n,p)=>n+p.red,0),1);
 assert.equal(r.detail.players.reduce((n,p)=>n+p.minutes,0),918);
 assert(!JSON.stringify(r.detail).includes('TECNICO'));assert.deepEqual(r.warnings,[]);
});
test('segunda amarilla con/sin icono explícito de roja, orden indistinto, o fila combinada',()=>{
 const roster=Array.from({length:11},(_,i)=>({person:'P'+i,name:'Jugador '+i,starter:true}));
 const t=find('Córdoba B'),m={ownHome:true,ownAway:false};
 const ev=(kind,minute)=>({person:'P1',kind,minute:String(minute)});
 for(const events of [
  [ev('yellow',15),ev('yellow',18)],
  [ev('yellow',15),ev('red',18),ev('yellow',18)],
  [ev('yellow',15),ev('yellow',18),ev('red',19)],
  [ev('yellow',15),ev('second-yellow',18),ev('red',18)],
  [ev('yellow',15),ev('yellow',18),ev('second-yellow',18),ev('red',18)],
  [ev('second-yellow',18)],
  [ev('yellow',18),ev('yellow',18)]
 ]){
  const r=s.buildStats(t,m,url,roster,[],events,{subsComplete:true,cardsComplete:true});
  assert(r.detail.cards);assert(r.detail.minutes);
  assert.deepEqual([r.detail.players[1].yellow,r.detail.players[1].red,r.detail.players[1].minutes],[2,1,18]);
 }
 const direct=s.buildStats(t,m,url,roster,[],[ev('yellow',15),ev('red',18)],{subsComplete:true,cardsComplete:true});
 assert.deepEqual([direct.detail.players[1].yellow,direct.detail.players[1].red],[1,1]);
 const inconsistent=s.buildStats(t,m,url,roster,[],[ev('red',15),ev('yellow',18),ev('yellow',19)],{subsComplete:true,cardsComplete:true});
 assert(inconsistent.detail.cards);assert(!inconsistent.detail.minutes);
});
test('descarta tarjetas de personal no alineado en las 19 categorías federadas; no confunde suplentes y rivales',()=>{
 for(const t of teams.filter(t=>t.provider!=='LALIGA')){
  const n=/^(alevin|benjamin|prebenjamin)-/.test(t.id)?7:11;
  const f=tomaresFixture(),make=(side,start,num)=>Array.from({length:num},(_,i)=>({person:side+(start+i),number:start+i,...(side==='A'?{name:'Jugador '+side+(start+i)}:{})}));
  const sections=[f.block('Titulares','home',make('H',1,n)),f.block('Suplentes','home',make('H',21,2)),f.block('Titulares','away',make('A',1,n)),f.block('Suplentes','away',make('A',21,2)),f.block('Tarjetas','away',[f.card('A1',15),f.card('A1',18),f.card('A21',36),f.card('TECNICO',26),f.card('TECNICO2',50,'tarj_roja.gif'),f.card('H1',40)])];
  const r=s.parseFederationStats({sections,staff:[]},t,f.m,f.url);
  assert(r.detail.cards,t.name);assert.equal(r.detail.players.find(p=>p.name==='Jugador A1').yellow,2);assert.equal(r.detail.players.find(p=>p.name==='Jugador A1').red,1);
  assert.equal(r.detail.players.find(p=>p.name==='Jugador A21').yellow,1);assert(!JSON.stringify(r.detail).includes('TECNICO'));
 }
});
test('fila ilegible y nombre ambiguo todavía impiden validar; no se inventan ceros',()=>{
 let f=tomaresFixture();f.structure.sections.at(-1).unrecognized=1;assert(!s.parseFederationStats(f.structure,f.t,f.m,f.url).detail.cards);
 f=tomaresFixture();f.structure.sections[0].rows[0].person='A20';assert(!s.parseFederationStats(f.structure,f.t,f.m,f.url).detail.cards);
});
test('LALIGA: ignora técnicos no alineados, conserva tarjetas de suplentes y doble amarilla',()=>{
 const t=teams[0],m={ownHome:true,ownAway:false};
 const player=i=>({person:{id:i,nickname:'Jugador '+i},team:{id:25}});
 const rows=Array.from({length:14},(_,i)=>player(i+1));
 const booking=(id,person,kind,minute)=>({id,match_event_kind:{name:kind,collection:'booking'},lineup:person,clock:String(minute)});
 const events=[booking(1,rows[0],'Yellow',15),booking(2,rows[0],'Yellow',18),booking(3,rows[0],'Red',18),booking(4,player(99),'Yellow',26),booking(5,rows[11],'Yellow',42),booking(6,{person:{id:100,nickname:'Jugador 1'},team:{id:25}},'Yellow',25)];
 const r=s.parseLaligaStats({data:{lineups:{home:{startingXI:rows.slice(0,11),subs:rows.slice(11)}}},events},t,m,url);
 assert(r.detail.cards);assert.equal(r.detail.players[0].yellow,2);assert.equal(r.detail.players[0].red,1);assert.equal(r.detail.players[0].minutes,18);assert.equal(r.detail.players[11].yellow,1);assert.equal(r.detail.players.reduce((n,p)=>n+p.yellow,0),3);
});
test('nueva versión reintenta pendientes sin borrar los datos ya validados',()=>{
 const f=tomaresFixture(),d=s.parseFederationStats(f.structure,f.t,f.m,f.url).detail;
 const partial={...d,cards:false,minutes:false,players:d.players.map(p=>({...p,minutes:null,yellow:null,red:null}))};
 const now=Date.parse('2026-12-21T17:00:00Z');
 const m={...f.m,goalDetails:{source:f.url,events:[{minute:'3',type:'goal',side:'home'},{minute:'38',type:'goal',side:'home'}],verifiedAt:'2026-12-21T16:30:00Z'},statsDetails:partial,statsAttemptVersion:2,statsAttemptAt:'2026-12-21T16:59:00Z'};
 const restored=g.restoreDetails(f.t,[f.m],[m])[0];assert(restored.statsDetails);assert.equal(restored.statsAttemptAt,undefined);
 const row=match=>({team:f.t,fixtures:{value:[match],updatedAt:new Date(now).toISOString()},table:{value:[],updatedAt:new Date(now).toISOString()}});
 assert(g.planDetails([row(restored)],now,12).selected.RFAF[0].needStats);
 assert.equal(g.planDetails([row({...restored,statsAttemptVersion:s.QUERY_VERSION,statsAttemptAt:new Date(now).toISOString()})],now,12).selected.RFAF.length,0);
 assert.equal(g.planDetails([row({...restored,statsDetails:d})],now,12).selected.RFAF.length,0);
});

// J12 Celta Fortuna-Córdoba: los tipos de tarjeta y cambios de la ficha
// oficial, con identidades de prueba y el comentario VAR contradictorio.
test('LALIGA J12: Straight Red vigente 45+2 y Second Yellow 85 son dos expulsiones, no se confunden con VAR',()=>{
 const t=teams[0],m={ownHome:false,ownAway:true};
 const rows=Array.from({length:18},(_,i)=>({person:{id:i+1,nickname:'Jugador '+i},team:{id:25},status:i<11?'Starter':'Substitute'}));
 const e=(id,i,kind,collection,clock,extra={})=>({id,match_event_kind:{name:kind,collection},lineup:rows[i],clock,period:Number(clock.split('+')[0])<=45?'FirstHalf':'SecondHalf',...extra});
 const events=[
  e(1,0,'Yellow','booking','35'), // Isma
  e(2,2,'Yellow','booking','41'), // Carracedo
  e(3,1,'Card upgrade','var','44',{decision:'cancelled'}), // VAR no es sanción
  e(4,11,'Tactical','substitution','46',{lineup_off:rows[2]}),
  e(5,1,'Straight Red','booking','45+2'), // Álex Martín
  e(6,12,'Tactical','substitution','61',{lineup_off:rows[3]}),
  e(7,13,'Tactical','substitution','61',{lineup_off:rows[4]}),
  e(8,14,'Tactical','substitution','61',{lineup_off:rows[5]}),
  e(9,15,'Tactical','substitution','77',{lineup_off:rows[6]}),
  e(10,0,'Second Yellow','booking','85'),
  e(11,15,'Yellow','booking','87')
 ];
 const r=s.parseLaligaStats({data:{lineups:{away:{starts:rows.slice(0,11),subs:rows.slice(11)}},stats:{away:{total_red_card:2,second_yellow:1}}},events},t,m,'https://www.laliga.com/partido/temporada-2026-2027-laliga-hypermotion-rc-celta-fortuna-cordoba-cf-12');
 assert(r.detail.cards);assert(r.detail.minutes);assert(r.detail.participation);assert.deepEqual(r.warnings,[]);
 assert.deepEqual([r.detail.players[0].yellow,r.detail.players[0].red,r.detail.players[0].minutes],[2,1,85]);
 assert.deepEqual([r.detail.players[1].yellow,r.detail.players[1].red,r.detail.players[1].minutes],[0,1,45]);
 assert.equal(r.detail.players.reduce((n,p)=>n+p.red,0),2);
 assert.equal(r.detail.players.reduce((n,p)=>n+p.minutes,0),940);
});

// J9 Tomares-Juvenil A: minutos y dorsales de la ficha oficial; 999
// en una roja de un suplente incorporado en el 82, posterior al final.
test('RFEF J9: roja 999 cuenta sin restar minutos y sin alterar las sustituciones',()=>{
 const t=find('Juvenil A'),m={ownHome:false,ownAway:true};
 const f=tomaresFixture(),roster=(side,nums)=>nums.map(number=>({number,person:side+number,...(side==='A'?{name:'Jugador A'+number}:{})}));
 const pairs=[[9,23,60],[7,19,60],[28,11,70],[4,10,82],[17,20,82]].flatMap(([a,b,minute])=>[{person:'A'+a,number:a,direction:'in',minute:String(minute),layout:'rfef'},{person:'A'+b,number:b,direction:'out',minute:null,layout:'rfef'}]);
 const sections=[
  f.block('Titulares','home',roster('H',[1,2,3,4,5,6,7,8,9,10,11])),
  f.block('Suplentes','home',roster('H',[12,13,14,15,16,17,18])),
  f.block('Tarjetas','home',[f.card('H7',81,'tarj_roja.gif'),f.card('H8',999,'tarj_roja.gif')]),
  f.block('Titulares','away',roster('A',[13,2,3,5,10,11,14,19,20,21,23])),
  f.block('Suplentes','away',roster('A',[1,4,6,7,9,17,28])),
  f.block('Sustituciones','away',pairs),
  f.block('Tarjetas','away',[f.card('A11',16),f.card('A17',999,'tarj_roja.gif')])
 ];
 const r=s.parseFederationStats({sections},t,m,'https://marcadores.rfef.es/pnfg/NPcd/NFG_CmpPartido?cod_primaria=1000120&CodActa=70705583&cod_acta=70705583');
 assert(r.detail.cards);assert(r.detail.minutes);assert(r.detail.participation);assert.deepEqual(r.warnings,[]);
 const player=r.detail.players.find(p=>p.name==='Jugador A17');
 assert.deepEqual([player.yellow,player.red,player.minutes],[0,1,8]);
 assert.equal(r.detail.players.reduce((n,p)=>n+p.minutes,0),990);
 // 999 no es un minuto ordinario para sustituciones ni otros códigos anómalos.
 const bad=structuredClone(sections);bad.at(-2).rows[0].minute='999';
 assert(!s.parseFederationStats({sections:bad},t,m,url).detail.minutes);
 const badCard=structuredClone(sections);badCard.at(-1).rows[1].minute='998';
 const pending=s.parseFederationStats({sections:badCard},t,m,url);
 assert(!pending.detail.cards);assert(pending.warnings.includes('MINUTO_TARJETA_NO_RECONOCIDO'));
});
test('999 equivale al final en ambas federaciones, incluso si hay dos amarillas',()=>{
 for(const t of [find('Juvenil A'),find('Córdoba B')]){
  const roster=Array.from({length:11},(_,i)=>({person:'P'+i,name:'Jugador '+i,starter:true}));
  const r=s.buildStats(t,{ownHome:true},url,roster,[],[{person:'P1',kind:'yellow',minute:'90+4'},{person:'P1',kind:'yellow',minute:'999'}],{subsComplete:true,cardsComplete:true});
  assert(r.detail.cards);assert(r.detail.minutes);assert.deepEqual([r.detail.players[1].yellow,r.detail.players[1].red,r.detail.players[1].minutes],[2,1,90]);
 }
});
test('goles federativos con minuto 999 se publican en el 90 y se corrige también la caché conservada',()=>{
 for(const t of [find('Juvenil A'),find('Córdoba B')]){
  const source=t.provider==='RFEF'?'https://marcadores.rfef.es/pnfg/NPcd/NFG_CmpPartido?CodActa=123':url;
  const m={id:'j9',round:9,date:'2026-11-18',home:'CORDOBA C.F.',away:'RIVAL',score:'2 - 0',ownHome:true,ownAway:false,status:'Resultado publicado'};
  const p={heading:'Temporada 2026-2027 Jornada 9 18-11-2026',home:m.home,away:m.away,score:[2,0],goals:[{type:'goal',result:[1,0],minute:'90+2',name:'Jugador A'},{type:'goal',result:[2,0],minute:'999',name:'Jugador B'}]};
  const fresh=g.parseFederationDetails(p,m,t,source);
  assert.deepEqual(fresh.events.map(e=>e.minute),['90+2','90']);
  const old={...m,goalDetails:{...fresh,events:fresh.events.map((e,i)=>i===1?{...e,minute:'999'}:e)}};
  assert.deepEqual(g.restoreDetails(t,[m],[old])[0].goalDetails.events.map(e=>e.minute),['90+2','90']);
 }
});
