'use strict';
// Registro explícito 26/27. El nombre público es independiente del nombre federativo.
const SEASON = '2026-2027';
const FED_SEASON = '22';
const LL = 'https://www.laliga.com';
const clubFicha = 'https://www.rfaf.es/pnfg/NPcd/NFG_VisCompeticiones_Club?cod_primaria=1000123&codclub=4001&codtemporada=22';
const make = (id,name,competition,group,provider,competitionId,groupId,teamCode,registeredName='CORDOBA C.F.') => {
  const base = provider === 'RFEF' ? 'https://marcadores.rfef.es/pnfg/NPcd/' : 'https://www.rfaf.es/pnfg/NPcd/';
  const q = new URLSearchParams({cod_primaria:'1000120',codtemporada:FED_SEASON,codcompeticion:competitionId,codgrupo:groupId});
  const urls = {calendar:base+'NFG_VisCalendario_Vis?'+q+'&CDetalle=1', table:base+'NFG_VisClasificacion?'+q,
    group:base+'NFG_VisGrupos_Vis?cod_primaria=1000123&codcompeticion='+competitionId+'&codgrupo='+groupId,
    team:base+'NFG_VisCompeticiones_Grupo?cod_primaria=1000123&codequipo='+teamCode+'&codgrupo='+groupId};
  return {id,name,competition,group,provider,competitionId:String(competitionId),groupId:String(groupId),teamCode:String(teamCode),registeredName,season:SEASON,urls};
};
const teams = [
 {id:'cordoba-cf',name:'Córdoba CF',competition:'LALIGA HYPERMOTION',group:'',provider:'LALIGA',teamCode:'25',season:SEASON,registeredName:'Córdoba CF',urls:{calendar:LL+'/clubes/cordoba-cf/proximos-partidos',results:LL+'/clubes/cordoba-cf/resultados',table:LL+'/laliga-hypermotion/clasificacion'}},
 make('cordoba-b','Córdoba B','3ª Federación','Grupo 10','RFAF',48465908,48710554,400116),
 make('cordoba-femenino','Córdoba Femenino','Segunda Federación de Fútbol Femenino','Grupo 3','RFEF',33836146,33836149,208700,'Córdoba CF'),
 make('senior-b-femenino','Senior B Femenino','3ª Federación de Fútbol Femenino','Grupo 10','RFAF',48466533,48621916,12884112),
 make('juvenil-a','Juvenil A','División de Honor Juvenil','Grupo 4','RFEF',33836116,33836120,206107,'Córdoba CF'),
 make('juvenil-b','Juvenil B','Liga Nacional Juvenil','Grupo 14','RFAF',48465911,48908449,400118),
 make('cadete-a','Cadete A','División de Honor Cadete','Grupo único','RFAF',48466083,48466084,400120),
 make('cadete-b','Cadete B','1ª Andaluza Cadete','Grupo 1','RFAF',48466085,48466086,400119),
 make('cadete-femenino','Cadete Femenino','1ª Andaluza Femenina Cadete','Grupo único','RFAF',48466536,48638475,12884113),
 make('infantil-a','Infantil A','División de Honor Infantil','Grupo único','RFAF',48466088,48466089,400121),
 make('infantil-b','Infantil B','2ª Andaluza Infantil','Grupo único','RFAF',48466114,48466115,16592190),
 make('infantil-femenino','Infantil Femenino','2ª Andaluza Femenina Cadete','Grupo único','RFAF',49074901,49074936,13028220),
 make('alevin-a','Alevín A','1ª Andaluza Alevín','Grupo 1','RFAF',48465914,48465915,400122),
 make('alevin-b','Alevín B','2ª Andaluza Alevín','Grupo único','RFAF',48466122,48466123,400123),
 make('alevin-femenino','Alevín Femenino','4ª Andaluza Alevín','Grupo VI','RFAF',49595441,49596779,13028226),
 make('benjamin-a','Benjamín A','2ª Andaluza Benjamín','Grupo único','RFAF',48466133,48466134,400124),
 make('benjamin-b','Benjamín B','3ª Andaluza Benjamín','Grupo I','RFAF',48466288,48466289,16921428),
 make('benjamin-femenino','Benjamín Femenino','4ª Andaluza Benjamín','Grupo V','RFAF',49689673,50069414,14938362),
 make('prebenjamin-a','Prebenjamín A','Prebenjamín Córdoba','Grupo II','RFAF',49411514,49640679,20954267,'CORDOBA C.F. "A"'),
 make('prebenjamin-b','Prebenjamín B','Prebenjamín Córdoba','Grupo V','RFAF',49411514,49641265,28563788,'CORDOBA C.F. "B"')
].map((t,index)=>({...t,order:index+1}));
module.exports={teams,SEASON,FED_SEASON,clubFicha};
