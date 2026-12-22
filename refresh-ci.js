'use strict';
const fs=require('node:fs/promises');
const store=require('./store');
const {teams,SEASON}=require('./providers');
const stats=require('./estadisticas');
const pro=require('./contraste-rfef');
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
   fichasVerificadas:(c.value||[]).filter(m=>m.status==='Resultado publicado'&&m.goalDetails?.verifiedAt).length,
   minutosSolicitados:stats.wantsMinutes(x.team),
   alineacionesVerificadas:(c.value||[]).filter(m=>m.status==='Resultado publicado'&&stats.validStats(m.statsDetails,x.team,m)).length,
   tarjetasVerificadas:(c.value||[]).filter(m=>m.status==='Resultado publicado'&&stats.validStats(m.statsDetails,x.team,m)&&m.statsDetails.cards).length,
   participacionCompleta:(c.value||[]).filter(m=>m.status==='Resultado publicado'&&stats.validStats(m.statsDetails,x.team,m)&&m.statsDetails.participation).length,
   minutosVerificados:(c.value||[]).filter(m=>m.status==='Resultado publicado'&&stats.validStats(m.statsDetails,x.team,m)&&m.statsDetails.minutes).length };
 });
 const complete=rows.filter(x=>x.calendarioActualizado&&x.clasificacionActualizada).length;
 const known=rows.filter(x=>x.partidos!==null&&x.clasificacion!==null).length;
 const first=result.teams.find(x=>x.team.id==='cordoba-cf');
 const played=(first?.fixtures?.value||[]).filter(m=>m.status==='Resultado publicado'&&m.score);
 const coverage={partidos:played.length,goles:played.filter(pro.verifiedGoals).length,tarjetas:played.filter(m=>pro.verifiedCards(m,first.team)).length};
 const audit={rankings:result.rankings?.counts||null,historico:result.historico||null,contrasteOficial:coverage,temporada:SEASON,fecha:new Date().toISOString(),equiposActualizados:complete,equiposConAmbosDatos:known,total:teams.length,equipos:rows,goleadores:result.goleadores||null,estadisticas:result.goleadores?.estadisticas||null};
 await fs.writeFile(path.join(dataDir,'auditoria.json'),JSON.stringify(audit,null,2));
 const g=result.goleadores||{};
 const details=['Consultadas en esta ejecución: **'+(g.consultados||0)+'** · validadas: **'+(g.validados||0)+'** · pendientes tras consulta: **'+(g.pendientes||0)+'**.',...(g.fuentesAplazadas?.length?['Actas aplazadas por disponibilidad de fuente: '+g.fuentesAplazadas.join(', ')+'.']:[]),...(g.diagnostico||[]).map(d=>'- '+d.equipo+' · J'+d.jornada+': '+d.motivo)];
 const md=['## La Agenda Cordobesista','', 'Equipos actualizados en esta ejecución: **'+complete+'/'+teams.length+'**.',
  'Equipos con datos deportivos disponibles (incluidos datos anteriores): **'+known+'/'+teams.length+'**.','',
  'Fichas de goleadores validadas: **'+rows.reduce((n,r)=>n+r.fichasVerificadas,0)+'/'+rows.reduce((n,r)=>n+r.partidosFinalizados,0)+'**. (Las pendientes no impiden publicar resultados.)','',...details,'', '| Equipo | Fuente | Calendario | Clasificación | Fichas verificadas |','|---|---|---|---|---|',
  ...rows.map(x=>'| '+x.equipo+' | '+x.fuente+' | '+(x.calendarioActualizado?'OK · '+x.partidos:'Pendiente')+' | '+(x.clasificacionActualizada?'OK · '+x.clasificacion:'Pendiente')+' | '+x.fichasVerificadas+'/'+x.partidosFinalizados+' |'),
  '',complete===teams.length?'Las '+teams.length+' conexiones han respondido. Comparar los datos con sus fuentes oficiales antes de habilitar la publicación.':'No se han validado las '+teams.length+' conexiones en esta ejecución. Revisar auditoria.json; ninguna ausencia se sustituye por marcadores ficticios.',''];
 const est=g.estadisticas||{};
 if(rows.some(r=>r.alineacionesVerificadas)||est.consultados){
  md.push('','### Estadísticas individuales','',
   'Consultadas: **'+(est.consultados||0)+'** · alineaciones validadas: **'+(est.alineaciones||0)+'** · tarjetas validadas: **'+(est.tarjetas||0)+'** · minutos validados: **'+(est.minutos||0)+'**.',
   'Cobertura acumulada (los minutos solo se calculan para seis equipos):','',
   '| Equipo | Alineaciones | Tarjetas | Participación completa | Minutos |','|---|---:|---:|---:|---:|',
   ...rows.map(r=>'| '+r.equipo+' | '+r.alineacionesVerificadas+'/'+r.partidosFinalizados+' | '+r.tarjetasVerificadas+'/'+r.partidosFinalizados+' | '+r.participacionCompleta+'/'+r.partidosFinalizados+' | '+(r.minutosSolicitados?r.minutosVerificados+'/'+r.partidosFinalizados:'—')+' |'),
   '',...(est.diagnostico||[]).map(d=>'- '+d.equipo+' · J'+d.jornada+': '+d.motivo));
 }
 const cr=g.contrasteRFEF||{};
 md.push('','### Contraste oficial RFEF · Córdoba CF','',
  'Actas consultadas en esta ejecución: **'+(cr.consultadas||0)+'** · goles contrastados: **'+(cr.goles||0)+'** · tarjetas contrastadas: **'+(cr.tarjetas||0)+'** · pendientes tras consulta: **'+(cr.pendientes||0)+'**.',
  'Cobertura acumulada de las actas RFEF: goles **'+coverage.goles+'/'+coverage.partidos+'** · tarjetas **'+coverage.tarjetas+'/'+coverage.partidos+'**.',
  'El contraste pendiente conserva los datos previos disponibles de LALIGA. Las tarjetas y los goles ya contrastados no se sustituyen por una lectura LALIGA posterior.',
  '',...(cr.diagnostico||[]).map(d=>'- '+(d.jornada?'J'+d.jornada+': ':'')+d.motivo));
 const hist=result.historico||{},hc=hist.equipos||[];
 md.push('','### Evolución de clasificación','',
  'Jornadas consultadas: **'+(hist.consultadas||0)+'** · verificadas: **'+(hist.verificadas||0)+'** · pendientes tras consulta: **'+(hist.pendientes||0)+'**.',
  'Cobertura acumulada: **'+hc.reduce((n,r)=>n+r.verificadas,0)+'/'+hc.reduce((n,r)=>n+r.jornadas,0)+'** jornadas oficiales. La consulta progresiva no bloquea la publicación.',
  '', '| Equipo | Jornadas verificadas |','|---|---:|',...hc.map(r=>'| '+r.equipo+' | '+r.verificadas+'/'+r.jornadas+' |'),
  '',...(hist.diagnostico||[]).map(d=>'- '+d.equipo+' · J'+d.jornada+': '+d.motivo));
 const ranks=result.rankings;
 if(ranks)md.push('','### Rankings de la temporada','',
  'Equipos con clasificación: **'+ranks.counts.table+'/'+teams.length+'** · partidos publicados: **'+ranks.counts.matches+'/'+ranks.counts.expected+'** · fichas de gol: **'+ranks.counts.goals+'** · fichas con tarjetas: **'+ranks.counts.cards+'**.',
  'Rankings calculados: **'+ranks.groups.reduce((n,g)=>n+g.metrics.length,0)+'**. Los rankings individuales se limitan a datos verificados.');
 if(process.env.GITHUB_STEP_SUMMARY)await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,md.join('\n')+'\n');
 console.log('Cobertura actualizada:',complete+'/'+teams.length,'| Cobertura disponible:',known+'/'+teams.length);
}
main().catch(e=>{console.error(e.message);process.exitCode=2});
