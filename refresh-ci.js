'use strict';
const fs=require('node:fs/promises');
const store=require('./store');
const {teams,SEASON}=require('./providers');
const path=require('node:path');
const dataDir=process.env.DATA_DIR||path.join(__dirname,'data');
async function main(){
 await store.init();
 const result=await store.refresh();
 if(result.season!==SEASON||result.teams.length!==teams.length)throw Error('Directorio incorrecto');
 const rows=result.teams.map(x=>{
  const c=x.fixtures, t=x.table;
  return {equipo:x.team.name,fuente:x.team.provider,partidos:Array.isArray(c.value)?c.value.length:null,clasificacion:Array.isArray(t.value)?t.value.length:null,
   calendarioActualizado:!c.error&&!!c.updatedAt,clasificacionActualizada:!t.error&&!!t.updatedAt,
   calendarioError:c.error||null,clasificacionError:t.error||null,
   partidosFinalizados:(c.value||[]).filter(m=>m.status==='Resultado publicado'&&m.score).length,
   fichasVerificadas:(c.value||[]).filter(m=>m.status==='Resultado publicado'&&m.goalDetails?.verifiedAt).length };
 });
 const complete=rows.filter(x=>x.calendarioActualizado&&x.clasificacionActualizada).length;
 const known=rows.filter(x=>x.partidos!==null&&x.clasificacion!==null).length;
 const audit={temporada:SEASON,fecha:new Date().toISOString(),equiposActualizados:complete,equiposConAmbosDatos:known,total:teams.length,equipos:rows,goleadores:result.goleadores||null};
 await fs.writeFile(path.join(dataDir,'auditoria.json'),JSON.stringify(audit,null,2));
 const g=result.goleadores||{};
 const details=['Consultadas en esta ejecución: **'+(g.consultados||0)+'** · validadas: **'+(g.validados||0)+'** · pendientes tras consulta: **'+(g.pendientes||0)+'**.',...(g.fuentesAplazadas?.length?['Actas aplazadas por disponibilidad de fuente: '+g.fuentesAplazadas.join(', ')+'.']:[]),...(g.diagnostico||[]).map(d=>'- '+d.equipo+' · J'+d.jornada+': '+d.motivo)];
 const md=['## La Agenda Cordobesista','', 'Equipos actualizados en esta ejecución: **'+complete+'/'+teams.length+'**.',
  'Equipos con datos deportivos disponibles (incluidos datos anteriores): **'+known+'/'+teams.length+'**.','',
  'Fichas de goleadores validadas: **'+rows.reduce((n,r)=>n+r.fichasVerificadas,0)+'/'+rows.reduce((n,r)=>n+r.partidosFinalizados,0)+'**. (Las pendientes no impiden publicar resultados.)','',...details,'', '| Equipo | Fuente | Calendario | Clasificación | Fichas verificadas |','|---|---|---|---|---|',
  ...rows.map(x=>'| '+x.equipo+' | '+x.fuente+' | '+(x.calendarioActualizado?'OK · '+x.partidos:'Pendiente')+' | '+(x.clasificacionActualizada?'OK · '+x.clasificacion:'Pendiente')+' | '+x.fichasVerificadas+'/'+x.partidosFinalizados+' |'),
  '',complete===teams.length?'Las '+teams.length+' conexiones han respondido. Comparar los datos con sus fuentes oficiales antes de habilitar la publicación.':'No se han validado las '+teams.length+' conexiones en esta ejecución. Revisar auditoria.json; ninguna ausencia se sustituye por marcadores ficticios.',''];
 if(process.env.GITHUB_STEP_SUMMARY)await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,md.join('\n')+'\n');
 console.log('Cobertura actualizada:',complete+'/'+teams.length,'| Cobertura disponible:',known+'/'+teams.length);
}
main().catch(e=>{console.error(e.message);process.exitCode=2});
