'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {teams,SEASON}=require('./providers');
const adapters=require('./adapters');
const {loadTeam,closeBrowser}=adapters;
const {restoreDetails,refreshDetails}=require('./goleadores');
const {refreshHistory}=require('./historico');
const {seasonRankings,PDF_LOGO}=require('./rankings');
const DATA=process.env.DATA_DIR||path.join(__dirname,'data'),FILE=path.join(DATA,'snapshot.json');
const empty=()=>({season:SEASON,teams:teams.map(team=>({team,fixtures:{value:null,updatedAt:null,error:null},table:{value:null,updatedAt:null,error:null}})),lastAttempt:null,refreshing:false});
let snapshot=empty(),run;
async function init(){try{const old=JSON.parse(await fs.readFile(FILE,'utf8'));if(old.season===SEASON)snapshot={...old,refreshing:false,teams:teams.map(t=>{const prev=old.teams.find(x=>x.team.id===t.id&&x.team.provider===t.provider&&x.team.competitionId===t.competitionId&&x.team.groupId===t.groupId);return prev?{...prev,team:t}:empty().teams.find(x=>x.team.id===t.id)})}}catch(e){if(e.code!=='ENOENT')console.warn('Caché no válida:',e.message)}}
async function persist(){await fs.mkdir(DATA,{recursive:true});const temp=FILE+'.tmp';await fs.writeFile(temp,JSON.stringify({...snapshot,refreshing:false},null,2));await fs.rename(temp,FILE)}
function merge(prev,next){return next&&Array.isArray(next.value)?{value:next.value,updatedAt:new Date().toISOString(),error:null}:{...prev,error:String(next?.error||'Sin respuesta').slice(0,350)}}
async function refresh(){if(run)return run;snapshot.refreshing=true;snapshot.lastAttempt=new Date().toISOString();run=(async()=>{
 try{const refreshStarted=Date.now();let nextIndex=0;const previousFixtures=new Map(snapshot.teams.map(x=>[x.team.id,x.fixtures.value]));
 const consecutiveFailures=new Map();
 const interrupted=new Set();
 const worker=async()=>{while(nextIndex<teams.length){const i=nextIndex++,team=teams[i],prev=snapshot.teams[i];let result;
 if(interrupted.has(team.provider)){
   const error='Consulta aplazada: la fuente ha fallado repetidamente en esta ejecución. Se conservan los últimos datos válidos.';
   result={fixtures:{error},table:{error}};
 }else{
   try{result=await loadTeam(team,prev)}catch(e){result={fixtures:{error:e.message},table:{error:e.message}}}
   if(team.provider!=='LALIGA'){
    if(!Array.isArray(result.fixtures?.value)&&!Array.isArray(result.table?.value)){
     const failures=(consecutiveFailures.get(team.provider)||0)+1;consecutiveFailures.set(team.provider,failures);
     if(failures>=2)interrupted.add(team.provider);
    }else if(!interrupted.has(team.provider))consecutiveFailures.set(team.provider,0);
   }
 }
 const fixtures=merge(prev.fixtures,result.fixtures);
 if(Array.isArray(fixtures.value))fixtures.value=restoreDetails(team,fixtures.value,prev.fixtures.value);
 snapshot.teams[i]={...prev,team,fixtures,table:merge(prev.table,result.table)};
 console.log(team.name,':',result.fixtures.value?.length??'error calendario',result.table.value?.length??'error clasificación');
 }};
 // Máximo dos equipos simultáneos para no saturar fuentes federativas.
 await Promise.all([worker(),worker()]);
 // La tabla recién consultada permite recuperar un marcador del último
 // calendario conservado, pero solo con el acta oficial y sus goles verificados.
 for(const x of snapshot.teams){
  if(x.team.provider!=='RFEF'||x.table.error||!Array.isArray(x.table.value)||!Array.isArray(x.fixtures.value))continue;
  try{
   const r=await adapters.reconcileRfefActas(x.team,x.fixtures.value,x.table.value,previousFixtures.get(x.team.id));
   if(!r)continue;
   x.fixtures.value=r.matches;
   if(x.fixtures.error)x.fixtures.error='Marcadores conciliados con actas y clasificación oficial. Se conservan los horarios del último calendario válido.';
   for(const c of r.changed)console.log('Acta RFEF '+x.team.name+' J'+c.round+': '+c.from+' → '+c.to+'; goleadores verificados.');
  }catch(e){console.warn('Contraste de actas '+x.team.name+': no completado; se conservan los datos previos.')}
 }
 // El enriquecimiento nunca condiciona la publicación de los resultados.
 try{snapshot.goleadores=await refreshDetails(snapshot.teams,adapters,{budgetMs:Math.min(120000,Math.max(0,22*60000-(Date.now()-refreshStarted)))})}catch(e){console.warn('Fichas pendientes:',e.message)}
  // La evolución histórica se completa progresivamente sin bloquear la publicación.
 try{snapshot.historico=await refreshHistory(snapshot.teams,adapters,{budgetMs:Math.min(85000,Math.max(0,24*60000-(Date.now()-refreshStarted)))})}catch(e){console.warn('Histórico pendiente:',e.message)}
 // Rankings calculados sin consultas externas; la publicación deportiva no depende de este bloque.
 snapshot.pdfLogo=PDF_LOGO;
 try{snapshot.rankings=seasonRankings(snapshot.teams)}catch(e){delete snapshot.rankings;console.warn('Rankings pendientes:',e.message)}
 }finally{snapshot.refreshing=false;await closeBrowser();await persist();run=null}
 return snapshot;})();return run}
function get(){return {...snapshot,teams:snapshot.teams.map(x=>({...x,fixtures:{...x.fixtures,stale:!!x.fixtures.error||!!x.fixtures.updatedAt&&Date.now()-Date.parse(x.fixtures.updatedAt)>2*3600000},table:{...x.table,stale:!!x.table.error||!!x.table.updatedAt&&Date.now()-Date.parse(x.table.updatedAt)>2*3600000}}))}}
module.exports={init,refresh,get,persist};
