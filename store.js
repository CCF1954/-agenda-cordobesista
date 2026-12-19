'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {teams,SEASON}=require('./providers');
const adapters=require('./adapters');
const {loadTeam,closeBrowser}=adapters;
const {restoreDetails,refreshDetails}=require('./goleadores');
const DATA=process.env.DATA_DIR||path.join(__dirname,'data'),FILE=path.join(DATA,'snapshot.json');
const empty=()=>({season:SEASON,teams:teams.map(team=>({team,fixtures:{value:null,updatedAt:null,error:null},table:{value:null,updatedAt:null,error:null}})),lastAttempt:null,refreshing:false});
let snapshot=empty(),run;
async function init(){try{const old=JSON.parse(await fs.readFile(FILE,'utf8'));if(old.season===SEASON)snapshot={...old,refreshing:false,teams:teams.map(t=>{const prev=old.teams.find(x=>x.team.id===t.id&&x.team.provider===t.provider&&x.team.competitionId===t.competitionId&&x.team.groupId===t.groupId);return prev?{...prev,team:t}:empty().teams.find(x=>x.team.id===t.id)})}}catch(e){if(e.code!=='ENOENT')console.warn('Caché no válida:',e.message)}}
async function persist(){await fs.mkdir(DATA,{recursive:true});const temp=FILE+'.tmp';await fs.writeFile(temp,JSON.stringify({...snapshot,refreshing:false},null,2));await fs.rename(temp,FILE)}
function merge(prev,next){return next&&Array.isArray(next.value)?{value:next.value,updatedAt:new Date().toISOString(),error:null}:{...prev,error:String(next?.error||'Sin respuesta').slice(0,350)}}
async function refresh(){if(run)return run;snapshot.refreshing=true;snapshot.lastAttempt=new Date().toISOString();run=(async()=>{
 try{const refreshStarted=Date.now();let nextIndex=0;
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
 snapshot.teams[i]={team,fixtures,table:merge(prev.table,result.table)};
 console.log(team.name,':',result.fixtures.value?.length??'error calendario',result.table.value?.length??'error clasificación');
 }};
 // Máximo dos equipos simultáneos para no saturar fuentes federativas.
 await Promise.all([worker(),worker()]);
 // El enriquecimiento nunca condiciona la publicación de los resultados.
 try{snapshot.goleadores=await refreshDetails(snapshot.teams,adapters,{budgetMs:Math.min(120000,Math.max(0,22*60000-(Date.now()-refreshStarted)))})}catch(e){console.warn('Fichas pendientes:',e.message)}
 }finally{snapshot.refreshing=false;await closeBrowser();await persist();run=null}
 return snapshot;})();return run}
function get(){return {...snapshot,teams:snapshot.teams.map(x=>({...x,fixtures:{...x.fixtures,stale:!!x.fixtures.error||!!x.fixtures.updatedAt&&Date.now()-Date.parse(x.fixtures.updatedAt)>2*3600000},table:{...x.table,stale:!!x.table.error||!!x.table.updatedAt&&Date.now()-Date.parse(x.table.updatedAt)>2*3600000}}))}}
module.exports={init,refresh,get,persist};
