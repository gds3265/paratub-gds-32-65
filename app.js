/* Paratuberculose GDS 32-65 v1.2.118 — PWA multi-support */
const APP_VERSION='1.2.118';
const DB_NAME='ptb_gds_32_65';
const DB_VERSION=1;
const STORES=['herds','campaigns','nonnegatives','descendants','introductions','animals','analysisLots','analysisTreatments','meta'];
const $=(s,r=document)=>r.querySelector(s); const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const digits=s=>String(s??'').replace(/\D/g,'');
const today=()=>new Date().toISOString().slice(0,10);
function dateISO(v){
  if(!v)return'';
  if(v instanceof Date){if(isNaN(v))return'';return v.toISOString().slice(0,10)}
  const s=String(v).trim();
  let y,m,d,mt;
  if((mt=s.match(/^(\d{4})-(\d{2})-(\d{2})/))){y=+mt[1];m=+mt[2];d=+mt[3]}
  else if((mt=s.match(/^(\d{2})(\d{2})(\d{2})$/))){d=+mt[1];m=+mt[2];const yy=+mt[3];y=yy<=69?2000+yy:1900+yy}
  else if((mt=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2}|\d{4})$/))){d=+mt[1];m=+mt[2];y=+mt[3];if(y<100)y=y<=69?2000+y:1900+y}
  else return'';
  const dt=new Date(y,m-1,d);if(dt.getFullYear()!==y||dt.getMonth()!==m-1||dt.getDate()!==d)return'';
  return `${String(y).padStart(4,'0')}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
}
const fmtDate=v=>{const iso=dateISO(v);if(!iso)return v?String(v):'';const [y,m,d]=iso.split('-');return `${d}/${m}/${y.slice(-2)}`};
const shortDateValue=v=>fmtDate(v);
function bindShortDateInputs(root=document){$$('.short-date',root).forEach(el=>{el.setAttribute('inputmode','numeric');el.setAttribute('placeholder','JJMMAA');const clean=()=>{if(!el.value.trim())return;const iso=dateISO(el.value);if(iso)el.value=fmtDate(iso)};el.addEventListener('blur',clean);el.addEventListener('change',clean)})}
function readShortDate(sel,{required=false,label='Date'}={}){const el=typeof sel==='string'?$(sel):sel;if(!el)return'';const raw=el.value.trim();if(!raw){if(required)toast(`${label} obligatoire`);return''}const iso=dateISO(raw);if(!iso){toast(`${label} invalide : saisir JJMMAA (ex. 220526)`);return null}el.value=fmtDate(iso);return iso}
const num=v=>Number(String(v??'').replace(',','.'))||0;
const key=(...p)=>p.map(x=>String(x??'')).join('|');
function campaignFromDate(v){const d=v instanceof Date?v:new Date(v); if(isNaN(d))return''; const y=d.getFullYear(); return d.getMonth()>=6?`${y}/${y+1}`:`${y-1}/${y}`}
function addMonths(v,months){if(!v)return'';const iso=dateISO(v);const d=v instanceof Date?new Date(v):new Date(iso||v);if(isNaN(d))return'';const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+months);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return d.toISOString().slice(0,10)}
function effectiveAnimalData(rec){const a=animalIndex().get(String(rec?.animalId||''))||{},isIntro=!!(rec?.entryDate||rec?.introductionDate);const exitDate=isIntro?(rec?.episodeExitDate||rec?.exitDate||''):(rec?.exitDate||a.exitDate||'');return{animal:a,exitDate,presence:exitDate?'Sorti':'Présent',birthDate:rec?.birthDate||a.birthDate||'',motherId:rec?.motherId||a.motherId||''}}
function resultLooksFavorable(rec){const t=norm([rec?.result,rec?.control,rec?.serology,rec?.serologyResult,rec?.repeatSerology,rec?.conclusion].join(' '));return t.includes('negatif')||t.includes('negative')||t.includes('favorable')||t.includes('presume non infecte')||t==='ok'}
function closureCandidate(rec){return !!effectiveAnimalData(rec).exitDate||resultLooksFavorable(rec)}
function nonNegativeOpen(rec){return effectiveAnimalData(rec).presence==='Présent'&&!rec?.conclusion&&!norm(rec?.followupStatus).includes('conclusion')}
function trackingOpen(rec){return !rec?.excinClosed}
function closureCandidateSignature(rec){
  const e=effectiveAnimalData(rec);
  const fav=resultLooksFavorable(rec)?norm([rec?.result,rec?.control,rec?.serology,rec?.serologyResult,rec?.repeatSerology,rec?.conclusion].join(' ')):'';
  return `${String(e.exitDate||'').slice(0,10)}|${fav}`;
}
function closureBaselineMatches(rec){const sig=String(rec?.agdsClosureBaselineSig||'');return !!sig&&sig===closureCandidateSignature(rec)}
function trackingToClose(rec){return !rec?.excinClosed&&closureCandidate(rec)&&!closureBaselineMatches(rec)}
function trackingClosureEvidence(rec){const e=effectiveAnimalData(rec),parts=[];if(e.exitDate)parts.push(`Sortie ${fmtDate(e.exitDate)}`);const r=String(rec?.result||rec?.control||rec?.serology||rec?.serologyResult||rec?.repeatSerology||rec?.pcr||rec?.pcrResult||'').trim();if(r&&resultLooksFavorable(rec))parts.push(`Contrôle favorable : ${r}`);return parts.join(' · ')}
function monthsAgoDate(months){const d=new Date();const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()-months);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return d}
function motherDescendanceAlertKey(ede,motherId){return `${String(ede||'')}|${String(motherId||'')}`}
function motherDescendanceManualClosures(){const x=state.meta.motherDescendanceManualClosuresV1100;return x&&typeof x==='object'?x:{}}
function motherDescendanceVerifiedKeys(){return new Set([...(state.meta.motherDescendanceBaselineVerifiedV145?.keys||[]),...Object.keys(motherDescendanceManualClosures())])}
async function closeMotherDescendanceAlert(ede,motherId){
  if(!ensureWrite())return;
  const key=motherDescendanceAlertKey(ede,motherId);
  if(!confirm(`Confirmer que la descendance de la mère ${motherId} a bien été vérifiée ?\n\nCette alerte sera clôturée et ne réapparaîtra pas lors des prochains imports.`))return;
  const all={...motherDescendanceManualClosures(),[key]:{ede:String(ede||''),motherId:String(motherId||''),closedAt:new Date().toISOString()}};
  await setMeta('motherDescendanceManualClosuresV1100',all);
  await touchHerd(ede,'Descendance mère sortie vérifiée et alerte clôturée');
  render();toast('Vérification de descendance clôturée');
}
function motherDescendanceAlerts(){
  const ai=animalIndex(),seen=new Set(),out=[],recentCutoff=monthsAgoDate(18),youngCutoff=monthsAgoDate(9),baseline=motherDescendanceVerifiedKeys();
  for(const n of state.nonnegatives){
    const m=ai.get(String(n.animalId))||{},e=effectiveAnimalData(n),exitDate=e.exitDate;
    if(!exitDate)continue;
    const exit=new Date(exitDate);if(isNaN(exit)||exit<recentCutoff)continue;
    if(m.sex&&String(m.sex).toUpperCase()!=='F')continue;
    const uniq=motherDescendanceAlertKey(n.ede,n.animalId);if(seen.has(uniq))continue;seen.add(uniq);if(baseline.has(uniq))continue;
    const desc=state.descendants.filter(d=>String(d.ede)===String(n.ede)&&String(effectiveAnimalData(d).motherId||d.motherId||'')===String(n.animalId||''));
    const recentCalf=desc.find(d=>{const bd=effectiveAnimalData(d).birthDate;if(!bd)return false;const b=new Date(bd);if(isNaN(b))return false;const nineBeforeExit=new Date(exit);nineBeforeExit.setMonth(nineBeforeExit.getMonth()-9);return (b>=nineBeforeExit&&b<=exit)||b>=youngCutoff;});
    if(recentCalf)continue;
    const h=herdByEde(n.ede)||{};
    out.push({ede:n.ede,herdName:h.name||'',motherId:n.animalId,motherName:m.name||n.name||'',exitDate,knownDescendants:desc.length,lastDescendant:desc.map(d=>effectiveAnimalData(d).birthDate).filter(Boolean).sort().at(-1)||'',reason:'Mère non négative sortie récemment sans descendant de moins de 9 mois déjà renseigné'});
  }
  return out.sort((a,b)=>String(b.exitDate).localeCompare(String(a.exitDate))||String(a.ede).localeCompare(String(b.ede)));
}
function motherDescendanceAlertsHTML(){const rows=motherDescendanceAlerts();if(!rows.length)return`<div class="card ok"><b>Descendance des mères sorties :</b> aucune vérification supplémentaire détectée.</div>`;return`<div class="card mother-desc-alert"><div class="page-head"><div><h2>⚠ Mères sorties — descendance à vérifier</h2><p>${rows.length} mère(s) sortie(s) au cours des 18 derniers mois sans veau de moins de 9 mois déjà renseigné. Si un veau &lt; 9 mois est déjà enregistré, l’alerte n’est pas déclenchée.</p></div></div><div class="table-wrap"><table><thead><tr><th>EDE</th><th>Éleveur</th><th>Mère</th><th>Date sortie</th><th>Descendants déjà connus</th><th>Dernier descendant connu</th><th>Action</th></tr></thead><tbody>${rows.slice(0,250).map(r=>`<tr class="click-row" data-herd="${esc(r.ede)}"><td><strong>${esc(r.ede)}</strong></td><td>${esc(r.herdName)}</td><td><strong>${esc(r.motherId)}</strong>${r.motherName?`<br><small>${esc(r.motherName)}</small>`:''}</td><td>${fmtDate(r.exitDate)}</td><td>${r.knownDescendants}</td><td>${fmtDate(r.lastDescendant)}</td><td><span class="campaign-action action-warn">Vérifier la descendance / EXCME</span><br><button type="button" class="mini-btn mother-desc-close" data-mother-ede="${esc(r.ede)}" data-mother-id="${esc(r.motherId)}" style="margin-top:6px">✓ Descendance vérifiée — clôturer</button></td></tr>`).join('')}</tbody></table></div>${rows.length>250?`<p class="help">${rows.length-250} autre(s) alerte(s) non affichée(s) ici.</p>`:''}</div>`}
function agdsControlRows(){
  const rows=[];
  for(const d of state.descendants.filter(trackingOpen)){
    if(d.agdsReviewBaselineV157&&!closureCandidate(d))continue;
    if(closureCandidate(d)&&closureBaselineMatches(d))continue;
    const e=effectiveAnimalData(d),known=!!d.excinAgds,canClose=trackingToClose(d),evidence=trackingClosureEvidence(d),h=herdByEde(d.ede)||{};
    const category=canClose?(known?'À clôturer AGDS':'Créer + clôturer AGDS'):(known?'À vérifier AGDS – suivi ouvert':'À vérifier / créer AGDS');
    rows.push({kind:'Descendant',code:'EXCME',id:d.id,ede:d.ede,herdName:h.name||'',animalId:d.animalId,motherId:e.motherId||d.motherId||'',entryDate:'',birthDate:e.birthDate||'',exitDate:e.exitDate||'',result:d.result||d.control||'',agdsKnown:known,category,evidence,paratuAfter:'Si le retour AGDS confirme une date de fin EXCME, Paratu marquera le suivi clôturé. Sinon le suivi restera ouvert.'});
  }
  for(const i of state.introductions.filter(trackingOpen)){
    const h=herdByEde(i.ede)||{};if(!norm(h.mode).includes('garantie'))continue;
    if(i.agdsReviewBaselineV157&&!closureCandidate(i))continue;
    if(closureCandidate(i)&&closureBaselineMatches(i))continue;
    const e=effectiveAnimalData(i),known=!!i.excinAgds,canClose=trackingToClose(i),evidence=trackingClosureEvidence(i);
    const category=canClose?(known?'À clôturer AGDS':'Créer + clôturer AGDS'):(known?'À vérifier AGDS – suivi ouvert':'À vérifier / créer AGDS');
    rows.push({kind:'Introduction',code:'EXCIN',id:i.id,ede:i.ede,herdName:h.name||'',animalId:i.animalId,motherId:'',entryDate:i.entryDate||i.introductionDate||'',birthDate:e.birthDate||'',exitDate:e.exitDate||'',result:i.result||i.control||i.serology||i.pcr||'',agdsKnown:known,category,evidence,paratuAfter:'Si le retour AGDS confirme une date de fin EXCIN, Paratu marquera le suivi clôturé. Sinon le suivi restera ouvert.'});
  }
  return rows.sort((a,b)=>{const rank=x=>x.category.startsWith('À clôturer')?0:x.category.startsWith('Créer + clôturer')?1:x.category.startsWith('À vérifier / créer')?2:3;return rank(a)-rank(b)||String(a.ede).localeCompare(String(b.ede))||String(a.animalId).localeCompare(String(b.animalId))});
}
function exportAgdsControlExcel(){
  const rows=agdsControlRows(),close=rows.filter(r=>r.category.includes('clôturer')),verify=rows.filter(r=>!r.category.includes('clôturer'));
  const out=src=>src.map(r=>({'Type suivi':r.kind,'Événement AGDS':r.code,'EDE':r.ede,'Éleveur':r.herdName,'N° bovin':r.animalId,'N° mère':r.motherId||'','Date introduction':fmtDate(r.entryDate),'Date naissance':fmtDate(r.birthDate),'Date sortie connue Paratu':fmtDate(r.exitDate),'Résultat / contrôle connu':r.result||'', 'Événement déjà connu dans Paratu':r.agdsKnown?'Oui':'Non','État / action AGDS':r.category,'Pourquoi clôturable':r.evidence||'','Traitement prévu dans Paratu après retour AGDS':r.paratuAfter}));
  const summary=[{Indicateur:'Suivis ouverts dans Paratu',Nombre:rows.length},{Indicateur:'À clôturer / créer + clôturer dans AGDS',Nombre:close.length},{Indicateur:'À vérifier dans AGDS',Nombre:verify.length},{Indicateur:'EXCME ouverts',Nombre:rows.filter(r=>r.code==='EXCME').length},{Indicateur:'EXCIN ouverts (Garantie uniquement)',Nombre:rows.filter(r=>r.code==='EXCIN').length}];
  const base=`Controle_AGDS_suivis_ouverts_${today()}`;
  if(window.XLSX){const wb=XLSX.utils.book_new(),mk=x=>x.length?x:[{Info:'Aucune ligne'}];XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(summary),'SYNTHESE');XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(mk(out(close))),'A_CLOTURER_AGDS');XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(mk(out(verify))),'A_VERIFIER_AGDS');XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(mk(out(rows))),'TOUS_OUVERTS');XLSX.writeFile(wb,base+'.xlsx');toast('Liste de contrôle AGDS exportée')}else{const rr=out(rows),headers=Object.keys(rr[0]||{Info:''});download(base+'.csv',toCSV(rr,headers),'text/csv;charset=utf-8');toast('Liste de contrôle AGDS exportée en CSV')}
}
function currentCampaignDefault(){return '2025/2026'}
function isLegacyHistoryCountSwap(c){
  const tested=num(c?.tested),negative=num(c?.negative),doubtful=num(c?.doubtful),positive=num(c?.positive);
  const source=String(c?.comment||c?.raw?.['Commentaires / source']||'');
  return tested>0&&negative===0&&positive>0&&(positive+doubtful===tested)&&(/\.xlsx\b/i.test(source)||num(c?.sourceRows)>0);
}
function repairLegacyHistoryRecord(c){
  if(!isLegacyHistoryCountSwap(c))return c;
  const oldNegativeColumn=num(c.positive),oldNonNegative=num(c.doubtful);
  const fixed={...c,negative:oldNegativeColumn,positive:oldNonNegative,doubtful:0,legacyAnalysisCountRepair:'1.2.25'};
  if(Array.isArray(c.sampleDetails)) fixed.sampleDetails=c.sampleDetails.map(x=>{
    const t=num(x?.tested),p=num(x?.positive),d=num(x?.doubtful),n=num(x?.negative);
    return t>0&&n===0&&p>0&&p+d===t?{...x,negative:p,positive:d,doubtful:0}:x;
  });
  return fixed;
}
async function repairLegacyHistoryCounts(){
  if(state.meta.historyAnalysisCountRepair==='1.2.25')return 0;
  let changed=0;
  const corrected=state.campaigns.map(c=>{const f=repairLegacyHistoryRecord(c);if(f!==c)changed++;return f});
  if(changed){await db.bulkPut('campaigns',corrected.filter(c=>c.legacyAnalysisCountRepair==='1.2.25'));state.campaigns=corrected;}
  await setMeta('historyAnalysisCountRepair','1.2.25');
  return changed;
}
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>t.hidden=true,3200)}
function download(name,content,type='text/plain;charset=utf-8'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function csvEscape(v){const s=String(v??''); return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
function toCSV(rows,headers){return [headers.join(';'),...rows.map(r=>headers.map(h=>csvEscape(r[h])).join(';'))].join('\n')}

class IDBStore{
  constructor(){this.db=null}
  open(){return new Promise((res,rej)=>{const rq=indexedDB.open(DB_NAME,DB_VERSION);rq.onupgradeneeded=()=>{const db=rq.result;for(const s of STORES)if(!db.objectStoreNames.contains(s))db.createObjectStore(s,{keyPath:'id'})};rq.onsuccess=()=>{this.db=rq.result;res(this)};rq.onerror=()=>rej(rq.error)})}
  tx(store,mode='readonly'){return this.db.transaction(store,mode).objectStore(store)}
  all(store){return new Promise((res,rej)=>{const rq=this.tx(store).getAll();rq.onsuccess=()=>res(rq.result);rq.onerror=()=>rej(rq.error)})}
  get(store,id){return new Promise((res,rej)=>{const rq=this.tx(store).get(id);rq.onsuccess=()=>res(rq.result);rq.onerror=()=>rej(rq.error)})}
  put(store,obj){return new Promise((res,rej)=>{const rq=this.tx(store,'readwrite').put(obj);rq.onsuccess=()=>res(obj);rq.onerror=()=>rej(rq.error)})}
  bulkPut(store,arr){return new Promise((res,rej)=>{const tx=this.db.transaction(store,'readwrite'),os=tx.objectStore(store);arr.forEach(o=>os.put(o));tx.oncomplete=()=>res(arr.length);tx.onerror=()=>rej(tx.error)})}
  clear(store){return new Promise((res,rej)=>{const rq=this.tx(store,'readwrite').clear();rq.onsuccess=()=>res();rq.onerror=()=>rej(rq.error)})}
  delete(store,id){return new Promise((res,rej)=>{const rq=this.tx(store,'readwrite').delete(id);rq.onsuccess=()=>res();rq.onerror=()=>rej(rq.error)})}
}
const db=new IDBStore();
const state={view:'todo',campaign:'',herds:[],campaigns:[],nonnegatives:[],descendants:[],introductions:[],animals:[],analysisLots:[],analysisTreatments:[],meta:{},herdFilters:{q:'',dept:'',mode:''},auth:{accessToken:'',refreshToken:'',user:null,profile:null}};
function cloudConfigured(){return !!(state.meta.supabaseUrl&&state.meta.supabaseKey)}
function cloudLoggedIn(){return !!state.auth.accessToken}
function currentRole(){return state.auth.profile?.role||''}
function canWrite(){return !cloudLoggedIn()||['write','admin'].includes(currentRole())}
function isAdmin(){return cloudLoggedIn()&&currentRole()==='admin'}
function ensureWrite(){if(canWrite())return true;toast('Compte en lecture seule : modification interdite');return false}

async function loadState(){
  for(const s of ['herds','campaigns','nonnegatives','descendants','introductions','animals','analysisLots','analysisTreatments']) state[s]=await db.all(s);
  const meta=await db.all('meta'); state.meta=Object.fromEntries(meta.map(x=>[x.id,x.value]));
  state.campaign=state.meta.currentCampaign||currentCampaignDefault();
  if(!state.meta.currentCampaign)await setMeta('currentCampaign',state.campaign);
}
async function setMeta(id,value){state.meta[id]=value;await db.put('meta',{id,value})}
async function getMeta(id){
  if(Object.prototype.hasOwnProperty.call(state.meta,id))return state.meta[id];
  const row=await db.get('meta',id);
  return row?.value;
}

async function markExistingTrackingHandledByDefault(){
  // Migration unique v1.2.43 : l'utilisateur indique que ses anciennes fiches éleveur
  // étaient à jour dans AGDS. Tous les suivis déjà présents au moment de la mise à jour
  // sont donc considérés comme vus/saisis dans AGDS, sans présumer de leur clôture.
  if(state.meta.trackingBaselineHandledV142)return;
  let descendants=0,introductions=0;
  for(let i=0;i<state.descendants.length;i++){
    const d=state.descendants[i];
    if(!d.excinAgds){
      const obj={...d,excinAgds:true,agdsEventCode:d.agdsEventCode||'EXCME',agdsSeenSource:d.agdsSeenSource||'Initialisation v1.2.43 — déjà traité selon fiches éleveur',agdsBaselineHandled:true};
      await db.put('descendants',obj); state.descendants[i]=obj; descendants++;
    }
  }
  for(let i=0;i<state.introductions.length;i++){
    const it=state.introductions[i];
    if(!it.excinAgds){
      const obj={...it,excinAgds:true,agdsEventCode:it.agdsEventCode||'EXCIN',agdsSeenSource:it.agdsSeenSource||'Initialisation v1.2.43 — déjà traité selon fiches éleveur',agdsBaselineHandled:true};
      await db.put('introductions',obj); state.introductions[i]=obj; introductions++;
    }
  }
  await setMeta('trackingBaselineHandledV142',{doneAt:new Date().toISOString(),descendants,introductions,note:'Tous les suivis existants considérés déjà traités dans AGDS ; clôtures conservées telles quelles.'});
}

async function baselineExistingMotherDescendanceAlerts(){
  // Migration unique v1.2.45 : l'utilisateur indique que la vérification des descendances
  // issue de ses anciennes fiches était à jour. Les alertes présentes au moment de la mise
  // à jour sont donc acquittées une fois, sans empêcher les nouvelles alertes futures.
  if(state.meta.motherDescendanceBaselineVerifiedV145)return;
  const keys=motherDescendanceAlerts().map(r=>motherDescendanceAlertKey(r.ede,r.motherId));
  await setMeta('motherDescendanceBaselineVerifiedV145',{doneAt:new Date().toISOString(),keys,note:'Alertes historiques de descendance des mères sorties considérées déjà vérifiées ; seules les nouvelles situations ressortiront ensuite.'});
}

async function baselineExistingAgdsClosureAlerts(){
  // T0 v1.2.46 : toutes les alertes "À clôturer AGDS" présentes au moment de la mise à jour
  // sont acquittées sans marquer artificiellement les événements comme clôturés.
  // Une nouvelle sortie / un nouveau contrôle favorable modifiera la signature et pourra
  // donc faire réapparaître une alerte après le T0.
  if(state.meta.agdsClosureBaselineV146)return;
  let descendants=0,introductions=0;
  const doneAt=new Date().toISOString();
  for(let i=0;i<state.descendants.length;i++){
    const d=state.descendants[i];
    if(trackingOpen(d)&&closureCandidate(d)){
      const sig=closureCandidateSignature(d);
      const obj={...d,agdsClosureBaselineSig:sig,agdsClosureBaselineAt:doneAt,agdsClosureBaseline:true};
      await db.put('descendants',obj);state.descendants[i]=obj;descendants++;
    }
  }
  for(let i=0;i<state.introductions.length;i++){
    const it=state.introductions[i];
    if(trackingOpen(it)&&closureCandidate(it)){
      const sig=closureCandidateSignature(it);
      const obj={...it,agdsClosureBaselineSig:sig,agdsClosureBaselineAt:doneAt,agdsClosureBaseline:true};
      await db.put('introductions',obj);state.introductions[i]=obj;introductions++;
    }
  }
  await setMeta('agdsClosureBaselineV146',{doneAt,descendants,introductions,note:'T0 : alertes À clôturer AGDS historiques acquittées sans modifier la clôture métier. Seules les nouvelles évolutions ressortiront.'});
}

function getCampaignsList(){const set=new Set(state.campaigns.map(x=>x.campaign).filter(Boolean));set.add(state.campaign); return [...set].sort((a,b)=>b.localeCompare(a))}
function populateCampaignSelector(){const s=$('#globalCampaign');if(!s)return;s.innerHTML=getCampaignsList().map(c=>`<option ${c===state.campaign?'selected':''}>${esc(c)}</option>`).join('');}
function analysisAggregate(campaign=state.campaign){
  const map=new Map();
  for(const lot of state.analysisLots.filter(x=>x.campaign===campaign)){
    const k=String(lot.ede); if(!map.has(k))map.set(k,{ede:k,dept:lot.dept,campaign,lots:0,first:null,last:null,tested:0,positive:0,doubtful:0,hemolyzed:0,uninterpretable:0,negative:0,explicitNegative:false,plannedCount:0,plannedPopulation:'',lastUpdate:null,dossiers:[],manualIds:[],nonManualLots:0});
    const a=map.get(k);a.lots++; if(lot.manual)a.manualIds.push(lot.id);else a.nonManualLots++; const d=lot.sampleDate?new Date(lot.sampleDate):null;if(d&&!isNaN(d)){if(!a.first||d<a.first)a.first=d;if(!a.last||d>a.last)a.last=d}
    a.tested+=num(lot.tested);a.positive+=num(lot.positive);a.doubtful+=num(lot.doubtful);a.hemolyzed+=num(lot.hemolyzed);a.uninterpretable+=num(lot.uninterpretable);
    if(lot.negative!==undefined&&lot.negative!==null&&lot.negative!==''){a.negative+=num(lot.negative);a.explicitNegative=true}
    a.plannedCount=Math.max(a.plannedCount,num(lot.plannedCount));if(!a.plannedPopulation&&lot.plannedPopulation)a.plannedPopulation=lot.plannedPopulation;
    const u=lot.lastUpdate?new Date(lot.lastUpdate):null;if(u&&!isNaN(u)&&(!a.lastUpdate||u>a.lastUpdate))a.lastUpdate=u;if(lot.labFile)a.dossiers.push(lot.labFile);
  }
  for(const a of map.values()){
    if(!a.explicitNegative)a.negative=Math.max(0,a.tested-a.positive-a.doubtful-a.hemolyzed-a.uninterpretable);
    a.completionRate=a.plannedCount>0?(a.tested/a.plannedCount*100):null;
    const t=state.analysisTreatments.find(x=>x.id===key(a.ede,campaign));
    // Une validation doit rester acquise tant qu'aucun résultat n'a été modifié/importé après elle.
    // On compare donc l'horodatage réel d'enregistrement de la validation (updatedAt), et non la date métier choisie par l'utilisateur.
    const validatedAt=t?.updatedAt?new Date(t.updatedAt):(t?.treatmentDate?new Date(t.treatmentDate):null);
    const current=validatedAt&&!isNaN(validatedAt)&&(!a.lastUpdate||validatedAt>=a.lastUpdate)&&t.qualificationUpdated&&(a.positive===0||t.positivesManaged);
    a.status=current?'TRAITÉ':a.positive>0?'POSITIF À TRAITER':'À TRAITER';a.treatment=t||null
  }
  return map;
}
function animalIndex(){const m=new Map();for(const a of state.animals)m.set(String(a.animalId),a);return m}
function herdByEde(ede){return state.herds.find(h=>String(h.ede)===String(ede))}
function herdLastUpdateLabel(h){if(!h?.lastUpdatedAt)return 'Non renseignée';const d=new Date(h.lastUpdatedAt);if(isNaN(d))return fmtDate(h.lastUpdatedAt)||String(h.lastUpdatedAt);return d.toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})}
async function touchHerd(ede,reason='Mise à jour'){const h=herdByEde(ede);if(!h)return;const obj={...h,lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:reason};await db.put('herds',obj);const i=state.herds.findIndex(x=>String(x.ede)===String(ede));if(i>=0)state.herds[i]=obj}
function historyFor(ede){return state.campaigns.filter(c=>String(c.ede)===String(ede)).sort((a,b)=>String(b.campaign).localeCompare(String(a.campaign)))}
function currentCampaignRecord(ede,campaign=state.campaign){return state.campaigns.find(c=>String(c.ede)===String(ede)&&String(c.campaign)===String(campaign))||null}
function campaignIsFinalFavorable(c){
  const q=norm([c?.status,c?.situation].join(' '));
  return q.includes('favorable a')||q==='favorable'||q.includes('maintien favorable');
}
function historicalAnalysisForHerd(ede,campaign=state.campaign){
  const c=currentCampaignRecord(ede,campaign); if(!c)return null;
  const tested=num(c.tested),doubtful=campaignIsFinalFavorable(c)?0:num(c.doubtful);
  // Une campagne clôturée avec statut final Favorable A ne doit pas être réinterprétée
  // comme un foyer actif à partir d'anciens compteurs bruts/importés.
  const positive=campaignIsFinalFavorable(c)?0:num(c.positive);
  const negative=campaignIsFinalFavorable(c)?tested:(num(c.negative)||(Math.max(0,tested-positive-doubtful)));
  if(!(tested>0||positive>0||doubtful>0))return null;
  const details=Array.isArray(c.sampleDetails)?c.sampleDetails:[];
  const treatment=state.analysisTreatments.find(x=>x.id===key(String(ede),campaign))||null;
  return{ede:String(ede),dept:c.dept,campaign,lots:details.length||c.sourceRows||1,first:c.campaignDate?new Date(c.campaignDate):null,last:c.campaignDate?new Date(c.campaignDate):null,tested,positive,negative,doubtful,hemolyzed:0,uninterpretable:0,plannedCount:num(c.plannedCount),plannedPopulation:c.plannedPopulation||'',completionRate:num(c.plannedCount)>0?(tested/num(c.plannedCount)*100):null,lastUpdate:null,dossiers:[],status:'TRAITÉ',isHistorical:true,isClosedHistory:true,treatment,finalCampaignStatus:c.status||c.situation||''};
}
function effectiveAnalysisForHerd(ede,campaign=state.campaign){return analysisAggregate(campaign).get(String(ede))||historicalAnalysisForHerd(ede,campaign)}
function qualificationDisplay(h,c,field){
  const raw=h?.[field]??h?.currentQualification??'';
  const campaignStatus=String(c?.status||'').trim();
  const r=norm(raw);
  if(campaignStatus&&(num(c?.tested)>0||c?.intermediateYear)&&(!raw||/^\d+$/.test(String(raw).trim())||/^annee\s*\d+$/.test(r)||r==='inter'||r==='annee >1'))return campaignStatus;
  return raw||campaignStatus||'';
}
function hasClosedCampaignStatus(c){
  return !!String(c?.status||c?.situation||'').trim() && (num(c?.tested)>0 || !!c?.intermediateYear || !!c?.campaignDate);
}

const DEFAULT_QUALIFICATION_CATALOG=[
  // Référentiel AGDS : libellés métier complets. Le SIGAL associé est volontairement plus généraliste.
  {id:'qec',agdsCode:'PA',agdsLabel:"Élevage en acquisition de garantie",sigalCode:'acquisition',sigalLabel:'Acquisition',status:'En cours d’acquisition',nextScreening:'Tous bovins ≥ 24 mois - sérologie individuelle'},
  {id:'qds',agdsCode:'DS',agdsLabel:'Élevage en dépistage systématique',sigalCode:'ds',sigalLabel:'Dépistage systématique',status:'En dépistage systématique',nextScreening:'Tous bovins ≥ 24 mois - sérologie individuelle'},
  {id:'q0n',agdsCode:'0N',agdsLabel:'Élevage en Garantie (Année > 1)',sigalCode:'année >1',sigalLabel:'Année > 1',status:'Favorable A',nextScreening:'Bovins 24-72 mois - sérologie individuelle'},
  {id:'q0i',agdsCode:'0I',agdsLabel:'Élevage en Garantie (Année > 1) Intermédiaire',sigalCode:'inter',sigalLabel:'Intermédiaire',status:'Favorable A',nextScreening:'Bovins 24-72 mois - sérologie individuelle'},
  {id:'q01',agdsCode:'1',agdsLabel:'Élevage en Garantie Année 1',sigalCode:'année1',sigalLabel:'Année 1',status:'En cours d’acquisition',nextScreening:'Tous bovins ≥ 24 mois - sérologie individuelle'},
  {id:'qp0',agdsCode:'PO',agdsLabel:'Élevage en plan de maîtrise clinique',sigalCode:'plan maitrise',sigalLabel:'Plan de maîtrise',status:'En plan de maîtrise clinique',nextScreening:'Tous bovins ≥ 24 mois - sérologie individuelle'},
  {id:'qs1',agdsCode:'S1',agdsLabel:'Élevage suspendu en Garantie Paratuberculose',sigalCode:'susp',sigalLabel:'Suspendu',status:'Suspendu',nextScreening:'Tous bovins ≥ 24 mois - sérologie individuelle'}
];
const STATUS_OPTIONS=['En cours d’acquisition','En dépistage systématique','Favorable A','Favorable B','Suspendu','En plan de maîtrise clinique'];
const DEFAULT_SIGAL_CATALOG=[
 {code:'acquisition',label:'Acquisition'},
 {code:'ds',label:'Dépistage systématique'},
 {code:'année1',label:'Année 1'},
 {code:'année >1',label:'Année > 1'},
 {code:'inter',label:'Intermédiaire'},
 {code:'plan maitrise',label:'Plan de maîtrise'},
 {code:'susp',label:'Suspendu'}
];
function canonicalSigal(v){const n=norm(v);if(!n)return'';if(['acqui','acquisition','en cours acqui','en cours acquisition'].includes(n))return'acquisition';if(['ds','depist systéma','depistage systematique','dépistage systématique'].includes(n))return'ds';if(['annee1','annee 1','année1','année 1','1'].includes(n))return'année1';if(['annee>1','annee >1','annee > 1','année>1','année >1','année > 1','>1'].includes(n))return'année >1';if(n.startsWith('inter'))return'inter';if(n.includes('plan')&&n.includes('maitr'))return'plan maitrise';if(n.startsWith('susp'))return'susp';return String(v||'').trim()}

function qualificationCatalog(){const x=state.meta.qualificationCatalog;return Array.isArray(x)&&x.length?x:DEFAULT_QUALIFICATION_CATALOG}
function qualEntryByAgds(v){const n=norm(v);return qualificationCatalog().find(q=>norm(q.agdsCode)===n||norm(q.agdsLabel)===n||n.startsWith(norm(q.agdsCode)+' - '))||null}
function qualEntryBySigal(v){const n=norm(canonicalSigal(v));return qualificationCatalog().find(q=>norm(q.sigalCode)===n||norm(q.sigalLabel)===n)||null}
function qualFull(value,type='agds'){const e=type==='sigal'?qualEntryBySigal(value):qualEntryByAgds(value);if(!e)return String(value||'');const code=type==='sigal'?e.sigalCode:e.agdsCode,label=type==='sigal'?e.sigalLabel:e.agdsLabel;return [code,label].filter(Boolean).join(' - ')}
function mappedSigalForAgds(v){const e=qualEntryByAgds(v);return e?String(e.sigalCode||''):''}
function mappedStatusForAgds(v){const e=qualEntryByAgds(v);return e?String(e.status||''):''}
function mappedNextForAgds(v){const e=qualEntryByAgds(v);return e?String(e.nextScreening||''):''}
function sigalCatalog(){const vals=DEFAULT_SIGAL_CATALOG.map(x=>({...x}));for(const h of state.herds||[]){for(const v of [h.qualificationNational,h.qualificationAfterCampaign,h.qualificationSigalCurrent,h.previousSigal]){const x=canonicalSigal(v);if(x&&!vals.some(a=>norm(a.code)===norm(x))&&!['ass','favorable a','favorable b'].includes(norm(x)))vals.push({code:x,label:'Valeur historique à vérifier'})}}return vals}
function statusForQualification(agds,sigal){const e=qualEntryBySigal(sigal)||qualEntryByAgds(agds);if(e?.status)return e.status;const n=norm(sigal||agds);if(n.includes('susp'))return'Garantie suspendue';if(n.includes('plan')&&n.includes('maitr'))return'Plan de maîtrise clinique';if(n.includes('favorable'))return'Favorable';if(n.includes('acqui'))return'Acquisition';return String(sigal||agds||'Non renseigné')}
function veterinarianDirectory(){const x=state.meta.veterinarianDirectory;return Array.isArray(x)?x:[]}
async function initReferenceDirectories(){
  if(!Array.isArray(state.meta.qualificationCatalog)){await setMeta('qualificationCatalog',DEFAULT_QUALIFICATION_CATALOG.map(x=>({...x})));}
  if(state.meta.qualificationCatalogVersion!=='1.2.36'){
    // Remplace uniquement les 7 lignes AGDS standard par les bonnes équivalences SIGAL ; conserve les lignes personnalisées ajoutées par l'utilisateur.
    const standardIds=new Set(DEFAULT_QUALIFICATION_CATALOG.map(x=>x.id));
    const customs=(Array.isArray(state.meta.qualificationCatalog)?state.meta.qualificationCatalog:[]).filter(x=>!standardIds.has(x.id)&&!['qfa','qfb'].includes(x.id));
    await setMeta('qualificationCatalog',[...DEFAULT_QUALIFICATION_CATALOG.map(x=>({...x})),...customs]);
    await setMeta('qualificationCatalogVersion','1.2.36');
  }
  if(!Array.isArray(state.meta.veterinarianDirectory)){
    const vets=[...new Set(state.herds.map(h=>String(h.vet||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
    await setMeta('veterinarianDirectory',vets.map((name,i)=>({id:'vet_'+i+'_'+Date.now(),name})));
  }
}
function qualificationSettingsHTML(){const rows=qualificationCatalog();return `<div class="card"><div class="page-head"><div><h2>Qualifications AGDS → SIGAL</h2><p>AGDS et SIGAL utilisent deux référentiels différents. SIGAL est plus généraliste : plusieurs situations AGDS peuvent aboutir à une valeur SIGAL commune ou moins détaillée. Les correspondances restent modifiables.</p></div><button class="primary" id="addQualification">+ Ajouter une qualification</button></div><div class="table-wrap"><table><thead><tr><th>Code AGDS</th><th>Libellé AGDS complet</th><th>Valeur SIGAL proposée</th><th>Libellé SIGAL</th><th>Statut</th><th></th></tr></thead><tbody>${rows.map(q=>`<tr><td><strong>${esc(q.agdsCode)}</strong></td><td>${esc(q.agdsLabel)}</td><td>${esc(q.sigalCode)}</td><td>${esc(q.sigalLabel)}</td><td>${esc(q.status)}</td><td><button class="ghost edit-qualification" data-qid="${esc(q.id)}">Modifier</button></td></tr>`).join('')}</tbody></table></div></div>`}
function veterinarianSettingsHTML(){const rows=veterinarianDirectory();return `<div class="card"><div class="page-head"><div><h2>Répertoire des vétérinaires</h2><p>Utilisé dans les fiches éleveurs pour éviter les variantes de libellé.</p></div><button class="primary" id="addVeterinarian">+ Ajouter un vétérinaire</button></div><div class="table-wrap"><table><thead><tr><th>Libellé</th><th></th></tr></thead><tbody>${rows.map(v=>`<tr><td>${esc(v.name)}</td><td><button class="ghost edit-veterinarian" data-vid="${esc(v.id)}">Modifier</button></td></tr>`).join('')||'<tr><td colspan="2">Aucun vétérinaire enregistré.</td></tr>'}</tbody></table></div></div>`}
function openQualificationForm(id=''){if(!ensureWrite())return;const old=qualificationCatalog().find(x=>x.id===id)||{id:'q_'+Date.now(),agdsCode:'',agdsLabel:'',sigalCode:'',sigalLabel:'',status:'',nextScreening:''};openModal(`<h2>${id?'Modifier':'Ajouter'} une qualification</h2><div class="form-grid"><div class="field"><label>Code AGDS</label><input id="qAgdsCode" value="${esc(old.agdsCode)}"></div><div class="field"><label>Libellé AGDS complet</label><input id="qAgdsLabel" value="${esc(old.agdsLabel)}"></div><div class="field"><label>Valeur SIGAL proposée</label><input id="qSigalCode" value="${esc(old.sigalCode)}"></div><div class="field"><label>Libellé SIGAL</label><input id="qSigalLabel" value="${esc(old.sigalLabel)}"></div><div class="field"><label>Statut proposé</label><input id="qStatus" value="${esc(old.status)}"></div><div class="field"><label>Dépistage N+1 proposé</label><input id="qNext" value="${esc(old.nextScreening||'')}"></div></div><div class="actions"><button class="primary" id="saveQualification">Enregistrer</button>${id?'<button class="danger" id="deleteQualification">Supprimer</button>':''}</div>`);$('#saveQualification').onclick=async()=>{const arr=qualificationCatalog().map(x=>({...x})),obj={...old,agdsCode:$('#qAgdsCode').value.trim(),agdsLabel:$('#qAgdsLabel').value.trim(),sigalCode:$('#qSigalCode').value.trim(),sigalLabel:$('#qSigalLabel').value.trim(),status:$('#qStatus').value.trim(),nextScreening:$('#qNext').value.trim()};if(!obj.agdsCode)return toast('Code AGDS obligatoire');const idx=arr.findIndex(x=>x.id===obj.id);if(idx>=0)arr[idx]=obj;else arr.push(obj);await setMeta('qualificationCatalog',arr);closeModal();render();toast('Qualification enregistrée')};if(id&&$('#deleteQualification'))$('#deleteQualification').onclick=async()=>{if(!confirm('Supprimer cette qualification du paramétrage ?'))return;await setMeta('qualificationCatalog',qualificationCatalog().filter(x=>x.id!==id));closeModal();render();}}
function openVeterinarianForm(id=''){if(!ensureWrite())return;const old=veterinarianDirectory().find(x=>x.id===id)||{id:'vet_'+Date.now(),name:''};openModal(`<h2>${id?'Modifier':'Ajouter'} un vétérinaire</h2><div class="field"><label>Libellé du vétérinaire / cabinet</label><input id="vName" value="${esc(old.name)}"></div>${id?'<div class="field" style="margin-top:12px"><label><input id="vReplace" type="checkbox" checked> Remplacer ce libellé dans toutes les fiches éleveurs</label></div>':''}<div class="actions" style="margin-top:12px"><button class="primary" id="saveVeterinarian">Enregistrer</button>${id?'<button class="danger" id="deleteVeterinarian">Supprimer du répertoire</button>':''}</div>`);$('#saveVeterinarian').onclick=async()=>{const name=$('#vName').value.trim();if(!name)return toast('Libellé obligatoire');const arr=veterinarianDirectory().map(x=>({...x}));const idx=arr.findIndex(x=>x.id===old.id);if(idx>=0)arr[idx]={...old,name};else arr.push({...old,name});if(id&&$('#vReplace')?.checked&&old.name!==name){const changed=state.herds.filter(h=>String(h.vet||'').trim()===old.name).map(h=>({...h,vet:name}));if(changed.length){await db.bulkPut('herds',changed);state.herds=await db.all('herds')}}await setMeta('veterinarianDirectory',arr);closeModal();render();toast('Répertoire vétérinaires mis à jour')};if(id&&$('#deleteVeterinarian'))$('#deleteVeterinarian').onclick=async()=>{if(!confirm('Retirer ce vétérinaire du répertoire ? Les fiches existantes ne seront pas modifiées.'))return;await setMeta('veterinarianDirectory',veterinarianDirectory().filter(x=>x.id!==id));closeModal();render();}}

function sigalQualificationDisplay(h,c){
  if(String(h?.qualificationSigalCurrent||'').trim())return String(h.qualificationSigalCurrent).trim();
  if(String(h?.qualificationAfterCampaign||'').trim())return String(h.qualificationAfterCampaign).trim();
  const campaignStatus=String(c?.status||c?.situation||'').trim();
  if(hasClosedCampaignStatus(c)&&campaignStatus)return campaignStatus;
  return String(h?.qualificationNational||h?.currentQualification||'').trim();
}
function sigalQualificationSource(h,c){
  if(String(h?.qualificationSigalCurrent||'').trim())return 'Qualification SIGAL actuelle enregistrée dans la fiche';
  if(String(h?.qualificationAfterCampaign||'').trim())return 'Fichier engagés : qualif SIGAL suite réa prophy et MAJ dossier';
  if(hasClosedCampaignStatus(c)&&String(c?.status||c?.situation||'').trim())return `Campagne ${c?.campaign||state.campaign} clôturée`;
  if(String(h?.qualificationNational||'').trim())return 'Ancienne qualification SIGAL / logiciel national';
  return 'Non renseignée';
}
function activeAnimals(ede){return state.animals.filter(a=>String(a.ede)===String(ede))}

function installReadOnlyGuard(){
  document.addEventListener('click',e=>{
    if(!cloudLoggedIn()||currentRole()!=='read')return;
    const t=e.target.closest('button,a'); if(!t)return;
    const mutation=t.matches('#btnEditHerd,#btnAddNNForHerd,#btnAddDescForHerd,#btnAddIntroForHerd,#btnAddAnalysisForHerd,.nn-edit,.desc-edit,.intro-edit,.edit-campaign,.edit-status-event,[data-edit-reimbursement],#addQualification,.edit-qualification,#addVeterinarian,.edit-veterinarian,#pushSupabase,.analysis-edit,.analysis-treat') || /ajouter|modifier|saisir|enregistrer|supprimer|traiter/i.test(t.textContent||'');
    if(mutation){e.preventDefault();e.stopImmediatePropagation();toast('Compte en consultation : modification interdite.');}
  },true);
}
function render(){
  populateCampaignSelector();
  $$('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===state.view));
  try{
    const fn=views[state.view]||views.todo;
    $('#app').innerHTML=fn();
    bindView();
  }catch(e){
    console.error('Erreur affichage',state.view,e);
    $('#app').innerHTML=`<div class="error"><b>Erreur d’affichage :</b> ${esc(e.message||e)}<br><span class="help">La navigation reste disponible à gauche. Aucun enregistrement n’a été supprimé.</span></div>`;
  }
}
const pageHead=(title,sub='',actions='')=>`<div class="page-head"><div><h1>${title}</h1><p>${sub}</p></div><div class="actions">${actions}</div></div>`;
const badgeMode=m=>m?`<span class="badge ${norm(m).includes('garantie')?'garantie':'ass'}">${esc(m)}</span>`:'';

function thresholdFor(tested){const n=num(tested);return n<=50?1:n<=200?2:3}
function nextCampaign(c=state.campaign){const m=String(c||'').match(/^(\d{4})\/(\d{4})$/);return m?`${Number(m[1])+1}/${Number(m[2])+1}`:''}
function protocolYearValue(c,h){const raw=String(c?.protocolYear||'').match(/\d+/);if(raw)return Number(raw[0]);const hist=historyFor(h?.ede||c?.ede).filter(x=>x.protocol&&norm(x.protocol).includes('1 bis')).sort((a,b)=>String(a.campaign).localeCompare(String(b.campaign)));const idx=hist.findIndex(x=>x.campaign===state.campaign);return idx>=0?idx+1:0}
function isFavorableA(h,c){const q=norm([h?.currentQualification,h?.qualificationAgds,c?.status,c?.situation].join(' '));return q.includes('favorable')&&(!q.includes('intermediaire'))||/\ba\b/.test(q)||norm(h?.mode).includes('garantie')&&q.includes('qual')}
function screeningFor1Bis(year){if(year<=0)return'Tous bovins ≥ 24 mois - sérologie individuelle';if(year<=3)return'Tous bovins ≥ 24 mois - sérologie individuelle';if(year===4||year===6||year===8)return'Tous bovins de 24 à 72 mois - sérologie individuelle';return'Pas de dépistage de maintien programmé par le schéma 1 bis cette campagne (à confirmer selon historique)'}
function protocolCode(protocol){
  const p=norm(protocol).replace(/référentiel|referentiel/g,'').trim();
  if(/(^|\s)3($|\s)/.test(p)||p.includes('③'))return'3';
  if((p.includes('2 bis')||p.includes('② bis')))return'2bis';
  if(/(^|\s)2($|\s)/.test(p)||p.includes('②'))return'2';
  if((p.includes('1 bis')||p.includes('① bis')))return'1bis';
  if(/(^|\s)1($|\s)/.test(p)||p.includes('①'))return'1';
  return p.includes('bis')?'1bis':'1bis';
}
function currentNonNegatives(ede){return state.nonnegatives.filter(n=>String(n.ede)===String(ede)&&(!n.campaign||n.campaign===state.campaign))}
function nonNegContext(n){return norm(n?.resultContext||n?.analysisContext||n?.origin||'prophylaxie')}
function isOutOfProphy(n){const c=nonNegContext(n);return c.includes('hors prophyl')||c==='hors_prophy'||c==='hors-prophy'||c.includes('diagnostic hors')}
function activeOutOfProphyPositive(ede,campaign=state.campaign){
  const rows=state.nonnegatives.filter(n=>String(n.ede)===String(ede)&&String(n.campaign||campaign)===String(campaign)&&isOutOfProphy(n)&&norm(n.pcrResult).includes('posit'));
  const active=rows.filter(n=>!norm(n.conclusion).includes('presume non infecte')&&!norm(n.conclusion).includes('présumé non infecté'));
  return active.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))[0]||null;
}
function outOfProphySummaryHTML(ede){const n=activeOutOfProphyPositive(ede);if(!n)return'';return `<div class="alert-card"><b>PCR positive hors prophylaxie</b> · animal ${esc(n.animalId||'')} · ${fmtDate(n.date)}<br><span>Ce résultat est pris en compte indépendamment de la prophylaxie annuelle et suspend le statut du cheptel tant que la gestion du cas n’est pas clôturée.</span></div>`}
function nnFacts(ede,t={}){
  const rows=currentNonNegatives(ede), labels=rows.map(n=>norm(n.result));
  const positives=rows.filter(n=>norm(n.result).includes('positif')).length;
  const doubts=rows.filter(n=>norm(n.result).includes('doute')).length;
  const pcrPositives=rows.filter(n=>norm(n.pcrResult).includes('posit')).length;
  const infected=rows.filter(n=>norm(n.conclusion).includes('infect')||norm(n.pcrResult).includes('posit')).length;
  const suspect=rows.filter(n=>norm(n.conclusion).includes('suspect')).length;
  return{rows,positives,doubts,pcrPositives,infected,suspect,doubtOnly:(doubts>0&&positives===0&&pcrPositives===0)||t.serologySituation==='doubt_only'};
}

const REFERENCE_CASE_OPTIONS=[
  ['', 'À déterminer / non renseigné'],
  ['DOUTEUX', 'Douteux seuls — recontrôle 15 à 30 jours'],
  ['1-1', 'Cas 1-① — maintien A, nombre ≤ seuil + PCR négative'],
  ['1-2', 'Cas 1-② — maintien A, nombre > seuil + PCR positive'],
  ['1-3', 'Cas 1-③ — maintien A, situation intermédiaire'],
  ['2a-1', 'Cas 2a-① — acquisition année 1, isolé + PCR négative'],
  ['2a-2', 'Cas 2a-② — acquisition année 1, non isolé / PCR positive'],
  ['2b-1', 'Cas 2b-① — référentiel 1 année 2, isolé + PCR/PCRe négatives'],
  ['2b-2', 'Cas 2b-② — référentiel 1 année 2, non isolé / PCRe Ct <32'],
  ['2b-3', 'Cas 2b-③ — référentiel 1 année 2, situation intermédiaire'],
  ['2c-1', 'Cas 2c-① — référentiel 1 bis année 2/3, isolé + PCR négative'],
  ['2c-2', 'Cas 2c-② — référentiel 1 bis année 2/3, nombre > seuil'],
  ['2c-3', 'Cas 2c-③ — référentiel 1 bis année 2/3, isolé + PCR positive'],
  ['3a', 'Cas 3a — acquisition B, première phase'],
  ['3b', 'Cas 3b — statut B / suite acquisition'],
  ['4a', 'Cas 4a — référentiel 3, première phase'],
  ['4b', 'Cas 4b — référentiel 3, suite acquisition'],
  ['5', 'Cas 5 — introduction, sérologie non négative'],
  ['6', 'Cas 6 — introduction, PCR positive'],
  ['7', 'Cas 7 — contrôle post-introduction'],
  ['CLINIQUE', 'Clinique évocatrice — statut suspendu'],
  ['HORS_PROPHY', 'PCR positive hors prophylaxie']
];
function referenceCaseLabel(value){const hit=REFERENCE_CASE_OPTIONS.find(x=>x[0]===String(value||''));return hit?hit[1]:String(value||'')}
function referenceCaseOptions(value=''){return REFERENCE_CASE_OPTIONS.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(value||'')?'selected':''}>${esc(l)}</option>`).join('')}
function lastNonNegativeEliminationDate(ede){
  const dates=state.nonnegatives.filter(n=>String(n.ede)===String(ede)).map(n=>dateISO(effectiveAnimalData(n).exitDate||n.exitDate||'')).filter(Boolean).sort();
  return dates.length?dates[dates.length-1]:'';
}
function referentialStageInfo(ede){
  const h=herdByEde(ede)||{},c=currentCampaignRecord(ede)||{},protocol=(c.protocol||h.protocol||'1 bis').trim(),pc=protocolCode(protocol),year=protocolYearValue(c,h),maintenance=isFavorableA(h,c);
  let code='',label='';
  if(maintenance){code='1';label='Cas 1 — maintien du statut favorable A';}
  else if(pc==='1'||pc==='1bis'){
    if(year<=1){code='2a';label='Cas 2a — acquisition, année 1';}
    else if(pc==='1'&&year===2){code='2b';label='Cas 2b — référentiel 1, année 2';}
    else if(pc==='1bis'&&(year===2||year===3)){code='2c';label=`Cas 2c — référentiel 1 bis, année ${year}`;}
    else {code='2';label=`Cas 2 — acquisition, année ${year||'à préciser'}`;}
  }else if(pc==='2'||pc==='2bis'){code=year<=1?'3a':'3b';label=`Cas ${code} — référentiel ${pc==='2'?'2':'2 bis'}`;}
  else if(pc==='3'){code=year<=1?'4a':'4b';label=`Cas ${code} — référentiel 3`;}
  return{code,label,protocol:pc,year,maintenance};
}
function firstIntentionForHerd(ede,analysis=null,treatment={}){
  const a=analysis||effectiveAnalysisForHerd(ede),stage=referentialStageInfo(ede),facts=nnFacts(ede,treatment),tested=num(a?.tested),threshold=tested?thresholdFor(tested):0;
  const detected=Math.max(num(a?.positive)+num(a?.doubtful),facts.rows.length,num(treatment.infectedCount));
  if(treatment.context==='clinical')return{...stage,detected,threshold,isolated:null,text:'Clinique évocatrice : première intention = suspension et sérologie + PCR fèces.',caseValue:'CLINIQUE'};
  if(treatment.context==='intro_serology')return{...stage,detected,threshold,isolated:null,text:'Introduction avec sérologie non négative : première intention = Cas 5.',caseValue:'5'};
  if(treatment.context==='intro_pcr')return{...stage,detected,threshold,isolated:null,text:'Introduction avec PCR positive : première intention = Cas 6.',caseValue:'6'};
  if(treatment.context==='intro_post')return{...stage,detected,threshold,isolated:null,text:'Contrôle post-introduction non négatif : première intention = Cas 7.',caseValue:'7'};
  if(facts.doubtOnly||treatment.serologySituation==='doubt_only')return{...stage,detected,threshold,isolated:true,text:'Douteux uniquement : première intention = recontrôle sérologie + PCR sous 15 à 30 jours.',caseValue:'DOUTEUX'};
  if(!detected)return{...stage,detected,threshold,isolated:null,text:`${stage.label||'Référentiel à préciser'} · aucun non négatif détecté dans la campagne.`,caseValue:''};
  const isolated=threshold?detected<=threshold:null;
  let caseValue=stage.code;
  if(stage.code==='1')caseValue=isolated?'1-1':'1-2';
  if(stage.code==='2a')caseValue=isolated?'2a-1':'2a-2';
  if(stage.code==='2b')caseValue=isolated?'2b-1':'2b-2';
  if(stage.code==='2c')caseValue=isolated?'2c-1':'2c-2';
  const isoText=isolated===null?'seuil non calculable':isolated?'non négatif(s) isolé(s) au sens du seuil numérique':'non négatif(s) non isolé(s) au sens du seuil numérique';
  return{...stage,detected,threshold,isolated,caseValue,text:`${stage.label||'Cas à préciser'} · ${detected} non négatif(s) pour ${tested||'—'} dépistés · seuil ${threshold||'—'} : ${isoText}.`};
}
function firstIntentionHTML(ede,analysis=null,treatment={}){
  const f=firstIntentionForHerd(ede,analysis,treatment),cls=f.isolated===false?'medium':'good';
  return `<div class="decision ${cls}"><h3>Première intention automatique</h3><div><b>${esc(f.text)}</b></div>${f.isolated!==null?`<small>Calcul automatique : ${f.detected} non négatif(s) ${f.isolated?'≤':'>'} seuil ${f.threshold}. La conclusion finale dépend ensuite des PCR / recontrôles / LR.</small>`:''}</div>`;
}
function suspectedManagement(base){
  base.priority=2;base.label='Bovin suspect - suivi renforcé';base.caseRef='Bovins conclus suspects - gestion des bovins et du troupeau (p.6-7)';
  base.qualification='Statut du troupeau réattribué, bovin exclu du statut favorable';
  base.nextScreening='Bovin suspect : sérologie individuelle + PCR en N+1 s’il est encore présent. Si maintien A bisannuel : surveillance troupeau en N+1.';
  base.actions=['Exclure le bovin suspect du statut favorable.','Exclure son dernier descendant jusqu’à un résultat sérologique favorable obtenu après 24 mois.','Réforme avant N+1 fortement recommandée.','S’il reste présent en N+1 : sérologie individuelle + PCR ; si au moins un résultat positif, conclure infecté.'];
  return base;
}
function infectedHerdManagement(base,{maintenance,protocol,year,isolated,pcr,pcre}){
  const pc=protocolCode(protocol);
  base.priority=1;base.label='INFECTÉ - gestion prioritaire';
  const common=['Isoler et réformer le(s) bovin(s) conclu(s) infecté(s) avant le début de N+1.','Exclure la descendance des campagnes N et N-1 du statut favorable et la réformer dans les délais prévus.'];
  if(maintenance){
    if(isolated&&pcr==='negative'){
      base.caseRef='Cas n°1-① - maintien A, nombre ≤ seuil et PCR négative';
      base.qualification='Statut favorable réattribué après réforme du/des infecté(s)';
      base.nextScreening='N+1 : tous bovins ≥24 mois en sérologie individuelle. N+2 : 24-72 mois, puis retour à la surveillance bisannuelle si favorable.';
      base.actions=[...common,'Réattribuer le statut une fois les infectés réformés.'];
    }else if(!isolated&&pcr==='positive'){
      base.caseRef='Cas n°1-② - maintien A, nombre > seuil et ≥1 PCR positive';
      base.qualification='Retrait du statut favorable - plan de maîtrise proposé';
      base.nextScreening='Reprendre le processus de qualification au départ après réforme. Statut A/B seulement si infectés réformés avant le 1er dépistage et ≥24 mois avant le dernier dépistage qualifiant.';
      base.actions=['Réformer les bovins infectés.','Proposer un plan de maîtrise.'];
    }else{
      base.caseRef='Cas n°1-③ - maintien A, situation intermédiaire';
      base.qualification='Statut suspendu ; réattribution possible après contrôle N+1 favorable et réformes réalisées';
      base.nextScreening='N+1 : tous ≥24 mois. N+2 : tous ≥24 mois. N+3 : 24-72 mois, puis retour à la fréquence habituelle.';
      base.actions=[...common,'Ne pas vendre sous statut favorable les veaux de la génération en contact avant 2 contrôles favorables espacés ≥9 mois après 18 mois.'];
    }
    return base;
  }
  // Référentiels 1 / 1 bis
  if(pc==='1'||pc==='1bis'){
    if(year<=1){
      if(isolated&&pcr==='negative'){
        base.caseRef='Cas n°2a-① - acquisition référentiel ①/① bis, année 1';base.qualification='Poursuite normale de l’acquisition';base.nextScreening='N+1 : 2e série, tous bovins ≥24 mois.';base.actions=common;
      }else{
        base.caseRef='Cas n°2a-② - acquisition année 1 : > seuil ou ≥1 PCR positive';base.qualification='Plan de maîtrise + reprise du processus de qualification au départ';base.nextScreening='Redémarrer l’acquisition après réforme ; respecter le délai de 24 mois avant le dernier dépistage qualifiant.';base.actions=['Réformer les infectés.','Proposer un plan de maîtrise.'];
      }
      return base;
    }
    if(pc==='1'&&year===2){
      if(isolated&&pcr==='negative'&&pcre==='negative'){
        base.caseRef='Cas n°2b-① - référentiel ① année 2, ≤ seuil, PCR et PCRe négatives';base.qualification='Attribution du statut favorable (A) après réforme';base.nextScreening='N+1 : gestion de la descendance N/N-1 ; puis maintien selon le référentiel.';base.actions=common;
      }else if(!isolated||pcre==='positive_lt32'){
        base.caseRef='Cas n°2b-② - référentiel ① année 2, > seuil ou PCRe Ct <32';base.qualification='Plan de maîtrise + reprise du processus au départ';base.nextScreening='Reprendre l’acquisition après réforme et délais requis.';base.actions=['Réformer les infectés.','Proposer un plan de maîtrise.'];
      }else{
        base.caseRef='Cas n°2b-③ - référentiel ① année 2, situation intermédiaire';base.qualification='Acquisition prolongée sous conditions';base.nextScreening='N+1 : tous ≥24 mois ; si favorable et réformes réalisées, attribution A.';base.actions=[...common,'Situation intermédiaire : ≤ seuil avec ≥1 PCR positive ou PCRe Ct >32.'];
      }
      return base;
    }
    if(pc==='1bis'&&(year===2||year===3)){
      if(isolated&&pcr==='negative'){
        base.caseRef='Cas n°2c-① - référentiel ① bis année 2 ou 3';base.qualification=year===2?'Attribution du statut favorable intermédiaire (B)':'Attribution du statut favorable (A)';base.nextScreening=year===2?'N+1 : année 3, tous bovins ≥24 mois.':'N+1 : démarrage du protocole de maintien.';base.actions=common;
      }else if(!isolated){
        base.caseRef='Cas n°2c-② - référentiel ① bis, nombre > seuil';base.qualification='Plan de maîtrise + reprise du processus au départ';base.nextScreening='Reprendre l’acquisition après réforme et délais requis.';base.actions=['Réformer les infectés.','Proposer un plan de maîtrise.'];
      }else{
        base.caseRef='Cas n°2c-③ - référentiel ① bis, ≤ seuil et ≥1 PCR positive';base.qualification='Acquisition prolongée sous conditions';base.nextScreening=year===2?'N+1 : tous ≥24 mois ; si favorable B. N+2 : tous ≥24 mois ; si favorable A.':'N+1 : tous ≥24 mois ; si favorable A, puis maintien.';base.actions=[...common,'La situation intermédiaire ajoute un dépistage favorable au processus normal.'];
      }
      return base;
    }
  }
  // Référentiels 2 / 2 bis : Cas 3 renvoie aux règles du cas 2
  if(pc==='2'||pc==='2bis'){
    if(year<=1){base.caseRef='Cas n°3a → Cas n°2a - acquisition B, première phase';return infectedHerdManagement(base,{maintenance:false,protocol:'1 bis',year:1,isolated,pcr,pcre});}
    if(pc==='2'){base.caseRef='Cas n°3b → Cas n°2b - statut B, référentiel ②';const r=infectedHerdManagement(base,{maintenance:false,protocol:'1',year:2,isolated,pcr,pcre});r.caseRef='Cas n°3b (référentiel ②) → '+r.caseRef;return r;}
    const r=infectedHerdManagement(base,{maintenance:false,protocol:'1 bis',year:2,isolated,pcr,pcre});r.caseRef='Cas n°3b (référentiel ② bis) → '+r.caseRef;return r;
  }
  // Référentiel 3 : Cas 4 renvoie aux règles du cas 2
  if(pc==='3'){
    if(year<=1){const r=infectedHerdManagement(base,{maintenance:false,protocol:'1 bis',year:1,isolated,pcr,pcre});r.caseRef='Cas n°4a → '+r.caseRef;return r;}
    const r=infectedHerdManagement(base,{maintenance:false,protocol:'1',year:2,isolated,pcr,pcre});r.caseRef='Cas n°4b → '+r.caseRef;return r;
  }
  base.caseRef='Cas infecté non classé automatiquement';base.qualification='À valider avec le référentiel';base.nextScreening='À définir après validation du protocole et de l’ancienneté.';base.actions=['Vérifier le protocole et l’année de qualification.'];return base;
}
function movementProposal(base,t){
  base.priority=1;base.label='MOUVEMENT - gestion prioritaire';
  if(t.context==='intro_serology'){
    base.caseRef='Cas n°5 - résultat non séronégatif au moment de l’introduction';base.qualification='Statut/processus suspendu chez l’introducteur';base.nextScreening='Troupeau d’origine : gestion comme un non négatif de surveillance. Introducteur : départ du bovin ≤15 jours.';
    base.actions=['Informer le GDS du troupeau d’origine (et du naisseur si nécessaire).','Si seule une sérologie a été faite : PCR sous 15 jours.','Le bovin ne doit pas être conservé au-delà de 15 jours ; s’il est encore présent 2 mois après notification : perte du statut et reprise de l’acquisition.','Si PCR positive ou non réalisée sous 30 jours : visite d’évaluation du risque pour les 0-6 mois et les effluents.'];
  }else if(t.context==='intro_pcr'){
    base.caseRef='Cas n°6 - sérologie négative/inconnue et PCR positive à l’introduction';base.qualification='Gestion de l’introducteur comme Cas n°5';base.nextScreening='Origine : Ct <32 = Cas n°5 ; Ct >32 = évaluation portage passif / cas particulier.';
    base.actions=[t.pcrCt==='gt32'?'Ct >32 : évaluer le risque de portage passif (historique vendeur, situation introducteur, prophylaxies). Cas pouvant être soumis à la cellule nationale.':'Ct <32 ou non renseigné : gérer l’origine comme le Cas n°5.','Chez l’introducteur : appliquer la gestion du Cas n°5.'];
  }else{
    base.caseRef='Cas n°7 - résultat non négatif lors d’un contrôle postérieur à l’introduction';base.qualification='Statut/processus de l’acheteur suspendu';base.nextScreening='Acheteur : gérer comme un résultat non négatif de surveillance.';
    base.actions=['Troupeau d’origine : enquête épidémiologique et suites à l’appréciation du gestionnaire.','Prendre en compte la situation du troupeau introducteur.','Cas pouvant être soumis à la cellule nationale de gestion des cas particuliers.'];
  }
  return base;
}
function managementProposalAuto(ede,analysis=null,treatmentOverride=null){
  const h=herdByEde(ede)||{ede};const c=state.campaigns.find(x=>String(x.ede)===String(ede)&&x.campaign===state.campaign)||{};const a=analysis||effectiveAnalysisForHerd(ede);const t=treatmentOverride||state.analysisTreatments.find(x=>x.id===key(String(ede),state.campaign))||a?.treatment||{};const protocol=(c.protocol||h.protocol||'1 bis').trim();const year=num(t.referenceYear)||protocolYearValue(c,h);const threshold=a?thresholdFor(a.tested):0;const maintenance=isFavorableA(h,c);const facts=nnFacts(ede,t);
  const base={priority:3,label:'En attente',caseRef:'Référentiel statut favorable v3 - novembre 2025',qualification:'À confirmer',nextScreening:screeningFor1Bis(year?year+1:1),actions:[],facts:[],note:'Proposition automatique à valider par le gestionnaire.'};
  if(t.context&&t.context.startsWith('intro_'))return movementProposal(base,t);
  if(isAssainissement(h||c)){
    base.caseRef='Assainissement - suivi du plan de maîtrise';base.nextScreening=defaultAssainissementScreening();
    if(!a){base.label='Résultats non reçus';base.qualification='Plan de maîtrise / assainissement : situation actuelle conservée';base.actions=['Attendre ou importer les résultats du dépistage annuel ≥24 mois.'];return base}
    const rate=analysisCompletionRate(a);
    if(rate!==null&&!coverageRequirementSatisfied(a.plannedCount,a.tested)){base.priority=2;base.label='Dépistage incomplet';base.qualification='Assainissement : ne pas considérer la campagne complète';base.actions=[`Taux de réalisation : ${pct1(rate)} (${num(a.tested)} / ${num(a.plannedCount)} bovins programmés).`,'Vérifier les bovins manquants et compléter le dépistage si nécessaire.'];return base}
    if(num(a.positive)===0&&num(a.doubtful)===0){base.priority=3;base.label='Résultat favorable du dépistage d’assainissement';base.qualification='Poursuite du plan de maîtrise / assainissement';base.actions=['Vérifier le taux de réalisation du dépistage.','Mettre à jour la situation du plan de maîtrise dans AGDS/SIGAL si nécessaire.'];return base}
    base.priority=1;base.label='NON NÉGATIF(S) EN ASSAINISSEMENT';base.qualification='Poursuite du plan de maîtrise - gérer les bovins non négatifs';base.actions=['Gérer individuellement les bovins positifs/douteux selon le protocole d’assainissement.','Vérifier les sorties, descendants et recontrôles nécessaires.'];return base;
  }
  if(t.context==='clinical'){
    base.priority=1;base.label='CLINIQUE ÉVOCATRICE - statut suspendu';base.caseRef='Clinique évocatrice de paratuberculose (p.3)';base.qualification='Suspension jusqu’à conclusion';base.nextScreening='Sérologie + PCR fèces sur l’animal. Selon résultats : recherche d’une autre cause ou dépistage de tous les ≥24 mois.';
    base.actions=['Réaliser sérologie et PCR sur fèces.','Si séronégatif + PCR négative et autre cause identifiée : lever la suspicion.','Si séronégatif + PCR négative sans autre cause : dépister tous les bovins ≥24 mois.','Dans tous les autres cas : bovin considéré infecté et dépistage complet ≥24 mois.'];return base;
  }
  if(!a){base.label='Résultats non reçus';base.actions=['Attendre / importer le résultat de la campagne.'];base.qualification=c.status||h.currentQualification||'Situation actuelle conservée';return base}
  const completionRate=analysisCompletionRate(a);
  if(a.positive===0&&!facts.doubtOnly&&completionRate!==null&&!coverageRequirementSatisfied(a.plannedCount,a.tested)){base.priority=2;base.label='Dépistage incomplet';base.caseRef='Référentiel statut favorable - taux de réalisation';base.qualification='Qualification / statut à ne pas valider automatiquement';base.nextScreening='Compléter ou vérifier le dépistage avant validation de la campagne.';base.actions=[`Taux de réalisation : ${pct1(completionRate)} (${num(a.tested)} / ${num(a.plannedCount)} bovins programmés).`,'Identifier les bovins programmés non dépistés.','Ne valider le statut favorable qu’après vérification des exigences du référentiel.'];return base}
  if(a.positive===0&&!facts.doubtOnly){base.priority=3;base.label='Résultat favorable';base.caseRef='Référentiel statut favorable - surveillance des troupeaux';if(maintenance){base.qualification='Maintien du statut favorable (A), sous réserve du taux de réalisation et des autres exigences';base.nextScreening='Maintien : sérologie individuelle des 24-72 mois selon la fréquence applicable au troupeau.'}else if(protocolCode(protocol)==='1bis'){if(year===1){base.qualification='Poursuite de l’acquisition - 1er contrôle favorable';base.nextScreening='N+1 : tous bovins ≥24 mois, sérologie individuelle.'}else if(year===2){base.qualification='Proposition : statut favorable intermédiaire (B)';base.nextScreening='N+1 : tous bovins ≥24 mois, sérologie individuelle (année 3).'}else if(year>=3){base.qualification='Proposition : statut favorable (A)';base.nextScreening='N+1 : démarrage du maintien selon le schéma applicable.'}else base.qualification='Résultat favorable - vérifier l’ancienneté du protocole'}base.actions=['Vérifier le taux de réalisation du dépistage.','Valider la qualification proposée dans les deux logiciels.'];return base}
  base.priority=1;base.label='NON NÉGATIF - statut suspendu';base.caseRef='Gestion des résultats non négatifs v2 - novembre 2025';
  if(t.idcRecent){base.priority=2;base.label='IDC dans les 3 mois - résultat non conclusif';base.caseRef='Point d’attention IDC <3 mois (p.5)';base.qualification='Bovin suspect ; statut du troupeau suspendu';base.nextScreening='Recontrôle sérologique ≥3 mois après l’IDC.';base.actions=['Ne pas conclure infecté sur ce seul résultat.','Recontrôler ultérieurement ; si nouveau non négatif ≥3 mois après IDC, le résultat initial est confirmé.'];return base}
  const isolated=(t.infectedCount?num(t.infectedCount):Math.max(a.positive,facts.infected))<=threshold;const pcr=t.pcrOutcome||'';const pcre=t.pcreOutcome||'';
  if(facts.doubtOnly||t.serologySituation==='doubt_only'){
    base.caseRef='Résultats douteux sans positif (p.6)';base.priority=2;base.label='DOUTEUX SEUL(S) - recontrôle 15 à 30 jours';base.qualification='Statut suspendu en attente du recontrôle';base.nextScreening='Recontrôle sérologie + PCR des bovins douteux sous 15 à 30 jours.';
    const rs=t.repeatSerology||'';
    if(!rs||!pcr){base.actions=['Réaliser un nouveau prélèvement sanguin et une PCR fèces sous 15 à 30 jours.'];return base}
    if(rs==='negative'&&pcr==='negative'){base.label='Présumé non infecté';base.qualification='Statut réattribuable';base.caseRef='Douteux seul : recontrôle sérologie négative + PCR négative';base.actions=['Conclure le bovin présumé non infecté.'];return base}
    if(pcr==='positive')return infectedHerdManagement(base,{maintenance,protocol,year,isolated,pcr:'positive',pcre});
    if(rs==='doubtful'&&pcr==='negative')return suspectedManagement(base);
    if(rs==='positive'&&pcr==='negative'){
      if(!isolated)return infectedHerdManagement(base,{maintenance,protocol,year,isolated:false,pcr:'negative',pcre});
      if(!t.lrConclusion){base.caseRef='Douteux → PS2 positive / PCR négative : procédure LR possible';base.qualification='Suspension jusqu’à conclusion LR';base.nextScreening='Transmettre PS1 + PS2 au laboratoire de référence.';base.actions=['Les critères « isolés » sont remplis : appliquer la procédure LR.'];return base}
      if(t.lrConclusion==='presumed'){base.label='Présumé non infecté';base.qualification='Statut réattribuable';base.caseRef='Procédure LR - bovin présumé non infecté';base.actions=['Réattribuer le statut du troupeau.'];return base}
      if(t.lrConclusion==='suspect')return suspectedManagement(base);
      if(t.lrConclusion==='genetic'){base.priority=2;base.label='Discordance - analyses génétiques';base.caseRef='Annexe procédure LR - profil discordant';base.qualification='Statut à maintenir suspendu jusqu’à conclusion';base.actions=['Suivre les analyses génétiques / solliciter le laboratoire de référence.'];return base}
      if(t.lrConclusion==='infected')return infectedHerdManagement(base,{maintenance,protocol,year,isolated:true,pcr:'negative',pcre});
    }
  }
  if((a.positive>0||facts.positives>0)&&isolated){
    if(!pcr){base.caseRef='Positifs/douteux en nombre isolé (p.5)';base.qualification='Suspension en attente du recontrôle';base.nextScreening='Sous 15 à 30 jours : PS2 + PCR fèces.';base.actions=[`Nombre non négatif ≤ seuil (${threshold}).`,'Réaliser PS2 + PCR sous 15 à 30 jours.','Si ≥1 PCR positive : tous les bovins recontrôlés sont conclus infectés.','Si aucune PCR positive : envoyer PS1 + PS2 au laboratoire de référence.'];return base}
    if(pcr==='positive')return infectedHerdManagement(base,{maintenance,protocol,year,isolated:true,pcr:'positive',pcre});
    if(pcr==='negative'){
      if(!t.lrConclusion){base.caseRef='Procédure laboratoire de référence - conclusion attendue';base.qualification='Statut suspendu en attente de la conclusion LR';base.nextScreening='Envoyer PS1 + PS2 au LR ; appliquer ensuite le profil rendu.';base.actions=['Conclusion possible : présumé non infecté, suspect, infecté ou discordant nécessitant analyses génétiques.'];return base}
      if(t.lrConclusion==='presumed'){base.label='Présumé non infecté';base.qualification='Statut du troupeau réattribué';base.caseRef='Procédure LR - bovin présumé non infecté';base.actions=['Réattribuer le statut du troupeau.'];return base}
      if(t.lrConclusion==='suspect')return suspectedManagement(base);
      if(t.lrConclusion==='genetic'){base.priority=2;base.label='Discordance - analyses génétiques';base.caseRef='Annexe procédure LR - profil discordant';base.qualification='Statut à maintenir suspendu jusqu’à conclusion';base.actions=['Suivre les analyses génétiques / solliciter le laboratoire de référence.'];return base}
      if(t.lrConclusion==='infected')return infectedHerdManagement(base,{maintenance,protocol,year,isolated:true,pcr:'negative',pcre});
    }
  }
  // Autres situations : douteux/positif = infecté d’emblée ; PCR dans les 30 jours.
  if(!pcr){base.caseRef='Autres situations (p.6)';base.qualification='Bovin conclu infecté ; statut suspendu';base.nextScreening='PCR fèces dans les 30 jours après notification puis gestion selon Cas n°1 à 4.';base.actions=[`Nombre non négatif au-delà du seuil (${threshold}) ou situation ne permettant pas la procédure isolée.`,'Réaliser la PCR fèces sous 30 jours.'];return base}
  const inf=infectedHerdManagement(base,{maintenance,protocol,year,isolated,pcr,pcre});
  if(t.reformStatus==='not_reformed'){inf.priority=1;inf.actions.push('NON-RÉFORME : le troupeau reste suspendu ; retrait du statut si l’animal n’est pas réformé avant N+2.');inf.caseRef+=' + absence de réforme (p.11-12)'}
  if(t.descendantsReformed==='no'){inf.priority=1;inf.actions.push('DESCENDANCE NON RÉFORMÉE : si encore non réformée avant N+2, suspension du statut favorable.');inf.caseRef+=' + descendance N/N-1 non réformée'}
  return inf;
}

function isAssainissement(hOrMode){const mode=typeof hOrMode==='string'?hOrMode:(hOrMode?.mode||'');return norm(mode).includes('assain');}
function defaultAssainissementScreening(){return 'Tous bovins ≥ 24 mois - sérologie individuelle';}

function isIntermediateCampaign(c,h=herdByEde(c?.ede)){
  if(!c)return false;
  if(c.intermediateYear)return true;
  if(num(c.tested)||num(c.positive)||num(c.doubtful))return false;
  const planned=norm([c.screeningPlanned,c.populationPlanned,c.method].join(' '));
  // Une programmation explicite de dépistage prime toujours sur le statut « Favorable ».
  // Cela évite de classer à tort une année >1 programmée en 24-72 mois comme année intermédiaire.
  if(planned.includes('24-72')||planned.includes('24 a 72')||planned.includes('24 à 72')||planned.includes('>24')||planned.includes('≥24')||planned.includes('>=24')||((planned.includes('tous bovins')||planned.includes('bovins'))&&planned.includes('24 mois')))return false;
  const text=norm([c.screeningPlanned,c.populationPlanned,c.situation,h?.screeningPlanned].join(' '));
  return norm(h?.mode||c.mode).includes('garantie')&&protocolCode(c.protocol||h?.protocol||'1 bis')==='1bis'&&text.includes('intermediaire');
}
function campaignScreeningLabel(c,h=herdByEde(c?.ede)){
  if(isAssainissement(h||c))return defaultAssainissementScreening();
  if(isIntermediateCampaign(c,h))return 'Année intermédiaire - aucun dépistage';
  return c?.screeningPlanned||c?.populationPlanned||c?.method||'';
}
function analysisPopulationForHerd(ede,campaign=state.campaign){
  const h=herdByEde(ede)||{},c=state.campaigns.find(x=>String(x.ede)===String(ede)&&String(x.campaign)===String(campaign))||{};
  if(isAssainissement(h||c))return '>24 mois';
  const label=norm(campaignScreeningLabel(c,h));
  if(label.includes('24-72')||label.includes('24 a 72')||label.includes('24 à 72'))return '24-72 mois';
  if(label.includes('>24')||label.includes('≥24')||label.includes('>=24')||((label.includes('tous bovins')||label.includes('bovins'))&&label.includes('24 mois')))return '>24 mois';
  const nx=norm(h.nextScreeningOverride||c.nextScreeningOverride||c.prophyNext||'');if(nx.includes('24-72')||nx.includes('24 a 72')||nx.includes('24 à 72'))return '24-72 mois';if(nx.includes('>24')||nx.includes('≥24')||nx.includes('>=24')||nx.includes('24 mois'))return '>24 mois';return c.populationPlanned||c.screeningPlanned||'À préciser';
}
function analysisCompletionRate(a){return a&&num(a.plannedCount)>0?num(a.tested)/num(a.plannedCount)*100:null}
function coverageRequirementSatisfied(planned,tested){planned=num(planned);tested=num(tested);if(planned<=0)return null;if(planned<=10)return tested>=Math.max(0,planned-1);return tested/planned>=0.95}
function coverageRequirementLabel(planned,tested){planned=num(planned);tested=num(tested);if(planned<=0)return'';if(planned<=10){const ok=coverageRequirementSatisfied(planned,tested);return ok?'Tolérance appliquée : jusqu’à 1 bovin non dépisté pour un lot de 10 bovins ou moins.':'Il manque plus d’un bovin : la tolérance des petits lots n’est pas respectée.'}return tested/planned>=0.95?'Seuil de réalisation atteint.':'Réalisation inférieure à 95 %.'}
function pct1(v){return Number.isFinite(v)?v.toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})+' %':'—'}
function analysisCoverageHTML(a){
  const planned=num(a?.plannedCount),tested=num(a?.tested),rate=analysisCompletionRate(a);if(!planned)return'<span class="help">Non renseigné</span>';
  const ok=coverageRequirementSatisfied(planned,tested),cls=ok?'coverage-ok':'coverage-low',neg=num(a?.negative),pos=num(a?.positive),doubt=num(a?.doubtful),hem=num(a?.hemolyzed),unint=num(a?.uninterpretable);
  return `<div class="coverage ${cls}"><strong>${pct1(rate)}</strong><small>${tested} / ${planned} prévus</small>${planned<=10?`<small>${ok?'✓':'⚠'} tolérance petit lot : 1 bovin peut manquer</small>`:''}<small>− ${pct1(neg/planned*100)} · + ${pct1(pos/planned*100)} · ? ${pct1(doubt/planned*100)} · H ${pct1(hem/planned*100)} · I ${pct1(unint/planned*100)}</small></div>`;
}
function nextScreeningFromHistory(ede){
  const h=herdByEde(ede)||{},c=state.campaigns.find(x=>String(x.ede)===String(ede)&&x.campaign===state.campaign)||{};
  if(h.nextScreeningOverride)return h.nextScreeningOverride;
  if(c.nextScreeningOverride)return c.nextScreeningOverride;
  if(c.prophyNext)return c.prophyNext;
  if(isAssainissement(h||c))return defaultAssainissementScreening();
  if(isIntermediateCampaign(c,h))return 'Bovins 24-72 mois - sérologie individuelle';
  return screeningFor1Bis(protocolYearValue(c,h)?protocolYearValue(c,h)+1:1);
}
function managementProposal(ede,analysis=null,treatmentOverride=null){
  const h=herdByEde(ede)||{},c=state.campaigns.find(x=>String(x.ede)===String(ede)&&x.campaign===state.campaign)||{},a=analysis||effectiveAnalysisForHerd(ede);
  const oop=activeOutOfProphyPositive(ede,state.campaign);
  if(oop){
    return{priority:1,label:'PCR POSITIVE HORS PROPHYLAXIE - statut suspendu',caseRef:'Résultat PCR positif hors prophylaxie - gestion d’un bovin conclu infecté',qualification:'Statut suspendu - bovin conclu infecté',nextScreening:'Gestion immédiate du bovin infecté puis dépistage de tous les bovins ≥24 mois selon le référentiel et la situation du troupeau.',actions:['Ce résultat est indépendant de la prophylaxie annuelle et doit être pris en compte même pendant une année intermédiaire.','Isoler / gérer le bovin conclu infecté et sa descendance selon le référentiel.','Valider les suites du troupeau et la programmation N+1 après instruction du cas.'],facts:[`Animal ${oop.animalId||''} · PCR positive · ${oop.date?fmtDate(oop.date):''}`],note:'Saisie hors prophylaxie : la suspension prime sur le statut historique de la campagne.'};
  }
  // Les résultats repris uniquement de l'historique sont déjà clôturés : on affiche
  // le statut final enregistré de la campagne, sans relancer le moteur « non négatif ».
  if(a?.isHistorical){
    const q=sigalQualificationDisplay(h,c)||qualificationDisplay(h,c,'qualificationAgds')||c.status||c.situation||h.currentQualification||'Campagne clôturée';
    return{priority:3,label:isIntermediateCampaign(c,h)?'Campagne clôturée - année intermédiaire':'Campagne clôturée',caseRef:'Historique de campagne - statut final enregistré',qualification:q,nextScreening:nextScreeningFromHistory(ede),actions:[],facts:[],note:'Campagne historique déjà clôturée : aucune suspension automatique n’est recalculée.'};
  }
  const p=managementProposalAuto(ede,a,treatmentOverride);
  const manual=h.nextScreeningOverride||c.nextScreeningOverride||c.prophyNext;
  if(manual)p.nextScreening=manual;else if(isAssainissement(h||c))p.nextScreening=defaultAssainissementScreening();else if(!analysisAggregate().get(String(ede))&&isIntermediateCampaign(c,h))p.nextScreening='Bovins 24-72 mois - sérologie individuelle';
  return p;
}
function historyEventHTML(c){
  const h=herdByEde(c.ede),inter=isIntermediateCampaign(c,h),screen=inter?'Année intermédiaire - aucun dépistage':campaignScreeningLabel(c,h),manual=state.analysisLots.filter(x=>x.manual&&String(x.ede)===String(c.ede)&&String(x.campaign)===String(c.campaign));
  const sum=k=>manual.reduce((a,x)=>a+num(x[k]),0),histNeg=manual.length?sum('negative'):num(c.negative),histPos=campaignIsFinalFavorable(c)?0:(manual.length?sum('positive'):num(c.positive)),histDoubt=campaignIsFinalFavorable(c)?0:(manual.length?sum('doubtful'):num(c.doubtful)),histHem=manual.length?sum('hemolyzed'):num(c.hemolyzed),histUnint=manual.length?sum('uninterpretable'):num(c.uninterpretable);
  const detail=[histNeg?`${histNeg} négatifs`:'',histPos?`${histPos} positifs`:'',histDoubt?`${histDoubt} douteux`:'',histHem?`${histHem} hémolysés`:'',histUnint?`${histUnint} ininterprétables`:''].filter(Boolean).join(' · ');
  const histTested=manual.length?sum('tested'):num(c.tested),counts=inter?'Aucun prélèvement prévu':(histTested?`${histTested} dépistés${detail?` · ${detail}`:''}`:'');
  const lots=Array.isArray(c.sampleDetails)&&c.sampleDetails.length>1?`<small>${c.sampleDetails.map(x=>`${fmtDate(x.date)} : ${num(x.tested)}`).join(' + ')} = <b>${num(c.tested)}</b></small>`:'';
  const protocolYear=c.protocolYear||'';
  return `<div class="event"><div class="event-title"><strong>${esc(c.campaign)}</strong><button class="mini-btn edit-campaign" data-campaign-id="${esc(c.id)}">Modifier</button></div><small>${esc(c.status||c.situation||(inter?'Année intermédiaire':''))}</small><p>${esc(screen)}</p>${protocolYear?`<small><b>Année protocole / ancienneté :</b> ${esc(protocolYear)}</small><br>`:''}<small>${esc(counts)}</small>${lots}</div>`;
}

function priorityScore(a){if(a?.status==='TRAITÉ')return 99;if(a?.positive>0)return 0;return 1}
function campaignEffectiveRows(){
  return state.campaigns.filter(c=>String(c.campaign)===String(state.campaign)).map(c=>({...c,analysis:effectiveAnalysisForHerd(c.ede)}));
}
function priorityList(){
  const imported=campaignEffectiveRows().map(c=>c.analysis).filter(Boolean).filter(a=>!a.isHistorical&&a.status!=='TRAITÉ');
  const byEde=new Map(imported.map(a=>[String(a.ede),a]));
  for(const h of state.herds){
    const n=activeOutOfProphyPositive(h.ede,state.campaign);
    if(n&&!byEde.has(String(h.ede)))byEde.set(String(h.ede),{ede:String(h.ede),dept:h.dept,campaign:state.campaign,tested:0,positive:1,negative:0,status:'POSITIF À TRAITER',isOutOfProphy:true,lastUpdate:n.date||'',outEvent:n});
  }
  const rows=[...byEde.values()].sort((a,b)=>priorityScore(a)-priorityScore(b)||String(a.lastUpdate||'').localeCompare(String(b.lastUpdate||'')));
  if(!rows.length)return'<div class="empty">Aucun dossier nécessitant un traitement pour cette campagne.</div>';
  return`<div class="priority-list">${rows.map(a=>{const p=managementProposal(a.ede,a);const cls='';const badge=a.isOutOfProphy?'PCR positive hors prophylaxie':(a.positive>0?`${a.positive} positif(s)`:'Résultat à valider');const meta=a.isOutOfProphy?`EDE ${esc(a.ede)} · animal ${esc(a.outEvent?.animalId||'')} · ${fmtDate(a.outEvent?.date)} · hors prophylaxie · ${esc(p.caseRef)}`:`EDE ${esc(a.ede)} · ${a.tested} dépistés · ${a.negative} négatifs · ${fmtDate(a.last)} · ${esc(p.caseRef)}`;return`<div class="priority-item ${cls}"><div class="priority-bar"></div><div class="priority-body"><div class="priority-title"><span>${esc(herdByEde(a.ede)?.name||a.ede)}</span><span class="badge red">${badge}</span></div><div class="priority-meta">${meta}</div><div class="mini">${esc(p.qualification)} · N+1 : ${esc(p.nextScreening)}</div></div><div class="priority-action"><button class="primary" data-herd="${esc(a.ede)}">Ouvrir</button></div></div>`}).join('')}</div>`;
}

function explicitFavorableLevel(c,h=null){
  const txt=norm([c?.status,c?.situation,h?.statusOverride,h?.currentQualification,h?.qualificationAgds,h?.qualificationSigal].join(' '));
  if(txt.includes('favorable b')||txt.includes('statut b')||/(^|\s)fb(\s|$)/.test(txt))return 'B';
  if(txt.includes('favorable a')||/(^|\s)fa(\s|$)/.test(txt))return 'A';
  return '';
}
function campaignIsSuspended(c){const t=norm([c?.status,c?.situation].join(' '));return t.includes('susp')||t.includes('retrait')||t.includes('perte')}
function favorableSince(ede,level){
  const hist=historyFor(ede).slice().sort((a,b)=>String(a.campaign).localeCompare(String(b.campaign)));
  let since='';
  for(const c of hist){
    if(campaignIsSuspended(c)){since='';continue}
    const l=explicitFavorableLevel(c,null);
    if(l===level){if(!since)since=c.campaign;continue}
    if(l&&l!==level){since='';continue}
    // Une année intermédiaire sans événement défavorable conserve le niveau précédent.
    if(since&&isIntermediateCampaign(c,herdByEde(ede)))continue;
    // Une campagne sans niveau explicite ne permet pas d'affirmer un début plus ancien.
    if(!l&&!isIntermediateCampaign(c,herdByEde(ede)))since='';
  }
  return since;
}
function protocolStageLabel(c,h){
  const raw=String(c?.protocolYear||protocolYearValue(c,h)||'').trim();
  if(isIntermediateCampaign(c,h))return raw?`${raw} · année intermédiaire`:'Année intermédiaire';
  if(raw)return raw;
  const q=norm(h?.qualificationAgds||h?.currentQualification||'');
  if(q==='0n'||q.includes('annee >1'))return 'Année >1';
  if(q==='0i')return 'Année >1 · intermédiaire';
  return '';
}
function guaranteePositionLabel(c,h){
  if(isAssainissement(h||c))return managementProposal(c.ede,c.analysis).qualification;
  const level=explicitFavorableLevel(c,h);
  const stage=protocolStageLabel(c,h);
  const since=level?favorableSince(c.ede,level):'';
  const fav=level?`Favorable ${level}${since?` depuis ${since}`:''}`:'';
  if(fav&&stage)return `${fav} · ${stage}`;
  return fav||stage||managementProposal(c.ede,c.analysis).qualification;
}
function campaignTrackingCounts(ede){
  const desc=state.descendants.filter(x=>String(x.ede)===String(ede));
  const intro=state.introductions.filter(x=>String(x.ede)===String(ede));
  return{descClose:desc.filter(trackingToClose).length,introClose:intro.filter(trackingToClose).length};
}
function campaignInconsistencies(c){
  const h=herdByEde(c?.ede)||{},qAgds=norm(h.qualificationAgds||h.currentQualification||''),qSigal=norm(sigalQualificationDisplay(h,c)||''),st=norm(h.statusOverride||statusForQualification(h.qualificationAgds||h.currentQualification||'',qSigal));
  const issues=[];
  if(norm(h.mode).includes('garantie')&&(qAgds==='po'||qSigal.includes('plan maitrise')))issues.push('Garantie avec qualification de plan de maîtrise');
  if((st.includes('favorable a')||st.includes('favorable b'))&&(qAgds==='s1'||qSigal.includes('susp')))issues.push('Statut favorable et qualification suspendue');
  if(st.includes('suspend')&&!(qAgds==='s1'||qSigal.includes('susp')))issues.push('Statut suspendu sans qualification de suspension');
  return issues;
}
function campaignAction(c){
  const a=c?.analysis,h=herdByEde(c?.ede),oop=activeOutOfProphyPositive(c?.ede,c?.campaign||state.campaign),trk=campaignTrackingCounts(c?.ede),issues=campaignInconsistencies(c);
  if(oop)return{key:'positive',label:'Traiter PCR hors prophylaxie',cls:'action-danger'};
  if(a&&!a.isHistorical&&a.positive>0&&a.status!=='TRAITÉ')return{key:'positive',label:`Traiter ${a.positive} positif(s)`,cls:'action-danger'};
  if(a&&!a.isHistorical&&a.status!=='TRAITÉ')return{key:'todo',label:'Valider résultats / qualification',cls:'action-warn'};
  if(issues.length)return{key:'inconsistent',label:'Vérifier cohérence',detail:issues.join(' · '),cls:'action-warn'};
  if(campaignResultReallyMissing(c))return{key:'missing',label:'Attendre résultats',cls:'action-wait'};
  if(trk.descClose||trk.introClose){const parts=[];if(trk.descClose)parts.push(`${trk.descClose} EXCME`);if(trk.introClose)parts.push(`${trk.introClose} EXCIN`);return{key:'tracking',label:`Clôture AGDS : ${parts.join(' · ')}`,cls:'action-warn'};}
  if(isIntermediateCampaign(c,h))return{key:'intermediate',label:'Rien à faire · année intermédiaire',cls:'action-ok'};
  return{key:'done',label:'Rien à faire',cls:'action-ok'};
}
function campaignKpiCounts(rows=campaignEffectiveRows()){
  const out={missing:0,todo:0,positive:0,intermediate:0,done:0,inconsistent:0,tracking:0};
  for(const c of rows){const a=campaignAction(c);if(out[a.key]!=null)out[a.key]++;}
  return out;
}
function campaignKpiHTML(rows){const k=campaignKpiCounts(rows);return`<div class="campaign-kpis"><button class="campaign-kpi" data-campaign-filter="missing"><strong>${k.missing}</strong><span>Résultats non reçus</span></button><button class="campaign-kpi" data-campaign-filter="todo"><strong>${k.todo}</strong><span>Résultats à valider</span></button><button class="campaign-kpi alert" data-campaign-filter="positive"><strong>${k.positive}</strong><span>Positifs à traiter</span></button><button class="campaign-kpi" data-campaign-filter="intermediate"><strong>${k.intermediate}</strong><span>Années intermédiaires</span></button><button class="campaign-kpi" data-campaign-filter="tracking"><strong>${k.tracking}</strong><span>Clôtures AGDS</span></button><button class="campaign-kpi" data-campaign-filter="done"><strong>${k.done}</strong><span>Sans action</span></button></div>`;}
function campaignStatus(c,a){
  const oop=activeOutOfProphyPositive(c?.ede,c?.campaign||state.campaign);
  if(oop)return '<span class="status-dot positive"></span>PCR positive hors prophylaxie · statut suspendu';
  if(a){
    if(a.isHistorical){const st=String(c?.status||a.finalCampaignStatus||'').trim();return`<span class="status-dot received"></span>Historique clôturé${st?` · ${esc(st)}`:''}`;}
    if(a.status==='TRAITÉ')return'<span class="status-dot received"></span>Traité';
    if(a.positive>0)return'<span class="status-dot positive"></span>Positif à traiter';
    return'<span class="status-dot todo"></span>Reçu - à valider';
  }
  if(isIntermediateCampaign(c))return'<span class="status-dot received"></span>Année intermédiaire - pas de dépistage';
  if(num(c?.tested)>0)return'<span class="status-dot received"></span>Résultat historique enregistré';
  return'<span class="status-dot"></span>Résultat non reçu';
}
function kpi(label,value,sub=''){return`<div class="kpi"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div><div class="sub">${esc(sub)}</div></div>`}
function herdKpi(label,value,sub,target,filter=''){return`<button type="button" class="kpi herd-kpi" data-herd-target="${esc(target)}" data-herd-filter="${esc(filter)}" title="Cliquer pour afficher les animaux correspondants"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div><div class="sub">${esc(sub)}</div></button>`}
function pie(value,total,c1='#8e2c6d',c2='#e7eaec'){const pct=total?Math.max(0,Math.min(100,value/total*100)):0;return`<div class="pie" style="background:conic-gradient(${c1} 0 ${pct}%,${c2} ${pct}% 100%)"></div>`}
function proposalReferenceTargets(p={}){
  const c=norm(p.caseRef||'');
  let nnPage=3, statusPage=6;
  if(c.includes('cas n°1')||c.includes('cas n1')) nnPage=7;
  else if(c.includes('cas n°2')||c.includes('cas n2')) nnPage=8;
  else if(c.includes('cas n°3')||c.includes('cas n3')||c.includes('cas n°4')||c.includes('cas n4')) nnPage=11;
  else if(c.includes('cas n°5')||c.includes('cas n5')) nnPage=12;
  else if(c.includes('cas n°6')||c.includes('cas n6')||c.includes('cas n°7')||c.includes('cas n7')) nnPage=13;
  else if(c.includes('douteux')||c.includes('suspect')) nnPage=6;
  else if(c.includes('clinique')) nnPage=3;
  if(c.includes('surveillance')||c.includes('maintien')) statusPage=3;
  else if(c.includes('acquisition')||c.includes('referentiel')) statusPage=6;
  return{
    nn:`/paratub-gds-32-65/gestion_non_negatifs.pdf#page=${nnPage}`,
    status:`/paratub-gds-32-65/referentiel_statut_favorable.pdf#page=${statusPage}`,
    nnPage,statusPage
  };
}
function referenceLibraryHTML(){
  return pageHead('Référentiels','Documents nationaux intégrés à l’application',``)+
  `<div class="grid ref-grid"><div class="card"><h2>Référentiel statut favorable</h2><p class="help">Version 3 · novembre 2025. Acquisition, maintien et programmation des dépistages.</p><div class="actions"><a class="primary ref-button" target="_blank" href="/paratub-gds-32-65/referentiel_statut_favorable.pdf">Ouvrir le document complet</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/referentiel_statut_favorable.pdf#page=3">Surveillance / dépistage</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/referentiel_statut_favorable.pdf#page=6">Acquisition / maintien</a></div></div><div class="card"><h2>Gestion des résultats non négatifs</h2><p class="help">Version 2 · novembre 2025. Recontrôles, PCR, LR, gestion des infectés et mouvements.</p><div class="actions"><a class="primary ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf">Ouvrir le document complet</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf#page=6">Douteux / recontrôle</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf#page=7">Cas 1 · maintien A</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf#page=8">Cas 2 · acquisition A</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf#page=11">Cas 3-4</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf#page=12">Cas 5 · introduction</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf#page=13">Cas 6-7 · mouvements</a></div></div></div><div class="card"><h2>Depuis une fiche éleveur</h2><p>Les liens affichés sous la proposition du référentiel sont désormais contextualisés : ils ouvrent directement la page correspondant au cas calculé pour le cheptel. Le PDF reste ensuite navigable normalement.</p></div>`;
}
function decisionHTML(p){const cls=p.priority===1?'high':p.priority===2?'medium':p.label.toLowerCase().includes('favorable')||p.label.toLowerCase().includes('présumé')?'good':'';const refs=proposalReferenceTargets(p);return`<div class="decision ${cls}"><h3><span class="smart-tag">Référentiel intelligent</span> ${esc(p.label)}</h3><div><b>Qualification / statut proposé :</b> ${esc(p.qualification)}</div><div><b>Suite / N+1 proposée :</b> ${esc(p.nextScreening)}</div>${p.actions?.length?`<ul>${p.actions.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}<small><b>Cas :</b> ${esc(p.caseRef)}. ${esc(p.note||'')} <a class="ref-link" target="_blank" href="${refs.nn}">Gestion non négatifs · page ${refs.nnPage}</a> · <a class="ref-link" target="_blank" href="${refs.status}">Statut favorable · page ${refs.statusPage}</a></small></div>`}

function nonNegFollowupLabel(n){
  if(n.followupStatus)return n.followupStatus;
  if(n.conclusion)return `LR / conclusion : ${n.conclusion}`;
  if(n.repeatSerology||n.pcrResult)return 'Recontrôle effectué';
  return 'Non renseigné';
}
function nonNegTableForHerd(rows){
  const ai=animalIndex();if(!rows.length)return'<div class="empty">Aucun non négatif enregistré.</div>';
  return`<div class="table-tools"><span class="help">Clique sur un en-tête pour trier ▲/▼.</span><button type="button" class="mini-btn herd-table-reset" data-table-reset="nonneg">Tout afficher</button></div><div class="table-wrap"><table class="sortable-table" data-table-kind="nonneg"><thead><tr><th>Campagne</th><th>Animal</th><th>Contexte</th><th>Résultat</th><th>Date</th><th>Cas référentiel</th><th>Recontrôle / LR</th><th>PS2</th><th>PCR</th><th>Conclusion</th><th>Réforme</th><th>Présence</th><th>Sortie</th><th data-nosort="1"></th></tr></thead><tbody>${rows.map(n=>{const a=ai.get(String(n.animalId)),e=effectiveAnimalData(n),ctx=isOutOfProphy(n)?'Hors prophylaxie':(n.resultContext||'Prophylaxie'),res=n.result||(n.pcrResult?`PCR ${n.pcrResult}`:'');return`<tr class="click-row nn-edit ${e.presence==='Présent'?'':'animal-exited-row'}" data-nn-id="${esc(n.id)}" data-presence="${e.presence==='Présent'?'present':'sorti'}" data-open="${nonNegativeOpen(n)?'1':'0'}"><td>${esc(n.campaign||'')}</td><td><strong>${esc(n.animalId)}</strong><br><small>${esc(a?.name||n.name||'')} ${a?.workNo?`(${esc(a.workNo)})`:''}</small></td><td>${esc(ctx)}</td><td>${esc(res)}</td><td data-sort-value="${esc(n.date||'')}">${fmtDate(n.date)}</td><td><select class="nn-reference-inline" data-nn-ref-id="${esc(n.id)}" title="Cas du référentiel">${referenceCaseOptions(n.referenceCase||firstIntentionForHerd(n.ede,effectiveAnalysisForHerd(n.ede),{}).caseValue||'')}</select></td><td><strong>${esc(nonNegFollowupLabel(n))}</strong></td><td>${esc(n.repeatSerology||'')}</td><td>${esc(n.pcrResult||'')}</td><td>${esc(n.conclusion||'')}</td><td>${esc(n.reformStatus||'')}</td><td data-sort-value="${e.presence==='Présent'?'0':'1'}">${esc(e.presence)}</td><td data-sort-value="${esc(e.exitDate||'')}">${fmtDate(e.exitDate)}</td><td><button class="mini-btn nn-edit" data-nn-id="${esc(n.id)}">Modifier</button></td></tr>`}).join('')}</tbody></table></div>`;
}
function dateInCampaign(value,campaign=state.campaign){
  if(!value)return false;
  const b=campaignBounds(campaign),d=String(value).slice(0,10);
  return !!(b.start&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=b.start&&d<=b.end);
}
function nonNegDetectedStats(dept=null){
  const rows=state.nonnegatives.filter(n=>{
    if(dept&&Number(n.dept)!==Number(dept))return false;
    if(n.date)return dateInCampaign(n.date);
    return String(n.campaign||'')===String(state.campaign);
  });
  const unique=new Set(rows.map(n=>`${n.ede||''}|${n.animalId||n.id||''}`));
  return{rows,count:unique.size};
}
function campaignStartYear(campaign){const m=String(campaign||'').match(/(\d{4})\s*\/\s*(\d{4})/);return m?Number(m[1]):null}
function motherAlreadyKnownNonNegative(n){
  const explicit=norm(n.motherKnownNonNegative||n.motherKnownPositive||'');
  if(['oui','yes','true','1'].includes(explicit))return true;
  const childId=String(n.animalId||'');
  // Un descendant déjà enregistré dans le suivi implique une mère déjà repérée non négative/positive.
  const dl=state.descendants.find(d=>String(d.animalId||'')===childId&&String(d.motherId||''));
  if(dl)return true;
  const ai=animalIndex(),a=ai.get(childId),motherId=String(a?.motherId||'');
  if(!motherId)return false;
  const childDate=String(n.date||'').slice(0,10),childYear=campaignStartYear(n.campaign||state.campaign);
  return state.nonnegatives.some(m=>{
    if(String(m.animalId||'')!==motherId)return false;
    const md=String(m.date||'').slice(0,10);
    if(childDate&&md&&/^\d{4}-\d{2}-\d{2}$/.test(childDate)&&/^\d{4}-\d{2}-\d{2}$/.test(md))return md<=childDate;
    const my=campaignStartYear(m.campaign);
    return my!=null&&childYear!=null&&my<childYear;
  });
}
function motherNonNegativeStats(dept=null){
  const base=nonNegDetectedStats(dept),byAnimal=new Map();
  for(const n of base.rows){const k=`${n.ede||''}|${n.animalId||n.id||''}`;if(!byAnimal.has(k))byAnimal.set(k,[]);byAnimal.get(k).push(n)}
  let count=0;for(const rows of byAnimal.values())if(rows.some(motherAlreadyKnownNonNegative))count++;
  return{count,total:byAnimal.size,pct:byAnimal.size?Math.round(count/byAnimal.size*100):0};
}
function exitCauseStats(dept=null){
  const ai=animalIndex(),map=new Map();
  const seen=new Set();
  for(const n of state.nonnegatives){
    if(dept&&Number(n.dept)!==Number(dept))continue;
    const a=ai.get(String(n.animalId)),exitDate=n.exitDate||a?.exitDate;
    if(!dateInCampaign(exitDate))continue;
    const uniq=`${n.ede||''}|${n.animalId||n.id||''}`;
    if(seen.has(uniq))continue;
    seen.add(uniq);
    let c=String(n.exitCause||a?.exitCause||'Non renseignée').trim()||'Non renseignée';
    const z=norm(c);
    if(z==='e')c='Élevage';else if(z==='b')c='Boucherie';else if(z==='m')c='Mort';else if(z==='h')c='Héritage';else if(z==='c')c='Autoconsommation';
    map.set(c,(map.get(c)||0)+1);
  }
  const order=['Élevage','Boucherie','Mort','Héritage','Autoconsommation','Non renseignée'];
  const items=[...map.entries()].sort((a,b)=>{const ia=order.indexOf(a[0]),ib=order.indexOf(b[0]);return (ia<0?99:ia)-(ib<0?99:ib)||b[1]-a[1]}).map(([label,value])=>({label,value}));
  return{items,total:items.reduce((sum,x)=>sum+x.value,0)};
}
function multiPie(items,total){if(!total)return'<div class="pie empty-pie"></div>';const colors=['#8e2c6d','#1565c0','#c62828','#f9a825','#43a047','#78909c','#6d4c41','#5c6bc0'];let acc=0;const seg=[];items.forEach((x,i)=>{const start=acc/total*100;acc+=x.value;const end=acc/total*100;seg.push(`${colors[i%colors.length]} ${start}% ${end}%`)});return`<div class="pie" style="background:conic-gradient(${seg.join(',')})"></div>`}
function exitCauseChart(dept=null){const s=exitCauseStats(dept),b=campaignBounds(),colors=['#8e2c6d','#1565c0','#c62828','#f9a825','#43a047','#78909c','#6d4c41','#5c6bc0'];return`<div class="chart-card wide-chart">${multiPie(s.items,s.total)}<div class="legend cause-legend"><b>Causes de sortie des non négatifs</b> <span class="muted">(${esc(b.label)})</span><br><strong>${s.total}</strong> bovin(s) non négatif(s) sorti(s)${dept?` - département ${dept}`:''}${s.items.length?`<div class="legend-items">${s.items.map((x,i)=>`<span><i style="background:${colors[i%colors.length]}"></i>${esc(x.label)} : <strong>${x.value}</strong> (${s.total?Math.round((x.value/s.total)*100):0} %)</span>`).join('')}</div>`:'<br><span class="muted">Aucune sortie de non négatif sur cette période.</span>'}</div></div>`}
function descendantExitCauseStats(dept=null){const ai=animalIndex(),map=new Map(),seen=new Set();for(const d of state.descendants){if(dept&&Number(d.dept)!==Number(dept))continue;const a=ai.get(String(d.animalId)),exitDate=d.exitDate||a?.exitDate;if(!dateInCampaign(exitDate))continue;const uniq=`${d.ede||''}|${d.animalId||d.id||''}`;if(seen.has(uniq))continue;seen.add(uniq);let c=String(d.exitCause||a?.exitCause||'Non renseignée').trim()||'Non renseignée';const z=norm(c);if(z==='e')c='Élevage';else if(z==='b')c='Boucherie';else if(z==='m')c='Mort';else if(z==='h')c='Héritage';else if(z==='c')c='Autoconsommation';map.set(c,(map.get(c)||0)+1)}const order=['Élevage','Boucherie','Mort','Héritage','Autoconsommation','Non renseignée'];const items=[...map.entries()].sort((a,b)=>{const ia=order.indexOf(a[0]),ib=order.indexOf(b[0]);return (ia<0?99:ia)-(ib<0?99:ib)||b[1]-a[1]}).map(([label,value])=>({label,value}));return{items,total:items.reduce((sum,x)=>sum+x.value,0)}}
function descendantExitCauseChart(dept=null){const s=descendantExitCauseStats(dept),b=campaignBounds(),colors=['#8e2c6d','#1565c0','#c62828','#f9a825','#43a047','#78909c','#6d4c41','#5c6bc0'];return`<div class="chart-card wide-chart">${multiPie(s.items,s.total)}<div class="legend cause-legend"><b>Causes de sortie des descendants de non négatifs</b> <span class="muted">(${esc(b.label)})</span><br><strong>${s.total}</strong> descendant(s) sorti(s)${dept?` - département ${dept}`:''}${s.items.length?`<div class="legend-items">${s.items.map((x,i)=>`<span><i style="background:${colors[i%colors.length]}"></i>${esc(x.label)} : <strong>${x.value}</strong> (${s.total?Math.round((x.value/s.total)*100):0} %)</span>`).join('')}</div>`:'<br><span class="muted">Aucune sortie de descendant sur cette période.</span>'}</div></div>`}
function departmentBalance(dept){const hs=state.herds.filter(h=>Number(h.dept)===Number(dept));const edeSet=new Set(hs.map(h=>String(h.ede)));const ag=analysisAggregate();const cs=state.campaigns.filter(c=>c.campaign===state.campaign&&edeSet.has(String(c.ede)));let received=0,intermediate=0,animalsTested=0,toTreat=0;for(const c of cs){const a=ag.get(String(c.ede));if(a){received++;animalsTested+=num(a.tested);if(a.status!=='TRAITÉ')toTreat++;}else if(isIntermediateCampaign(c,herdByEde(c.ede))){intermediate++;}else if(num(c.tested)>0||num(c.positive)>0||num(c.doubtful)>0){received++;animalsTested+=num(c.tested);}}
const guarantee=hs.filter(h=>norm(h.mode).includes('garantie')).length,assainissement=hs.filter(h=>norm(h.mode).includes('assain')).length,nn=nonNegDetectedStats(dept).count,mn=motherNonNegativeStats(dept);return{dept,herds:hs.length,guarantee,assainissement,received,intermediate,missing:Math.max(0,hs.length-received-intermediate),nonNegDetected:nn,nonNegKnownMother:mn.count,nonNegKnownMotherPct:mn.pct,animalsTested,toTreat}}
function balance(){const a=departmentBalance(32),b=departmentBalance(65),bounds=campaignBounds();return{campaign:state.campaign,period:bounds.label,herds:a.herds+b.herds,guarantee:a.guarantee+b.guarantee,assainissement:a.assainissement+b.assainissement,herdsTested:a.received+b.received,animalsTested:a.animalsTested+b.animalsTested,nonNegDetected:a.nonNegDetected+b.nonNegDetected,nonNegKnownMother:a.nonNegKnownMother+b.nonNegKnownMother,toTreat:a.toTreat+b.toTreat}}
function deptBalanceHTML(dept){const b=departmentBalance(dept),due=Math.max(0,b.herds-b.intermediate),bounds=campaignBounds();return`<section class="card dept-balance"><h2>Département ${dept}</h2><p class="help"><strong>Période du bilan :</strong> ${esc(bounds.label)}</p><div class="grid kpi-grid">${kpi('Engagés',b.herds,`${b.guarantee} Garantie · ${b.assainissement} Assainissement`)}${kpi('Résultats reçus',b.received,`${b.missing} en attente sur ${due} cheptels à dépister`)}${kpi('Années intermédiaires',b.intermediate,'aucun dépistage prévu cette campagne')}${kpi('Non négatifs détectés',b.nonNegDetected,`${b.nonNegKnownMother} dont la mère était déjà connue non négative (${b.nonNegKnownMotherPct} %) · ${bounds.label}`)}</div><div class="charts charts-two"><div class="chart-card">${pie(b.guarantee,b.herds)}<div class="legend"><b>Mode de suivi</b><div class="legend-items vertical"><span><i style="background:#8e2c6d"></i>Garantie : <strong>${b.guarantee}</strong></span><span><i style="background:#e7eaec"></i>Assainissement : <strong>${b.assainissement}</strong></span></div><small>Total : ${b.herds} engagés · ${esc(bounds.label)}</small></div></div><div class="chart-card">${pie(b.received,Math.max(due,1),'#43a047','#eceff1')}<div class="legend"><b>Avancement de la campagne</b><div class="legend-items vertical"><span><i style="background:#43a047"></i>Résultats reçus : <strong>${b.received}</strong></span><span><i style="background:#eceff1;border:1px solid #cfd8dc"></i>En attente : <strong>${b.missing}</strong></span></div><small>${esc(bounds.label)} · dénominateur : ${due} cheptels devant être dépistés. ${b.intermediate} année(s) intermédiaire(s) exclue(s) du ratio.</small></div></div></div><div class="charts cause-chart-row">${exitCauseChart(dept)}${descendantExitCauseChart(dept)}</div></section>`}
function balanceHTML(){const b=balance();return`<div class="stat-line"><span class="stat-pill">${b.herds} engagés</span><span class="stat-pill">${b.guarantee} Garantie</span><span class="stat-pill">${b.assainissement} Assainissement</span><span class="stat-pill">${b.herdsTested} dépistés</span><span class="stat-pill">${b.animalsTested} bovins analysés</span><span class="stat-pill">${b.nonNegDetected} non négatifs détectés</span><span class="stat-pill">${b.nonNegKnownMother} avec mère déjà non négative</span></div>`}


function enhanceSortableTables(root=document){
  const scope=root||document;
  scope.querySelectorAll('table.sortable-table').forEach(table=>{
    if(table.dataset.sortBound==='1') return;
    table.dataset.sortBound='1';
    const headers=[...table.querySelectorAll('thead th')];
    headers.forEach((th,index)=>{
      if(th.dataset.nosort==='1') return;
      th.style.cursor='pointer';
      th.addEventListener('click',()=>{
        const tbody=table.tBodies && table.tBodies[0];
        if(!tbody) return;
        const current=Number(table.dataset.sortIndex);
        const asc = current===index ? table.dataset.sortDir!=='asc' : true;
        table.dataset.sortIndex=String(index);
        table.dataset.sortDir=asc?'asc':'desc';
        headers.forEach(h=>{
          h.dataset.sortActive='0';
          const mark=h.querySelector('.sort-mark');
          if(mark) mark.remove();
        });
        th.dataset.sortActive='1';
        const mark=document.createElement('span');
        mark.className='sort-mark';
        mark.textContent=asc?' ▲':' ▼';
        th.appendChild(mark);
        const rows=[...tbody.rows];
        const valueOf=row=>{
          const cell=row.cells[index];
          if(!cell) return '';
          const raw=(cell.dataset.sortValue ?? cell.textContent ?? '').trim();
          const normalized=raw.replace(/\s+/g,' ').replace(',','.');
          const num=Number(normalized);
          if(normalized!=='' && Number.isFinite(num)) return {type:'num',value:num};
          const iso=/^\d{4}-\d{2}-\d{2}/.test(normalized)?Date.parse(normalized):NaN;
          if(Number.isFinite(iso)) return {type:'num',value:iso};
          return {type:'text',value:normalized.toLocaleLowerCase('fr-FR')};
        };
        rows.sort((a,b)=>{
          const va=valueOf(a), vb=valueOf(b);
          let cmp=0;
          if(va.type==='num' && vb.type==='num') cmp=va.value-vb.value;
          else cmp=String(va.value).localeCompare(String(vb.value),'fr',{numeric:true,sensitivity:'base'});
          return asc?cmp:-cmp;
        });
        rows.forEach(r=>tbody.appendChild(r));
      });
    });
  });
}

function bindViewLegacy(){
  $$('[data-go]').forEach(b=>b.onclick=()=>{state.view=b.dataset.go;render()});
  $$('[data-herd]').forEach(r=>r.onclick=()=>openHerd(r.dataset.herd));
  $$('.mother-desc-close').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();closeMotherDescendanceAlert(b.dataset.motherEde,b.dataset.motherId)});
  $$('.analysis-treat').forEach(b=>b.onclick=e=>{e.stopPropagation();openAnalysisValidation(b.dataset.ede)});
  $$('.analysis-edit').forEach(b=>b.onclick=e=>{e.stopPropagation();openAnalysisForm('',b.dataset.analysisId)});$$('.analysis-manual-list').forEach(b=>b.onclick=e=>{e.stopPropagation();openManualAnalysisList(b.dataset.ede,b.dataset.campaign,b.dataset.ids||'')});
  if($('#herdQ')) $('#herdQ').oninput=e=>{state.herdFilters.q=e.target.value;const rows=filteredHerds();const box=$('#herdTable');if(box){box.innerHTML=herdTable(rows);$$('[data-herd]',box).forEach(r=>r.onclick=()=>openHerd(r.dataset.herd))}const count=$('#herdCount');if(count)count.textContent=rows.length};
  if($('#herdDept')) $('#herdDept').onchange=e=>{state.herdFilters.dept=e.target.value;render()};
  if($('#herdMode')) $('#herdMode').onchange=e=>{state.herdFilters.mode=e.target.value;render()};
  if($('#campaignQ')) $('#campaignQ').oninput=applyCampaignFilters;
  if($('#campaignResult')) $('#campaignResult').onchange=applyCampaignFilters;
  $$('.campaign-kpi').forEach(b=>b.onclick=()=>{const sel=$('#campaignResult');if(sel){sel.value=b.dataset.campaignFilter||'';applyCampaignFilters();}});
  if($('#exportAgdsControl')) $('#exportAgdsControl').onclick=exportAgdsControlExcel;
  const applyAgdsControlFilter=()=>{const f=$('#agdsControlFilter')?.value||'';$$('#agdsControlBody tr').forEach(tr=>{const cat=tr.dataset.agdsCat||'',code=tr.cells?.[0]?.textContent||'';let show=true;if(f==='close')show=cat.includes('clôturer');else if(f==='verify')show=!cat.includes('clôturer');else if(f==='EXCME'||f==='EXCIN')show=code.includes(f);tr.style.display=show?'':'none'})};
  if($('#agdsControlFilter')) $('#agdsControlFilter').onchange=applyAgdsControlFilter;
  $$('.agds-control-kpi').forEach(b=>b.onclick=()=>{const sel=$('#agdsControlFilter');if(sel){sel.value=b.dataset.agdsFilter||'';applyAgdsControlFilter();}});
  if($('#progQ')) $('#progQ').oninput=applyProgrammingFilters;
  if($('#progDept')) $('#progDept').onchange=applyProgrammingFilters;
  if($('#progMode')) $('#progMode').onchange=applyProgrammingFilters;
  if($('#progCat')) $('#progCat').onchange=applyProgrammingFilters;
  $$('[data-import]').forEach(i=>i.onchange=()=>i.files[0]&&handleImport(i.dataset.import,i.files[0]));
  $$('[data-drop]').forEach(z=>{z.ondragover=e=>{e.preventDefault();z.classList.add('drag')};z.ondragleave=()=>z.classList.remove('drag');z.ondrop=e=>{e.preventDefault();z.classList.remove('drag');const f=e.dataTransfer.files[0];if(f)handleImport(z.dataset.drop,f)}});
  $$('.export-btn').forEach(b=>b.onclick=()=>runExport(b.dataset.export));
  if($('#printProgramming')) $('#printProgramming').onclick=printProgrammingSelection;
  if($('#btnImportBundled')) $('#btnImportBundled').onclick=restoreBundledHistory;
  if($('#btnAddNNForHerd')) $('#btnAddNNForHerd').onclick=()=>openNNForm(state.selectedHerd);
  $$('.nn-edit').forEach(r=>r.onclick=e=>{e.stopPropagation();openNNForm(state.selectedHerd,r.dataset.nnId)});
  if($('#btnAddDescForHerd')) $('#btnAddDescForHerd').onclick=()=>openDescForm(state.selectedHerd);
  $$('.desc-edit').forEach(r=>r.onclick=e=>{e.stopPropagation();openDescForm(state.selectedHerd,r.dataset.descId)});
  if($('#btnAddIntroForHerd')) $('#btnAddIntroForHerd').onclick=()=>openIntroForm(state.selectedHerd);
  $$('.intro-edit').forEach(r=>r.onclick=e=>{e.stopPropagation();openIntroForm(state.selectedHerd,r.dataset.introId)});
  $$('.tracking-inline').forEach(input=>input.onclick=e=>{e.stopPropagation();handleInlineTrackingToggle(input)});
  enhanceSortableTables($('#app')||document);
  $$('.herd-kpi').forEach(b=>b.onclick=()=>applyHerdTableFilter(b.dataset.herdTarget,b.dataset.herdFilter||''));
  $$('.herd-table-reset').forEach(b=>b.onclick=e=>{e.stopPropagation();applyHerdTableFilter(b.dataset.tableReset,'');});
  if($('#exportFullExcel')) $('#exportFullExcel').onclick=exportFullExcel;
  if($('#btnHerdAssistant')) $('#btnHerdAssistant').onclick=()=>openTreatment(state.selectedHerd);
  if($('#btnEditHerd')) $('#btnEditHerd').onclick=()=>openHerdEdit(state.selectedHerd);$$('[data-edit-reimbursement]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();openReimbursementForm(b.dataset.editReimbursement||state.selectedHerd)});
  if($('#btnAddStatusEvent')) $('#btnAddStatusEvent').onclick=()=>openStatusEventForm(state.selectedHerd,-1);
  $$('.edit-status-event').forEach(b=>b.onclick=()=>openStatusEventForm(state.selectedHerd,Number(b.dataset.idx)));
  if($('#btnAddAnalysisForHerd')) $('#btnAddAnalysisForHerd').onclick=()=>openAnalysisForm(state.selectedHerd);if($('#btnImportedAnalysisLotsV1112'))$('#btnImportedAnalysisLotsV1112').onclick=()=>openImportedAnalysisLots_v1112(state.selectedHerd,state.campaign);
  $$('.edit-campaign').forEach(b=>b.onclick=e=>{e.stopPropagation();openCampaignEdit(b.dataset.campaignId)});
  if($('#backToHerds')) $('#backToHerds').onclick=()=>{state.view='herds';render()};
  if($('#saveCampaign')) $('#saveCampaign').onclick=async()=>{await changeActiveCampaign($('#settingCampaign').value.trim())};
  if($('#addQualification')) $('#addQualification').onclick=()=>openQualificationForm();
  $$('.edit-qualification').forEach(b=>b.onclick=()=>openQualificationForm(b.dataset.qid));
  if($('#addVeterinarian')) $('#addVeterinarian').onclick=()=>openVeterinarianForm();
  $$('.edit-veterinarian').forEach(b=>b.onclick=()=>openVeterinarianForm(b.dataset.vid));
  if($('#saveSupabase')) $('#saveSupabase').onclick=async()=>{await setMeta('supabaseUrl',$('#sbUrl').value.trim().replace(/\/$/,''));await setMeta('supabaseKey',$('#sbKey').value.trim());toast('Paramètres Supabase enregistrés')};
  if($('#pushSupabase')) $('#pushSupabase').onclick=pushSupabase;
  if($('#pullSupabase')) $('#pullSupabase').onclick=pullSupabase;
  if($('#loginSupabase')) $('#loginSupabase').onclick=loginSupabase;
    if($('#usersAdminLogin')) $('#usersAdminLogin').onclick=async()=>{
    try{
      const email=$('#usersAdminEmail')?.value.trim()||'';
      const password=$('#usersAdminPassword')?.value||'';
      if(!email||!password)return toast('E-mail et mot de passe obligatoires');
      const d=await authRequest('token?grant_type=password',{email,password});
      state.auth.accessToken=d.access_token;state.auth.refreshToken=d.refresh_token;state.auth.user=d.user;saveAuthLocal();
      await loadProfile();
      if(state.auth.profile?.active===false)throw new Error('Compte désactivé');
      render();
      toast(isAdmin()?'Connexion administrateur réussie':'Connexion réussie, mais ce compte n’est pas Administrateur');
    }catch(e){console.error(e);toast('Connexion : '+(e.message||e));}
  };
  if($('#usersLogout')) $('#usersLogout').onclick=logoutSupabase;
  if($('#createCloudUser')) $('#createCloudUser').onclick=adminCreateCloudUser;
  if($('#refreshCloudUsers')) $('#refreshCloudUsers').onclick=loadCloudUsers;
  if($('#logoutSupabase')) $('#logoutSupabase').onclick=logoutSupabase;
  if(isAdmin()&&$('#cloudUsers')) loadCloudUsers();
  if($('#restoreJsonBtn')) $('#restoreJsonBtn').onclick=()=>$('#restoreJsonInput').click();
  if($('#restoreJsonInput')) $('#restoreJsonInput').onchange=e=>restoreBackup(e.target.files[0]);
  if($('#resetDbBtn')) $('#resetDbBtn').onclick=resetDb;
  enhanceExtraViewUI();
}

function nextCampaignStartDate(){
  const nc=nextCampaign(); const m=String(nc||'').match(/^(\d{4})\/(\d{4})$/); return m?`${m[1]}-07-01`:'';
}
function monthsOldAt(birthDate,refDate){
  if(!birthDate||!refDate)return null; const b=new Date(String(birthDate).slice(0,10)+'T00:00:00'),r=new Date(String(refDate).slice(0,10)+'T00:00:00');
  if(isNaN(b)||isNaN(r))return null; let months=(r.getFullYear()-b.getFullYear())*12+(r.getMonth()-b.getMonth()); if(r.getDate()<b.getDate())months--; return months;
}
function programmedAnimalCount(row){
  if(!row)return 0; const txt=norm([row.category,row.programming].join(' ')),ref=nextCampaignStartDate();
  if(txt.includes('intermediaire')||txt.includes('aucun depistage')||txt.includes('pas de depistage'))return 0;
  const herdAnimals=state.animals.filter(a=>String(a.ede)===String(row.ede)&&(!a.exitDate||String(a.exitDate).slice(0,10)>=ref));
  if(txt.includes('24-72')||txt.includes('24 a 72'))return herdAnimals.filter(a=>{const m=monthsOldAt(a.birthDate,ref);return m!=null&&m>=24&&m<=72}).length;
  if(txt.includes('>24')||txt.includes('≥24')||txt.includes('>=24')||txt.includes('24 mois'))return herdAnimals.filter(a=>{const m=monthsOldAt(a.birthDate,ref);return m!=null&&m>=24}).length;
  return 0;
}
function programmingDetailedRows(rows=filteredProgrammingRows()){
  return rows.map(r=>({Département:r.dept,EDE:r.ede,Éleveur:r.name,Mode:r.mode,'Statut actuel':r.currentStatus,'Campagne préparée':nextCampaign(),Catégorie:r.category,Programmation:r.programming,'Bovins programmés estimés':programmedAnimalCount(r),'>40 animaux':programmedAnimalCount(r)>40?'Oui':'Non',Source:r.source}));
}
function exportProgrammingExcel(){
  const rows=programmingDetailedRows(); if(!window.XLSX)return toast('Bibliothèque Excel indisponible.');
  const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows.length?rows:[{Info:'Aucune ligne selon les filtres'}]); XLSX.utils.book_append_sheet(wb,ws,'PROGRAMMATION_N+1');
  XLSX.writeFile(wb,`PTB_Programmation_N+1_${nextCampaign().replace('/','-')}.xlsx`); toast('Excel complet de programmation créé');
}
function exportProgrammingEdeCsv(){
  const rows=filteredProgrammingRows().map(r=>({'N° cheptel':String(r.ede||'')}));
  download(`PTB_Programmation_N+1_EDE_${nextCampaign().replace('/','-')}.csv`,toCSV(rows,['N° cheptel']),'text/csv;charset=utf-8'); toast('CSV N° cheptel créé');
}
function agdsHerdSelection(type){
  let rows=[...state.herds];
  if(type==='all32')rows=rows.filter(h=>Number(h.dept)===32);
  else if(type==='all65')rows=rows.filter(h=>Number(h.dept)===65);
  else if(type==='engages'){}
  else if(type==='garantie32')rows=rows.filter(h=>Number(h.dept)===32&&norm(h.mode).includes('garantie'));
  else if(type==='garantie65')rows=rows.filter(h=>Number(h.dept)===65&&norm(h.mode).includes('garantie'));
  else if(type==='ass32')rows=rows.filter(h=>Number(h.dept)===32&&norm(h.mode).includes('assain'));
  else if(type==='ass65')rows=rows.filter(h=>Number(h.dept)===65&&norm(h.mode).includes('assain'));
  const seen=new Set(); return rows.filter(h=>{const e=String(h.ede||'');if(!e||seen.has(e))return false;seen.add(e);return true});
}
function exportAgdsEdeCsv(type){
  const rows=agdsHerdSelection(type).map(h=>({'N° cheptel':String(h.ede||'')}));
  download(`PTB_AGDS_${type}_EDE_${today()}.csv`,toCSV(rows,['N° cheptel']),'text/csv;charset=utf-8'); toast(`${rows.length} n° de cheptel exporté(s)`);
}
function enhanceProgrammingUI(){
  if(state.view!=='programming')return;
  const table=$('#programmingTable'); if(!table)return;
  const rows=filteredProgrammingRows(),over=rows.filter(r=>programmedAnimalCount(r)>40);
  let panel=$('#programmingExtraTools');
  if(!panel){panel=document.createElement('div');panel.id='programmingExtraTools';panel.className='card programming-extra-tools';table.parentElement?.insertBefore(panel,table);}
  panel.innerHTML=`<div class="page-head"><div><h2>Exports & charge de dépistage</h2><p class="help">Le nombre estimé est calculé à partir des bovins présents et de leur âge au 1er juillet ${esc(nextCampaign().split('/')[0]||'')}.</p></div></div><div class="stat-line"><span class="stat-pill over40-pill"><strong>${over.length}</strong> cheptel(s) &gt;40 animaux</span></div><div class="actions"><button class="primary" id="progExcelFull">Excel complet (sélection)</button><button class="ghost" id="progCsvFull">CSV complet (sélection)</button><button class="ghost" id="progCsvEde">CSV N° cheptel uniquement</button></div>`;
  $('#progExcelFull').onclick=exportProgrammingExcel; $('#progCsvFull').onclick=()=>runExport('nextProgramming'); $('#progCsvEde').onclick=exportProgrammingEdeCsv;
  $$('tbody tr',table).forEach(tr=>{const ede=tr.dataset.herd||tr.cells?.[0]?.textContent?.trim()||'';const r=rows.find(x=>String(x.ede)===String(ede));if(!r)return;const n=programmedAnimalCount(r);tr.classList.toggle('programming-over40',n>40);if(n>40){const cell=tr.cells?.[tr.cells.length-1];if(cell&&!cell.querySelector('.over40-badge'))cell.insertAdjacentHTML('beforeend',` <span class="over40-badge" title="Dépistage estimé : ${n} bovins">${n} bovins &gt;40</span>`);}});
}
function enhanceExportsUI(){
  if(state.view!=='exports'||$('#agdsEdeExports'))return; const app=$('#app'); if(!app)return;
  const card=document.createElement('section'); card.id='agdsEdeExports'; card.className='card'; card.innerHTML=`<h2>Exports AGDS — N° cheptel uniquement</h2><p class="help">CSV minimalistes avec une seule colonne « N° cheptel », pour tester les imports dans AGDS.</p><div class="actions export-grid"><button class="ghost agds-ede-btn" data-agds-ede="garantie32">Garantie 32</button><button class="ghost agds-ede-btn" data-agds-ede="garantie65">Garantie 65</button><button class="ghost agds-ede-btn" data-agds-ede="ass32">Assainissement 32</button><button class="ghost agds-ede-btn" data-agds-ede="ass65">Assainissement 65</button><button class="primary agds-ede-btn" data-agds-ede="all32">Tous les cheptels 32</button><button class="primary agds-ede-btn" data-agds-ede="all65">Tous les cheptels 65</button></div>`; app.appendChild(card); $$('.agds-ede-btn',card).forEach(b=>b.onclick=()=>exportAgdsEdeCsv(b.dataset.agdsEde));
}
function enhanceExtraViewUI(){enhanceProgrammingUI();enhanceExportsUI();}


function filteredHerds(){const f=state.herdFilters;return state.herds.filter(h=>{const hay=norm([h.ede,h.name,h.commune,h.vet,h.mode,h.currentQualification,h.qualificationAgds,h.qualificationSigalCurrent].join(' '));return(!f.q||hay.includes(norm(f.q)))&&(!f.dept||String(h.dept)===f.dept)&&(!f.mode||norm(h.mode).includes(norm(f.mode)))})}
function herdTable(rows){if(!rows.length)return'<div class="empty">Aucun cheptel.</div>';return`<div class="table-wrap"><table><thead><tr><th>Dépt</th><th>EDE</th><th>Éleveur</th><th>Commune</th><th>Mode</th><th>Qualification actuelle</th><th>Vétérinaire</th><th>Dernière MAJ</th></tr></thead><tbody>${rows.map(h=>{const c=currentCampaignRecord(h.ede)||{};const q=sigalQualificationDisplay(h,c)||qualificationDisplay(h,c,'qualificationAgds')||h.currentQualification||h.qualification||'';return`<tr class="click-row" data-herd="${esc(h.ede)}"><td>${esc(h.dept)}</td><td><strong>${esc(h.ede)}</strong></td><td>${esc(h.name)}</td><td>${esc(h.commune||'')}</td><td>${badgeMode(h.mode)}</td><td>${esc(q)}</td><td>${esc(h.vet||'')}</td><td>${esc(herdLastUpdateLabel(h))}</td></tr>`}).join('')}</tbody></table></div>`}
function nextProgrammingInfo(h){
  const c=currentCampaignRecord(h.ede)||{};
  const explicit=h.nextScreeningOverride||c.nextScreeningOverride||c.prophyNext||'';
  const a=effectiveAnalysisForHerd(h.ede);
  const proposal=managementProposal(h.ede,a);
  let text=String(explicit||(isAssainissement(h)?defaultAssainissementScreening():proposal.nextScreening)||'').trim();
  let source=explicit?'Programmation enregistrée':(isAssainissement(h)?'Règle Assainissement':'Proposition automatique');
  const n=norm(text);let category='À vérifier';
  if(n.includes('24-72')||n.includes('24 a 72')||n.includes('24 à 72'))category='24-72 mois';
  else if(n.includes('intermediaire')||n.includes('aucun depistage')||n.includes('pas de depistage')||n.includes('sans depistage'))category='Année intermédiaire';
  else if(n.includes('>24')||n.includes('≥ 24')||n.includes('>=24')||(n.includes('tous bovins')&&n.includes('24 mois')))category='>24 mois';
  if(!text){text='Programmation non renseignée';source='À compléter'}
  return{ede:String(h.ede),dept:h.dept,name:h.name||'',mode:h.mode||'',currentStatus:sigalQualificationDisplay(h,c)||qualificationDisplay(h,c,'qualificationAgds')||c.status||'',category,programming:text,source};
}
function nextProgrammingRows(){return state.herds.map(nextProgrammingInfo).sort((a,b)=>Number(a.dept)-Number(b.dept)||a.category.localeCompare(b.category)||a.name.localeCompare(b.name))}
function filteredProgrammingRows(){const dept=$('#progDept')?.value||'',cat=$('#progCat')?.value||'',mode=$('#progMode')?.value||'',q=norm($('#progQ')?.value||'');return nextProgrammingRows().filter(r=>(!dept||String(r.dept)===dept)&&(!cat||r.category===cat)&&(!mode||norm(r.mode).includes(norm(mode)))&&(!q||norm([r.ede,r.name,r.currentStatus,r.programming].join(' ')).includes(q)))}
function programmingTableHTML(rows){if(!rows.length)return'<div class="empty">Aucun cheptel dans cette catégorie.</div>';return`<div class="table-wrap"><table><thead><tr><th>Dépt</th><th>EDE</th><th>Éleveur</th><th>Mode</th><th>Statut actuel</th><th>Programmation ${esc(nextCampaign())}</th><th>Source</th></tr></thead><tbody>${rows.map(r=>`<tr class="click-row" data-herd="${esc(r.ede)}"><td>${esc(r.dept)}</td><td><strong>${esc(r.ede)}</strong></td><td>${esc(r.name)}</td><td>${badgeMode(r.mode)}</td><td>${esc(r.currentStatus)}</td><td><strong>${esc(r.category)}</strong><br><small>${esc(r.programming)}</small></td><td>${esc(r.source)}</td></tr>`).join('')}</tbody></table></div>`}
function programmingViewHTML(){const all=nextProgrammingRows(),counts={inter:all.filter(r=>r.category==='Année intermédiaire').length,gt24:all.filter(r=>r.category==='>24 mois').length,r2472:all.filter(r=>r.category==='24-72 mois').length,check:all.filter(r=>r.category==='À vérifier').length},rows=filteredProgrammingRows();return pageHead('Programmation N+1',`Préparation de la campagne ${esc(nextCampaign())} à partir de ${esc(state.campaign)}`)+`<div class="grid kpi-grid">${kpi('Années intermédiaires',counts.inter,'aucun dépistage programmé')}${kpi('Dépistage >24 mois',counts.gt24,'tous les bovins concernés')}${kpi('Dépistage 24-72 mois',counts.r2472,'maintien / programmation ciblée')}${kpi('À vérifier',counts.check,'programmation non suffisamment explicite')}</div><div class="card"><div class="toolbar"><input id="progQ" type="search" placeholder="EDE, éleveur, statut, programmation…"><select id="progDept"><option value="">32 + 65</option><option value="32">32</option><option value="65">65</option></select><select id="progMode"><option value="">Garantie + Assainissement</option><option>Garantie</option><option>Assainissement</option></select><select id="progCat"><option value="">Toutes les programmations</option><option>Année intermédiaire</option><option>&gt;24 mois</option><option>24-72 mois</option><option>À vérifier</option></select></div><p class="help">Les programmations enregistrées dans l'historique sont prioritaires. À défaut, l'application affiche une proposition automatique.</p><div id="programmingTable">${programmingTableHTML(rows)}</div></div>`}

function roleLabel(role){return role==='admin'?'Administrateur':role==='write'?'Consultation + écriture':'Consultation'}
function usersRightsHTML(){
  const logged=cloudLoggedIn(), role=state.auth.profile?.role||'';
  const configured=!!(state.meta.supabaseUrl&&state.meta.supabaseKey);
  const loginCard=!logged?`<div class="card"><h2>Connexion administrateur</h2>
    ${configured?'<p class="help">Connecte-toi ici avec TON compte administrateur. Une fois connectée, le formulaire « Créer un collègue » apparaît directement sur cette page.</p>':'<div class="notice">Supabase n’est pas encore configuré. Renseigne une fois l’URL et la clé publique dans Paramètres, puis reviens ici pour gérer les collègues.</div>'}
    ${configured?`<div class="form-grid auth-box"><div class="field"><label>E-mail administrateur</label><input id="usersAdminEmail" type="email" autocomplete="username"></div><div class="field"><label>Mot de passe</label><input id="usersAdminPassword" type="password" autocomplete="current-password"></div></div><div class="actions"><button class="primary" id="usersAdminLogin">Se connecter comme administrateur</button></div>`:`<div class="actions"><button class="ghost" data-go="settings">Configurer Supabase</button></div>`}
  </div>`:'';
  const adminCreate=logged&&isAdmin()?`<div class="card"><h2>Créer un collègue</h2><p class="help">C’est toi qui crées les accès. Le collègue ne s’inscrit pas lui-même.</p><div class="form-grid"><div class="field"><label>E-mail / identifiant de connexion</label><input id="newUserEmail" type="email" placeholder="prenom.nom@..."></div><div class="field"><label>Mot de passe initial</label><input id="newUserPassword" type="password" minlength="6" placeholder="6 caractères minimum"></div><div class="field"><label>Rôle</label><select id="newUserRole"><option value="read">Consultation</option><option value="write">Consultation + écriture</option><option value="admin">Administrateur</option></select></div><div class="field"><label>&nbsp;</label><button class="primary" id="createCloudUser">Créer le collègue</button></div></div><p class="help">Le mot de passe n’est pas conservé dans Paratu. Le rôle pourra être changé ensuite et l’accès pourra être désactivé.</p></div>`:'';
  return pageHead('Utilisateurs & droits','Créer les collègues et gérer leurs accès à Paratu')+
  `<div class="grid split"><div class="card"><h2>Rôles disponibles</h2><div class="role-cards"><div class="role-card"><h3>Consultation</h3><p>Lecture des fiches, campagnes, suivis, exports et bilans. Aucune saisie ni modification.</p></div><div class="role-card"><h3>Consultation + écriture</h3><p>Consultation + saisie et modification des fiches, analyses, suivis, imports et remboursements.</p></div><div class="role-card"><h3>Administrateur</h3><p>Tous les droits + création des collègues et gestion de leurs rôles.</p></div></div></div><div class="card"><h2>Mon accès</h2>${logged?`<p><b>${esc(state.auth.user?.email||'')}</b></p><p>Rôle actuel : <span class="badge">${esc(roleLabel(role))}</span></p><div class="actions"><button class="ghost" id="usersLogout">Se déconnecter</button></div>${role==='read'?'<div class="notice">Compte en consultation : les modifications sont bloquées.</div>':''}${!isAdmin()?'<div class="notice">Ce compte n’est pas Administrateur. La création et la gestion des collègues sont donc masquées.</div>':''}`:'<p class="help">Aucune session administrateur ouverte.</p>'}</div></div>`+
  loginCard+adminCreate+
  (logged&&isAdmin()?`<div class="card"><div class="page-head"><div><h2>Collègues et droits</h2><p>Tu peux modifier le rôle ou désactiver un accès à tout moment.</p></div><button class="ghost" id="refreshCloudUsers">Actualiser</button></div><div id="cloudUsers">Chargement…</div></div>`:`${logged?'<div class="card"><h2>Gestion des collègues</h2><p class="help">La création des comptes et la gestion des rôles sont réservées au rôle Administrateur.</p></div>':''}`);
}

const views={
 references(){return referenceLibraryHTML()},
 programming(){return programmingViewHTML()},
 todo(){const all=campaignEffectiveRows().map(c=>c.analysis).filter(Boolean),oopEdes=new Set(state.herds.filter(h=>activeOutOfProphyPositive(h.ede,state.campaign)).map(h=>String(h.ede))),importOpen=new Set(all.filter(x=>!x.isHistorical&&x.status!=='TRAITÉ').map(x=>String(x.ede))),pos=new Set([...all.filter(x=>!x.isHistorical&&x.positive>0&&x.status!=='TRAITÉ').map(x=>String(x.ede)),...oopEdes]).size,todo=new Set([...importOpen,...oopEdes]).size,treated=all.filter(x=>x.isHistorical||x.status==='TRAITÉ').length;const histOnly=all.filter(x=>x.isHistorical).length;return pageHead('À traiter',`Priorités - campagne ${esc(state.campaign)}`,`<button class="primary" data-go="imports">Importer des résultats</button>`)+`<div class="grid kpi-grid">${kpi('Résultats reçus',all.length,`${engagedHerds().length} engagés`)}${kpi('À traiter',todo,'dossiers ouverts')}${kpi('Positifs à traiter',pos,'résultats importés non clôturés')}${kpi('Traités / clôturés',treated,'validés ou repris de l’historique')}</div>${histOnly&&state.analysisLots.filter(x=>x.campaign===state.campaign).length===0?`<div class="card"><div class="help"><b>Information :</b> ${histOnly} résultat(s) sont actuellement lus depuis l’historique de campagne. Ils sont considérés comme déjà clôturés et ne rouvrent pas la file de traitement.</div></div>`:''}${motherDescendanceAlertsHTML()}<div class="card"><h2>File de traitement</h2><p class="help">Seuls les résultats importés qui nécessitent encore une validation apparaissent ici. Les résultats historiques déjà enregistrés restent visibles dans les fiches et la campagne, mais ne sont pas remis à traiter.</p>${priorityList()}</div>`},
 campaigns(){const merged=campaignEffectiveRows();return pageHead('Campagne',`Suivi de tous les engagés - ${esc(state.campaign)}`,`<button class="primary" data-go="imports">Importer</button>`)+campaignKpiHTML(merged)+`<div class="toolbar"><input id="campaignQ" type="search" placeholder="EDE, éleveur, mode, statut…"><select id="campaignResult"><option value="">Tous</option><option value="missing">Résultat non reçu</option><option value="received">Résultat reçu</option><option value="positive">Positif</option><option value="todo">À traiter</option><option value="intermediate">Année intermédiaire</option><option value="tracking">Clôture AGDS</option><option value="inconsistent">Incohérence</option><option value="done">Sans action</option></select></div><div id="campaignTable">${campaignTableHTML(merged)}</div>`},
 herds(){const f=state.herdFilters,rows=filteredHerds();return pageHead('Éleveurs',`<span id="herdCount">${rows.length}</span> cheptel(s)`,``)+`<div class="toolbar"><input id="herdQ" type="search" inputmode="numeric" autocomplete="off" placeholder="EDE complet, nom, commune, vétérinaire…" value="${esc(f.q)}"><select id="herdDept"><option value="">32 + 65</option><option ${f.dept==='32'?'selected':''}>32</option><option ${f.dept==='65'?'selected':''}>65</option></select><select id="herdMode"><option value="">Garantie + Assainissement</option><option ${f.mode==='Garantie'?'selected':''}>Garantie</option><option ${f.mode==='Assainissement'?'selected':''}>Assainissement</option></select></div><div id="herdTable">${herdTable(rows)}</div>`},
 herdDetail(){return herdDetailHTML(state.selectedHerd)},
 agdsControl(){const rows=agdsControlRows(),close=rows.filter(r=>r.category.includes('clôturer')),verify=rows.filter(r=>!r.category.includes('clôturer')),excm=rows.filter(r=>r.code==='EXCME'),excin=rows.filter(r=>r.code==='EXCIN');const body=rows.slice(0,500).map(r=>`<tr data-agds-cat="${esc(r.category)}"><td><b>${esc(r.code)}</b></td><td data-sort-value="${esc(digits(r.ede||''))}">${esc(r.ede)}</td><td>${esc(r.herdName)}</td><td data-sort-value="${esc(digits(r.animalId||''))}"><strong>${esc(r.animalId)}</strong></td><td>${r.code==='EXCIN'?fmtDate(r.entryDate):esc(r.motherId||'')}</td><td>${fmtDate(r.exitDate)}</td><td>${esc(r.result||'')}</td><td>${r.agdsKnown?'☑ Oui':'☐ Non'}</td><td><span class="tracking-status ${r.category.includes('clôturer')?'warn':''}">${esc(r.category)}</span>${r.evidence?`<div class="help">${esc(r.evidence)}</div>`:''}</td><td class="help">${esc(r.paratuAfter)}</td></tr>`).join('');return pageHead('Contrôle AGDS','Suivis ouverts dans Paratu à vérifier / clôturer dans AGDS',`<button class="primary" id="exportAgdsControl">Exporter la liste Excel</button>`)+`<div class="notice"><b>Fonctionnement dans l’autre sens :</b> cette page part de ce qui est encore ouvert dans Paratu. Tu exportes la liste pour travailler dans AGDS. Après tes vérifications / clôtures, tu réimportes les exports descendants ou introductions dans <b>Imports</b> : le rapprochement te dira précisément ce qu’il met à jour dans Paratu.</div><div class="grid kpi-grid"><button class="campaign-kpi agds-control-kpi" data-agds-filter=""><span>Tous ouverts</span><strong>${rows.length}</strong></button><button class="campaign-kpi agds-control-kpi" data-agds-filter="close"><span>À clôturer AGDS</span><strong>${close.length}</strong></button><button class="campaign-kpi agds-control-kpi" data-agds-filter="verify"><span>À vérifier AGDS</span><strong>${verify.length}</strong></button><button class="campaign-kpi agds-control-kpi" data-agds-filter="EXCME"><span>EXCME ouverts</span><strong>${excm.length}</strong></button><button class="campaign-kpi agds-control-kpi" data-agds-filter="EXCIN"><span>EXCIN ouverts</span><strong>${excin.length}</strong></button></div><div class="card"><div class="page-head"><div><h2>Liste de travail</h2><p><b>À clôturer</b> = Paratu connaît déjà une sortie ou un contrôle favorable. <b>À vérifier</b> = suivi encore ouvert, sans élément suffisant pour conclure.</p></div><select id="agdsControlFilter"><option value="">Tous</option><option value="close">À clôturer</option><option value="verify">À vérifier</option><option value="EXCME">EXCME</option><option value="EXCIN">EXCIN</option></select></div><div class="table-wrap"><table class="sortable-table" data-table-kind="agds-work"><thead><tr><th>Événement</th><th>N° cheptel (EDE)</th><th>Éleveur</th><th>N° bovin</th><th>Intro / mère</th><th>Sortie connue</th><th>Contrôle</th><th>Événement connu</th><th>Action AGDS</th><th>Ce que Paratu fera au retour</th></tr></thead><tbody id="agdsControlBody">${body||'<tr><td colspan="10">Aucun suivi ouvert.</td></tr>'}</tbody></table></div>${rows.length>500?`<p class="help">${rows.length-500} ligne(s) supplémentaires sont incluses dans l’export Excel.</p>`:''}</div>`},
 imports(){const hc=state.meta.historyCounts||{};return pageHead('Imports','Les fichiers bruts sont reconnus directement',`<button class="primary" id="btnImportBundled">Restaurer l’historique initial complet</button>`)+`<div class="card"><h3>Historique intégré à l’application</h3><p class="help">Aucun fichier Excel à sélectionner : la base historique est déjà embarquée. ${hc.herds||193} engagés historiques + ${Math.max(0,state.herds.length-engagedHerds().length)} fiche(s) hors engagement · ${hc.campaigns||1959} campagnes · ${hc.nonnegatives||2165} non négatifs · ${hc.descendants||1004} descendants · ${hc.introductions||1414} introductions.</p><p><b>Données actuellement chargées :</b> ${state.herds.length} éleveurs · ${state.campaigns.length} campagnes · ${state.animals.length} bovins.</p><p class="help">Si ces compteurs sont à 0, cliquer une fois sur « Restaurer l’historique initial complet ».</p></div><div class="card"><h3>Base cheptels / vétérinaires — imports BO2</h3><p class="help">Importer régulièrement la BO2 du 32 et celle du 65. Paratu met à jour la base cheptels utilisée pour créer de nouvelles fiches et actualise automatiquement les fiches existantes lorsque le nom, la commune, les coordonnées ou le vétérinaire ont changé. Chaque changement est tracé sur la fiche.</p><div class="grid split"><div>${importCard('bo232','BO2 32','Met à jour la base des cheptels du Gers et les vétérinaires des fiches existantes.','.csv,.xlsx,.xls')}</div><div>${importCard('bo265','BO2 65','Met à jour la base des cheptels des Hautes-Pyrénées et les vétérinaires des fiches existantes.','.csv,.xlsx,.xls')}</div></div></div><div class="grid split"><div>${importCard('animals32','Animaux 32','Export bovins brut du 32. Met à jour présence, sorties, mères et descendants.','.csv')}${importCard('animals65','Animaux 65','Export bovins brut du 65.','.csv')}</div><div>${importCard('ctrlProphy32','Contrôle prophylaxie PTB 32','Export AGDS « Contrôle prophylaxie PTB » : fichier principal pour la campagne, les effectifs, le taux de réalisation et la qualification.','.csv')}${importCard('ctrlProphy65','Contrôle prophylaxie PTB 65','Export AGDS « Contrôle prophylaxie PTB » : fichier principal pour la campagne, les effectifs, le taux de réalisation et la qualification.','.csv')}${importCard('analysis32','Analyses exploitation 32','Export AGDS « analyses exploitation » allégé : détail complémentaire des lots d’analyses.','.csv')}${importCard('analysis65','Analyses exploitation 65','Export AGDS « analyses exploitation » allégé : détail complémentaire des lots d’analyses.','.csv')}${importCard('trackingDesc','Suivi descendants','Complète les fiches et rapproche les descendants déjà connus / à clôturer.','.csv,.xlsx,.xls')}${importCard('trackingIntro','Suivi introductions','Rapproche sur bovin + EDE + date d’introduction.','.csv,.xlsx,.xls')}<div class="card"><h3>Après import</h3><p class="help">La file « À traiter » est reconstruite automatiquement. Pour la campagne, utiliser en priorité l’export AGDS « Contrôle prophylaxie PTB ». L’export « analyses exploitation » est un fichier allégé complémentaire. Les numéros individuels des non négatifs restent saisis dans la fiche éleveur.</p></div></div></div>`},
 exports(){return pageHead('Exports','Listes d’engagés et de bovins')+`<div class="grid split"><div class="card"><h2>Engagés</h2><div class="actions"><button class="primary export-btn" data-export="engages">Tous les engagés</button><button class="ghost export-btn" data-export="garantie">Garantie</button><button class="ghost export-btn" data-export="ass">Assainissement</button><button class="ghost export-btn" data-export="garantie32">Garantie 32</button><button class="ghost export-btn" data-export="garantie65">Garantie 65</button><button class="ghost export-btn" data-export="ass32">Assainissement 32</button><button class="ghost export-btn" data-export="ass65">Assainissement 65</button></div></div><div class="card"><h2>Bovins</h2><div class="actions"><button class="primary export-btn" data-export="animalsPresent">Bovins présents des engagés</button><button class="ghost export-btn" data-export="animalsAll">Tous bovins chargés</button><button class="ghost export-btn" data-export="nonnegpresent">Non négatifs présents</button><button class="ghost export-btn" data-export="descendants">Descendants</button><button class="ghost export-btn" data-export="introducedAnimals">Bovins introduits</button></div></div></div><div class="card"><h2>Suivi campagne</h2><div class="actions"><button class="ghost export-btn" data-export="positifs">Cheptels positifs</button><button class="ghost export-btn" data-export="campaignFollowup">Suivi de tous les engagés</button><button class="ghost export-btn" data-export="introductions">Introductions</button></div></div><div class="card"><h2>Sauvegarde complète Excel</h2><p class="help">Recrée un classeur complet avec les éleveurs, toutes les campagnes, non négatifs, descendants, introductions, animaux, analyses et décisions de traitement. Ce fichier peut servir d’archive ou de base de reprise.</p><button class="primary" id="exportFullExcel">Exporter toute la base en Excel</button></div>`},
 balance(){const b=campaignBounds();return pageHead('Bilan & récap',`Campagne ${esc(state.campaign)} · ${esc(b.label)}`,`<button class="primary export-btn" data-export="bilan">Exporter le bilan CSV</button>`)+`<div class="card period-banner"><strong>Période de référence :</strong> ${esc(b.label)}. Tous les indicateurs, compteurs et graphiques ci-dessous sont bornés sur cette période.</div>`+deptBalanceHTML(32)+deptBalanceHTML(65)+`<div class="card"><h2>Référentiels intégrés</h2><p class="help">Les indicateurs utilisent les résultats importés et, à défaut, les résultats historiques enregistrés pour la campagne active. La période d’une campagne va toujours du 1er juillet au 30 juin.</p></div>`},
 users(){return usersRightsHTML()},
 settings(){const prof=state.auth.profile,logged=cloudLoggedIn();return pageHead('Paramètres','Campagne active, référentiels métier, sauvegardes et synchronisation')+`<div class="card"><h2>Campagne active</h2><div class="form-grid"><div class="field"><label>Campagne</label><input id="settingCampaign" value="${esc(state.campaign)}" placeholder="2025/2026"></div><div class="field"><label>&nbsp;</label><button class="primary" id="saveCampaign">Enregistrer</button></div></div></div>${qualificationSettingsHTML()}${veterinarianSettingsHTML()}<div class="card"><h2>Cloud Supabase / multi-support</h2><p class="help">Une fois Supabase configuré, les mêmes données peuvent être récupérées sur PC, téléphone ou tablette. Les comptes utilisent Supabase Auth et un rôle Lecture, Écriture ou Admin.</p><div class="form-grid"><div class="field"><label>URL Supabase</label><input id="sbUrl" value="${esc(state.meta.supabaseUrl||'')}"></div><div class="field"><label>Clé publique / anon</label><input id="sbKey" type="password" value="${esc(state.meta.supabaseKey||'')}"></div></div><div class="actions" style="margin-top:12px"><button class="primary" id="saveSupabase">Enregistrer</button></div>${logged?`<div class="cloud-user"><b>Connecté :</b> ${esc(state.auth.user?.email||'')} · rôle <strong>${esc(prof?.role||'lecture')}</strong></div><div class="actions"><button class="primary" id="pullSupabase">Récupérer la base cloud</button>${canWrite()?'<button class="ghost" id="pushSupabase">Envoyer la base locale</button>':''}<button class="ghost" id="logoutSupabase">Se déconnecter</button></div>`:`<div class="form-grid auth-box"><div class="field"><label>E-mail</label><input id="sbEmail" type="email"></div><div class="field"><label>Mot de passe</label><input id="sbPassword" type="password"></div></div><div class="actions"><button class="primary" id="loginSupabase">Se connecter</button></div><p class="help">La création des collègues et la gestion de leurs rôles se font uniquement dans « Utilisateurs & droits ».</p>`}</div><div class="card"><h2>Sauvegarde / restauration</h2><div class="actions"><button class="ghost" id="restoreJsonBtn">Restaurer JSON</button><input id="restoreJsonInput" type="file" accept=".json" hidden><button class="danger" id="resetDbBtn">Réinitialiser les données locales</button></div></div>`}};
function campaignTableHTML(rows){if(!rows.length)return'<div class="empty">Aucun engagé pour cette campagne.</div>';return`<div class="table-wrap"><table><thead><tr><th>EDE</th><th>Éleveur</th><th>Mode</th><th>Dépistage prévu</th><th>Résultat</th><th>Dépistés</th><th>+ / -</th><th>Qualification / position</th><th>N+1 proposé</th><th>Action à faire</th></tr></thead><tbody>${rows.map(c=>{const h=herdByEde(c.ede),a=c.analysis,histTest=num(c.tested),act=campaignAction(c),modeClass=isAssainissement(h||c)||norm(h?.mode||c.mode).includes('sans contrat')?'mode-ass':'mode-garantie',issueClass=activeOutOfProphyPositive(c.ede,c.campaign)||a?.positive?' has-alert':'';return`<tr class="click-row campaign-row ${modeClass}${issueClass}" data-herd="${esc(c.ede)}"><td><strong>${esc(c.ede)}</strong></td><td>${esc(h?.name||c.name||'')}</td><td>${badgeMode(h?.mode||c.mode)}</td><td>${esc(campaignScreeningLabel(c,h)||'')}</td><td>${campaignStatus(c,a)}</td><td>${a?a.tested:(histTest||'')}</td><td>${a?`${a.positive} / ${a.negative}`:(histTest?`${num(c.positive)} / ${num(c.negative)}`:'')}</td><td>${esc(guaranteePositionLabel(c,h))}</td><td>${esc(managementProposal(c.ede,a).nextScreening)}</td><td><span class="campaign-action ${act.cls}" title="${esc(act.detail||'')}">${esc(act.label)}</span></td></tr>`}).join('')}</tbody></table></div>`}
function currentStatusTrace(h){const rows=Array.isArray(h?.statusHistory)?h.statusHistory:[];const cur=String(h?.statusOverride||'').trim();const matches=rows.filter(x=>!cur||norm(x.status)===norm(cur)).sort((a,b)=>String(b.date||b.campaign||'').localeCompare(String(a.date||a.campaign||'')));const x=matches[0]||rows.slice().sort((a,b)=>String(b.date||b.campaign||'').localeCompare(String(a.date||a.campaign||'')))[0];if(!x)return'';return x.date?`depuis le ${fmtDate(x.date)}`:(x.campaign?`depuis la campagne ${x.campaign}`:'');}
function herdDetailHTML(ede){if(!ede)return pageHead('Éleveur','Aucun dossier sélectionné');const h=herdByEde(ede)||{ede};const hist=historyFor(ede),nn=state.nonnegatives.filter(x=>String(x.ede)===String(ede)),desc=state.descendants.filter(x=>String(x.ede)===String(ede)),intro=state.introductions.filter(x=>String(x.ede)===String(ede)),c=currentCampaignRecord(ede)||{},a=effectiveAnalysisForHerd(ede),p=managementProposal(ede,a),isGuarantee=norm(h.mode).includes('garantie'),qAgds=String(h.qualificationAgds||h.currentQualification||'').trim(),oop=activeOutOfProphyPositive(ede,state.campaign),qSigalBase=canonicalSigal(sigalQualificationDisplay(h,c)),qSigal=oop?'S1':qSigalBase,qSigalSource=oop?'Décision plus récente dans l’application : PCR positive hors prophylaxie':sigalQualificationSource(h,c),qStatus=oop?'Garantie suspendue':(h.statusOverride||statusForQualification(qAgds,qSigal)),qCurrent=qSigal||qAgds||c.status||h.currentQualification,protocolYear=c.protocolYear||protocolYearValue(c,h)||'',nnPresent=nn.filter(x=>effectiveAnimalData(x).presence==='Présent'&&isCountedNonNegative(x)).length,nnOpen=nn.filter(nonNegativeOpen).length,descOpen=desc.filter(trackingOpen).length,descClose=desc.filter(trackingToClose).length,introOpen=intro.filter(trackingOpen).length,introClose=intro.filter(trackingToClose).length;return`<button class="ghost back-btn" id="backToHerds">← Retour</button><div class="herd-sticky-id"><strong>${esc(h.name||'Éleveur')}</strong><span>EDE ${esc(ede)}</span></div><div class="herd-head"><div>${pageHead(h.name||'Éleveur',`EDE ${esc(ede)} · département ${esc(h.dept||'')}`)}</div><div class="stat-line">${badgeMode(h.mode)}<span class="stat-pill">${esc(qCurrent||'Qualification non renseignée')}</span></div></div><div class="grid kpi-grid">${herdKpi('Non négatifs présents',nnPresent,`${nnOpen} dossier(s) en cours`,'nonneg','present')}${herdKpi('Descendants à suivre',descOpen,descClose?`${descClose} à vérifier / clôturer AGDS`:'aucun à clôturer détecté','desc','open')}${isGuarantee?herdKpi('Introductions à suivre',introOpen,introClose?`${introClose} à vérifier / clôturer AGDS`:'aucune à clôturer détectée','intro','open'):''}</div><div class="quick-followup card"><div><span>Maintenant</span><strong>${esc(qStatus)}${protocolYear||protocolStageLabel(c,h)?` · ${esc(protocolYear||protocolStageLabel(c,h))}`:''}</strong></div><div><span>À faire ensuite</span><strong>${esc(campaignAction({...c,analysis:a}).label)}</strong><small>${esc(nextScreeningFromHistory(ede))}</small></div><div><span>Suivis animaux</span><strong>${nnOpen} non négatif(s) · ${descOpen} EXCME ouvert(s)${isGuarantee?` · ${introOpen} EXCIN ouvert(s)`:''}</strong></div></div><div class="section-nav"><a href="#situation">Situation</a><a href="#analyses">Analyses</a><a href="#nonneg">Non négatifs (${nn.length})</a><a href="#desc">Descendants (${desc.length})</a>${isGuarantee?`<a href="#intro">Introductions (${intro.length})</a>`:''}<a href="#history">Historique</a></div><section id="situation" class="herd-section card"><div class="page-head"><div><h2>Situation et suite prévue</h2><p>Lecture chronologique N-1 → N → N+1</p></div><button class="ghost" id="btnEditHerd">Modifier la fiche</button></div><div class="card" style="margin-bottom:12px"><h3>N-1 · situation précédente</h3><div class="form-grid"><div><b>Campagne</b><br>${esc(h.previousCampaign||'Non renseignée')}</div><div><b>Qualification AGDS</b><br>${esc(qualFull(h.previousAgds||'','agds')||'Non renseignée')}</div><div><b>Qualification SIGAL</b><br>${esc(qualFull(h.previousSigal||h.qualificationNational||'','sigal')||h.previousSigal||h.qualificationNational||'Non renseignée')}</div><div><b>Statut</b><br>${esc(h.previousStatus||'Non renseigné')}</div></div></div><div class="card current-situation-card" style="margin-bottom:12px"><h3>N · situation actuelle</h3><div class="form-grid"><div><b>Campagne</b><br>${esc(h.currentStatusCampaign||state.campaign)}</div><div><b>Qualification AGDS</b><br>${esc(qualFull(qAgds,'agds')||qAgds||'Non renseignée')}</div><div><b>Qualification SIGAL</b><br>${esc(qualFull(qSigal,'sigal')||qSigal||'Non renseignée')}</div><div><b>Statut</b><br><b>${esc(qStatus)}</b> <span class="help">${esc(currentStatusTrace(h))}</span></div><div><b>Année protocole / ancienneté</b><br>${esc(protocolYear||protocolStageLabel(c,h)||'Non renseignée')}</div><div><b>Source SIGAL</b><br><span class="help">${esc(qSigalSource)}</span></div></div></div><div class="card"><h3>N+1 · suite prévue</h3><div><b>Type de dépistage</b><br>${esc(nextScreeningFromHistory(ede))}</div></div><div class="field full" style="margin-top:12px"><b>Pourquoi / commentaire</b><br>${esc(h.comment||h.currentSituation||'')}</div>${statusHistoryHTML(h)}${bo2TraceHTML(h)}${Number(h.dept)===32?`<div class="reimbursement-box"><h3>Remboursement analyses - Gers (32)</h3><div class="form-grid"><div><b>Facture reçue</b><br>${esc(h.invoiceReceived||'Non')}</div><div><b>Date réception</b><br>${fmtDate(h.invoiceReceivedDate)}</div><div><b>Année de remboursement</b><br>${esc(h.reimbursementYear||'Non renseignée')} / 4</div><div><b>Date réponse compta</b><br>${fmtDate(h.accountingReplyDate)}</div></div></div>`:''}${isGuarantee?`<div class="actions" style="margin:12px 0"><button class="primary" id="btnHerdAssistant">Ouvrir l’assistant référentiel</button></div>${decisionHTML(p)}`:''}</section><section id="analyses" class="herd-section card"><div class="page-head"><div><h2>Analyses - ${esc(state.campaign)}</h2></div><button class="primary" id="btnAddAnalysisForHerd">+ Saisir une analyse</button></div>${outOfProphySummaryHTML(ede)}${a?analysisTable([a]):'<div class="empty">Aucun résultat de prophylaxie enregistré pour cette campagne.</div>'}</section><div class="herd-management-grid"><section id="nonneg" class="herd-section card management-panel"><div class="page-head"><div><h2>Non négatifs</h2><p>${nn.length} animal(aux) · présence automatique : sans date de sortie = présent</p></div><button class="primary" id="btnAddNNForHerd">+ Ajouter</button></div>${nonNegTableForHerd(nn)}</section><section id="desc" class="herd-section card management-panel"><div class="page-head"><div><h2>Descendants</h2><p>${descOpen} non clôturé(s)${descClose?` · ${descClose} à clôturer AGDS`:''}</p></div><button class="primary" id="btnAddDescForHerd">+ Ajouter</button></div>${descendantTable(desc)}</section>${isGuarantee?`<section id="intro" class="herd-section card management-panel"><div class="page-head"><div><h2>Introductions</h2><p>${introOpen} non clôturée(s)${introClose?` · ${introClose} à clôturer AGDS`:''}</p></div><button class="primary" id="btnAddIntroForHerd">+ Ajouter</button></div>${introductionTable(intro)}</section>`:''}</div><section id="history" class="herd-section card"><h2>Historique campagnes</h2><p class="help">Chaque campagne est modifiable. L’année protocole / ancienneté s’affiche quand elle est renseignée.</p><div class="timeline">${hist.map(historyEventHTML).join('')||'<div class="empty">Pas d’historique.</div>'}</div></section>`}
function animalTable(rows){if(!rows.length)return'<div class="empty">Aucun animal.</div>';return`<div class="table-wrap"><table><thead><tr><th>Animal</th><th>Travail</th><th>Nom</th><th>EDE</th><th>Sexe</th><th>Naissance</th><th>Présence</th><th>Date sortie</th><th>Cause</th><th>Mère</th></tr></thead><tbody>${rows.map(a=>`<tr class="click-row ${a.exitDate||a.presence==='Sorti'?'animal-exited-row':''}" data-herd="${esc(a.ede)}"><td>${esc(a.animalId)}</td><td>${esc(a.workNo||'')}</td><td>${esc(a.name||'')}</td><td>${esc(a.ede)}</td><td>${esc(a.sex||'')}</td><td>${fmtDate(a.birthDate)}</td><td>${esc(a.presence||'')}</td><td>${fmtDate(a.exitDate)}</td><td>${esc(a.exitCause||'')}</td><td>${esc(a.motherId||'')}</td></tr>`).join('')}</tbody></table></div>`}
function simpleObjectTable(rows,cols){if(!rows.length)return'<div class="empty">Aucune donnée.</div>';return`<div class="table-wrap"><table><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${cols.map(c=>`<td>${esc(r[c]??'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function descendantTable(rows){if(!rows.length)return'<div class="empty">Aucun descendant enregistré.</div>';return`<div class="table-tools"><span class="help">Clique sur un en-tête pour trier ▲/▼.</span><button type="button" class="mini-btn herd-table-reset" data-table-reset="desc">Tout afficher</button></div><div class="table-wrap"><table class="sortable-table" data-table-kind="desc"><thead><tr><th>Campagne</th><th>Mère</th><th>Descendant</th><th>Naissance</th><th>Présence</th><th>Sortie</th><th>Contrôle</th><th title="Descendants : événement EXCME détecté dans l’export AGDS">EXCME AGDS</th><th>Suivi EXCME</th><th data-nosort="1"></th></tr></thead><tbody>${rows.map(d=>{const e=effectiveAnimalData(d),tc=trackingToClose(d),ma=animalIndex().get(String(e.motherId||''))||{},motherExit=ma.exitDate||'',motherClass=motherExit?'mother-exited-cell':'';return`<tr class="click-row desc-edit ${e.presence==='Présent'?'':'animal-exited-row'}" data-desc-id="${esc(d.id)}" data-presence="${e.presence==='Présent'?'present':'sorti'}" data-open="${trackingOpen(d)?'1':'0'}"><td>${esc(d.campaign||'')}</td><td class="${motherClass}" ${motherExit?`title="Mère sortie le ${esc(fmtDate(motherExit))}"`:''}>${esc(e.motherId||'')}${motherExit?`<br><small>Sortie ${fmtDate(motherExit)}</small>`:''}</td><td><strong>${esc(d.animalId||'')}</strong></td><td data-sort-value="${esc(e.birthDate||'')}">${fmtDate(e.birthDate)}</td><td data-sort-value="${e.presence==='Présent'?'0':'1'}">${esc(e.presence)}</td><td data-sort-value="${esc(e.exitDate||'')}">${fmtDate(e.exitDate)}</td><td>${esc(d.result||d.control||d.comment||'')}</td><td data-sort-value="${d.excinAgds?'0':'1'}"><label class="inline-check"><input type="checkbox" class="tracking-inline" data-store="descendants" data-id="${esc(d.id)}" data-field="excinAgds" ${d.excinAgds?'checked':''}> ${d.excinAgds?'Oui':'Non'}</label></td><td data-sort-value="${d.excinClosed?'2':tc?'1':'0'}"><label class="inline-check"><input type="checkbox" class="tracking-inline" data-store="descendants" data-id="${esc(d.id)}" data-field="excinClosed" ${d.excinClosed?'checked':''}> ${d.excinClosed?'Déjà clôturé':tc?'À vérifier / clôturer AGDS':'Non clôturé'}</label></td><td><button class="mini-btn desc-edit" data-desc-id="${esc(d.id)}">Modifier</button></td></tr>`}).join('')}</tbody></table></div>`}
function introductionTable(rows){if(!rows.length)return'<div class="empty">Aucune introduction enregistrée.</div>';return`<div class="table-tools"><span class="help">Clique sur un en-tête pour trier ▲/▼.</span><button type="button" class="mini-btn herd-table-reset" data-table-reset="intro">Tout afficher</button></div><div class="table-wrap"><table class="sortable-table" data-table-kind="intro"><thead><tr><th>Animal</th><th>Date introduction</th><th>Naissance</th><th>18 mois le</th><th>Présence</th><th>Sortie</th><th>PCR</th><th>Sérologie</th><th title="Introductions : événement EXCIN détecté dans l’export AGDS">EXCIN AGDS</th><th>Suivi EXCIN</th><th data-nosort="1"></th></tr></thead><tbody>${rows.map(i=>{const e=effectiveAnimalData(i),tc=trackingToClose(i);return`<tr class="click-row intro-edit ${e.presence==='Présent'?'':'animal-exited-row'}" data-intro-id="${esc(i.id)}" data-presence="${e.presence==='Présent'?'present':'sorti'}" data-open="${trackingOpen(i)?'1':'0'}"><td><strong>${esc(i.animalId||'')}</strong></td><td data-sort-value="${esc(i.entryDate||i.introductionDate||'')}">${fmtDate(i.entryDate||i.introductionDate)}</td><td data-sort-value="${esc(e.birthDate||'')}">${fmtDate(e.birthDate)}</td><td data-sort-value="${esc(addMonths(e.birthDate,18)||'')}"><strong>${fmtDate(addMonths(e.birthDate,18))}</strong></td><td data-sort-value="${e.presence==='Présent'?'0':'1'}">${esc(e.presence)}</td><td data-sort-value="${esc(e.exitDate||'')}">${fmtDate(e.exitDate)}</td><td>${esc(i.pcr||i.pcrResult||'')}</td><td>${esc(i.serology||i.serologyResult||'')}</td><td data-sort-value="${i.excinAgds?'0':'1'}"><label class="inline-check"><input type="checkbox" class="tracking-inline" data-store="introductions" data-id="${esc(i.id)}" data-field="excinAgds" ${i.excinAgds?'checked':''}> ${i.excinAgds?'Oui':'Non'}</label></td><td data-sort-value="${i.excinClosed?'2':tc?'1':'0'}"><label class="inline-check"><input type="checkbox" class="tracking-inline" data-store="introductions" data-id="${esc(i.id)}" data-field="excinClosed" ${i.excinClosed?'checked':''}> ${i.excinClosed?'Déjà clôturé':tc?'À vérifier / clôturer AGDS':'Non clôturé'}</label></td><td><button class="mini-btn intro-edit" data-intro-id="${esc(i.id)}">Modifier</button></td></tr>`}).join('')}</tbody></table></div>`}
function importCard(id,title,help,accept){return`<div class="card"><h2>${title}</h2><p class="help">${help}</p><div class="dropzone" data-drop="${id}"><label for="file_${id}">Choisir le fichier</label><input id="file_${id}" data-import="${id}" type="file" accept="${accept}"><div class="help" style="margin-top:8px">ou glisser-déposer ici</div></div></div>`}
function campaignBounds(campaign=state.campaign){
  const m=String(campaign||'').match(/(\d{4})\s*\/\s*(\d{4})/);
  if(!m)return{start:'',end:'',label:String(campaign||'')};
  return{start:`${m[1]}-07-01`,end:`${m[2]}-06-30`,label:`du 1er juillet ${m[1]} au 30 juin ${m[2]}`};
}
function dateInCampaign(value,campaign=state.campaign){
  if(!value)return false;
  const b=campaignBounds(campaign),d=String(value).slice(0,10);
  return !!(b.start&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=b.start&&d<=b.end);
}
function nonNegDetectedStats(dept=null){
  const rows=state.nonnegatives.filter(n=>{
    if(dept&&Number(n.dept)!==Number(dept))return false;
    if(n.date)return dateInCampaign(n.date);
    return String(n.campaign||'')===String(state.campaign);
  });
  const unique=new Set(rows.map(n=>`${n.ede||''}|${n.animalId||n.id||''}`));
  return{rows,count:unique.size};
}
function campaignStartYear(campaign){const m=String(campaign||'').match(/(\d{4})\s*\/\s*(\d{4})/);return m?Number(m[1]):null}
function motherAlreadyKnownNonNegative(n){
  const explicit=norm(n.motherKnownNonNegative||n.motherKnownPositive||'');
  if(['oui','yes','true','1'].includes(explicit))return true;
  const childId=String(n.animalId||'');
  // Un descendant déjà enregistré dans le suivi implique une mère déjà repérée non négative/positive.
  const dl=state.descendants.find(d=>String(d.animalId||'')===childId&&String(d.motherId||''));
  if(dl)return true;
  const ai=animalIndex(),a=ai.get(childId),motherId=String(a?.motherId||'');
  if(!motherId)return false;
  const childDate=String(n.date||'').slice(0,10),childYear=campaignStartYear(n.campaign||state.campaign);
  return state.nonnegatives.some(m=>{
    if(String(m.animalId||'')!==motherId)return false;
    const md=String(m.date||'').slice(0,10);
    if(childDate&&md&&/^\d{4}-\d{2}-\d{2}$/.test(childDate)&&/^\d{4}-\d{2}-\d{2}$/.test(md))return md<=childDate;
    const my=campaignStartYear(m.campaign);
    return my!=null&&childYear!=null&&my<childYear;
  });
}
function motherNonNegativeStats(dept=null){
  const base=nonNegDetectedStats(dept),byAnimal=new Map();
  for(const n of base.rows){const k=`${n.ede||''}|${n.animalId||n.id||''}`;if(!byAnimal.has(k))byAnimal.set(k,[]);byAnimal.get(k).push(n)}
  let count=0;for(const rows of byAnimal.values())if(rows.some(motherAlreadyKnownNonNegative))count++;
  return{count,total:byAnimal.size,pct:byAnimal.size?Math.round(count/byAnimal.size*100):0};
}
function exitCauseStats(dept=null){
  const ai=animalIndex(),map=new Map();
  const seen=new Set();
  for(const n of state.nonnegatives){
    if(dept&&Number(n.dept)!==Number(dept))continue;
    const a=ai.get(String(n.animalId)),exitDate=n.exitDate||a?.exitDate;
    if(!dateInCampaign(exitDate))continue;
    const uniq=`${n.ede||''}|${n.animalId||n.id||''}`;
    if(seen.has(uniq))continue;
    seen.add(uniq);
    let c=String(n.exitCause||a?.exitCause||'Non renseignée').trim()||'Non renseignée';
    const z=norm(c);
    if(z==='e')c='Élevage';else if(z==='b')c='Boucherie';else if(z==='m')c='Mort';else if(z==='h')c='Héritage';else if(z==='c')c='Autoconsommation';
    map.set(c,(map.get(c)||0)+1);
  }
  const order=['Élevage','Boucherie','Mort','Héritage','Autoconsommation','Non renseignée'];
  const items=[...map.entries()].sort((a,b)=>{const ia=order.indexOf(a[0]),ib=order.indexOf(b[0]);return (ia<0?99:ia)-(ib<0?99:ib)||b[1]-a[1]}).map(([label,value])=>({label,value}));
  return{items,total:items.reduce((sum,x)=>sum+x.value,0)};
}
function multiPie(items,total){if(!total)return'<div class="pie empty-pie"></div>';const colors=['#8e2c6d','#1565c0','#c62828','#f9a825','#43a047','#78909c','#6d4c41','#5c6bc0'];let acc=0;const seg=[];items.forEach((x,i)=>{const start=acc/total*100;acc+=x.value;const end=acc/total*100;seg.push(`${colors[i%colors.length]} ${start}% ${end}%`)});return`<div class="pie" style="background:conic-gradient(${seg.join(',')})"></div>`}
function exitCauseChart(dept=null){const s=exitCauseStats(dept),b=campaignBounds(),colors=['#8e2c6d','#1565c0','#c62828','#f9a825','#43a047','#78909c','#6d4c41','#5c6bc0'];return`<div class="chart-card wide-chart">${multiPie(s.items,s.total)}<div class="legend cause-legend"><b>Causes de sortie des non négatifs</b> <span class="muted">(${esc(b.label)})</span><br><strong>${s.total}</strong> bovin(s) non négatif(s) sorti(s)${dept?` - département ${dept}`:''}${s.items.length?`<div class="legend-items">${s.items.map((x,i)=>`<span><i style="background:${colors[i%colors.length]}"></i>${esc(x.label)} : <strong>${x.value}</strong> (${s.total?Math.round((x.value/s.total)*100):0} %)</span>`).join('')}</div>`:'<br><span class="muted">Aucune sortie de non négatif sur cette période.</span>'}</div></div>`}
function descendantExitCauseStats(dept=null){const ai=animalIndex(),map=new Map(),seen=new Set();for(const d of state.descendants){if(dept&&Number(d.dept)!==Number(dept))continue;const a=ai.get(String(d.animalId)),exitDate=d.exitDate||a?.exitDate;if(!dateInCampaign(exitDate))continue;const uniq=`${d.ede||''}|${d.animalId||d.id||''}`;if(seen.has(uniq))continue;seen.add(uniq);let c=String(d.exitCause||a?.exitCause||'Non renseignée').trim()||'Non renseignée';const z=norm(c);if(z==='e')c='Élevage';else if(z==='b')c='Boucherie';else if(z==='m')c='Mort';else if(z==='h')c='Héritage';else if(z==='c')c='Autoconsommation';map.set(c,(map.get(c)||0)+1)}const order=['Élevage','Boucherie','Mort','Héritage','Autoconsommation','Non renseignée'];const items=[...map.entries()].sort((a,b)=>{const ia=order.indexOf(a[0]),ib=order.indexOf(b[0]);return (ia<0?99:ia)-(ib<0?99:ib)||b[1]-a[1]}).map(([label,value])=>({label,value}));return{items,total:items.reduce((sum,x)=>sum+x.value,0)}}
function descendantExitCauseChart(dept=null){const s=descendantExitCauseStats(dept),b=campaignBounds(),colors=['#8e2c6d','#1565c0','#c62828','#f9a825','#43a047','#78909c','#6d4c41','#5c6bc0'];return`<div class="chart-card wide-chart">${multiPie(s.items,s.total)}<div class="legend cause-legend"><b>Causes de sortie des descendants de non négatifs</b> <span class="muted">(${esc(b.label)})</span><br><strong>${s.total}</strong> descendant(s) sorti(s)${dept?` - département ${dept}`:''}${s.items.length?`<div class="legend-items">${s.items.map((x,i)=>`<span><i style="background:${colors[i%colors.length]}"></i>${esc(x.label)} : <strong>${x.value}</strong> (${s.total?Math.round((x.value/s.total)*100):0} %)</span>`).join('')}</div>`:'<br><span class="muted">Aucune sortie de descendant sur cette période.</span>'}</div></div>`}
function departmentBalance(dept){const hs=state.herds.filter(h=>Number(h.dept)===Number(dept));const edeSet=new Set(hs.map(h=>String(h.ede)));const ag=analysisAggregate();const cs=state.campaigns.filter(c=>c.campaign===state.campaign&&edeSet.has(String(c.ede)));let received=0,intermediate=0,animalsTested=0,toTreat=0;for(const c of cs){const a=ag.get(String(c.ede));if(a){received++;animalsTested+=num(a.tested);if(a.status!=='TRAITÉ')toTreat++;}else if(isIntermediateCampaign(c,herdByEde(c.ede))){intermediate++;}else if(num(c.tested)>0||num(c.positive)>0||num(c.doubtful)>0){received++;animalsTested+=num(c.tested);}}
const guarantee=hs.filter(h=>norm(h.mode).includes('garantie')).length,assainissement=hs.filter(h=>norm(h.mode).includes('assain')).length,nn=nonNegDetectedStats(dept).count,mn=motherNonNegativeStats(dept);return{dept,herds:hs.length,guarantee,assainissement,received,intermediate,missing:Math.max(0,hs.length-received-intermediate),nonNegDetected:nn,nonNegKnownMother:mn.count,nonNegKnownMotherPct:mn.pct,animalsTested,toTreat}}
function balance(){const a=departmentBalance(32),b=departmentBalance(65),bounds=campaignBounds();return{campaign:state.campaign,period:bounds.label,herds:a.herds+b.herds,guarantee:a.guarantee+b.guarantee,assainissement:a.assainissement+b.assainissement,herdsTested:a.received+b.received,animalsTested:a.animalsTested+b.animalsTested,nonNegDetected:a.nonNegDetected+b.nonNegDetected,nonNegKnownMother:a.nonNegKnownMother+b.nonNegKnownMother,toTreat:a.toTreat+b.toTreat}}
function deptBalanceHTML(dept){const b=departmentBalance(dept),due=Math.max(0,b.herds-b.intermediate),bounds=campaignBounds();return`<section class="card dept-balance"><h2>Département ${dept}</h2><p class="help"><strong>Période du bilan :</strong> ${esc(bounds.label)}</p><div class="grid kpi-grid">${kpi('Engagés',b.herds,`${b.guarantee} Garantie · ${b.assainissement} Assainissement`)}${kpi('Résultats reçus',b.received,`${b.missing} en attente sur ${due} cheptels à dépister`)}${kpi('Années intermédiaires',b.intermediate,'aucun dépistage prévu cette campagne')}${kpi('Non négatifs détectés',b.nonNegDetected,`${b.nonNegKnownMother} dont la mère était déjà connue non négative (${b.nonNegKnownMotherPct} %) · ${bounds.label}`)}</div><div class="charts charts-two"><div class="chart-card">${pie(b.guarantee,b.herds)}<div class="legend"><b>Mode de suivi</b><div class="legend-items vertical"><span><i style="background:#8e2c6d"></i>Garantie : <strong>${b.guarantee}</strong></span><span><i style="background:#e7eaec"></i>Assainissement : <strong>${b.assainissement}</strong></span></div><small>Total : ${b.herds} engagés · ${esc(bounds.label)}</small></div></div><div class="chart-card">${pie(b.received,Math.max(due,1),'#43a047','#eceff1')}<div class="legend"><b>Avancement de la campagne</b><div class="legend-items vertical"><span><i style="background:#43a047"></i>Résultats reçus : <strong>${b.received}</strong></span><span><i style="background:#eceff1;border:1px solid #cfd8dc"></i>En attente : <strong>${b.missing}</strong></span></div><small>${esc(bounds.label)} · dénominateur : ${due} cheptels devant être dépistés. ${b.intermediate} année(s) intermédiaire(s) exclue(s) du ratio.</small></div></div></div><div class="charts cause-chart-row">${exitCauseChart(dept)}${descendantExitCauseChart(dept)}</div></section>`}
function balanceHTML(){const b=balance();return`<div class="stat-line"><span class="stat-pill">${b.herds} engagés</span><span class="stat-pill">${b.guarantee} Garantie</span><span class="stat-pill">${b.assainissement} Assainissement</span><span class="stat-pill">${b.herdsTested} dépistés</span><span class="stat-pill">${b.animalsTested} bovins analysés</span><span class="stat-pill">${b.nonNegDetected} non négatifs détectés</span><span class="stat-pill">${b.nonNegKnownMother} avec mère déjà non négative</span></div>`}

async function handleInlineTrackingToggle(input){
  if(!ensureWrite()){input.checked=!input.checked;return;}
  const store=input.dataset.store,id=input.dataset.id,field=input.dataset.field;
  if(!['descendants','introductions'].includes(store)||!['excinAgds','excinClosed'].includes(field))return;
  const list=state[store]||[],idx=list.findIndex(x=>String(x.id)===String(id));
  if(idx<0){toast('Suivi animal introuvable');input.checked=!input.checked;return;}
  const old=list[idx],obj={...old,[field]:input.checked};
  // Une clôture implique qu'un événement AGDS existe : on évite un état incohérent en cochant aussi EXCME/EXCIN AGDS.
  if(field==='excinClosed'&&input.checked)obj.excinAgds=true;
  await db.put(store,obj);state[store]=await db.all(store);await touchHerd(obj.ede,store==='descendants'?'Suivi EXCME mis à jour':'Suivi EXCIN mis à jour');
  render();toast(`${store==='descendants'?'EXCME':'EXCIN'} ${field==='excinClosed'?(obj.excinClosed?'clôturé':'rouvert'):(obj.excinAgds?'AGDS coché':'AGDS décoché')}`);
}

function bindView(){
  $$('[data-go]').forEach(b=>b.onclick=()=>{state.view=b.dataset.go;render()});
  $$('[data-herd]').forEach(r=>r.onclick=()=>openHerd(r.dataset.herd));
  $$('.mother-desc-close').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();closeMotherDescendanceAlert(b.dataset.motherEde,b.dataset.motherId)});
  $$('.analysis-treat').forEach(b=>b.onclick=e=>{e.stopPropagation();openAnalysisValidation(b.dataset.ede)});
  $$('.analysis-edit').forEach(b=>b.onclick=e=>{e.stopPropagation();openAnalysisForm('',b.dataset.analysisId)});
  if($('#herdQ')) $('#herdQ').oninput=e=>{state.herdFilters.q=e.target.value;const rows=filteredHerds();const box=$('#herdTable');if(box){box.innerHTML=herdTable(rows);$$('[data-herd]',box).forEach(r=>r.onclick=()=>openHerd(r.dataset.herd))}const count=$('#herdCount');if(count)count.textContent=rows.length};
  if($('#herdDept')) $('#herdDept').onchange=e=>{state.herdFilters.dept=e.target.value;render()};
  if($('#herdMode')) $('#herdMode').onchange=e=>{state.herdFilters.mode=e.target.value;render()};
  if($('#campaignQ')) $('#campaignQ').oninput=applyCampaignFilters;
  if($('#campaignResult')) $('#campaignResult').onchange=applyCampaignFilters;
  $$('.campaign-kpi').forEach(b=>b.onclick=()=>{const sel=$('#campaignResult');if(sel){sel.value=b.dataset.campaignFilter||'';applyCampaignFilters();}});
  if($('#exportAgdsControl')) $('#exportAgdsControl').onclick=exportAgdsControlExcel;
  const applyAgdsControlFilter=()=>{const f=$('#agdsControlFilter')?.value||'';$$('#agdsControlBody tr').forEach(tr=>{const cat=tr.dataset.agdsCat||'',code=tr.cells?.[0]?.textContent||'';let show=true;if(f==='close')show=cat.includes('clôturer');else if(f==='verify')show=!cat.includes('clôturer');else if(f==='EXCME'||f==='EXCIN')show=code.includes(f);tr.style.display=show?'':'none'})};
  if($('#agdsControlFilter')) $('#agdsControlFilter').onchange=applyAgdsControlFilter;
  $$('.agds-control-kpi').forEach(b=>b.onclick=()=>{const sel=$('#agdsControlFilter');if(sel){sel.value=b.dataset.agdsFilter||'';applyAgdsControlFilter();}});
  if($('#progQ')) $('#progQ').oninput=applyProgrammingFilters;
  if($('#progDept')) $('#progDept').onchange=applyProgrammingFilters;
  if($('#progMode')) $('#progMode').onchange=applyProgrammingFilters;
  if($('#progCat')) $('#progCat').onchange=applyProgrammingFilters;
  $$('[data-import]').forEach(i=>i.onchange=()=>i.files[0]&&handleImport(i.dataset.import,i.files[0]));
  $$('[data-drop]').forEach(z=>{z.ondragover=e=>{e.preventDefault();z.classList.add('drag')};z.ondragleave=()=>z.classList.remove('drag');z.ondrop=e=>{e.preventDefault();z.classList.remove('drag');const f=e.dataTransfer.files[0];if(f)handleImport(z.dataset.drop,f)}});
  $$('.export-btn').forEach(b=>b.onclick=()=>runExport(b.dataset.export));
  if($('#printProgramming')) $('#printProgramming').onclick=printProgrammingSelection;
  if($('#btnImportBundled')) $('#btnImportBundled').onclick=restoreBundledHistory;
  if($('#btnAddNNForHerd')) $('#btnAddNNForHerd').onclick=()=>openNNForm(state.selectedHerd);
  $$('.nn-edit').forEach(r=>r.onclick=e=>{e.stopPropagation();openNNForm(state.selectedHerd,r.dataset.nnId)});
  if($('#btnAddDescForHerd')) $('#btnAddDescForHerd').onclick=()=>openDescForm(state.selectedHerd);
  $$('.desc-edit').forEach(r=>r.onclick=e=>{e.stopPropagation();openDescForm(state.selectedHerd,r.dataset.descId)});
  if($('#btnAddIntroForHerd')) $('#btnAddIntroForHerd').onclick=()=>openIntroForm(state.selectedHerd);
  $$('.intro-edit').forEach(r=>r.onclick=e=>{e.stopPropagation();openIntroForm(state.selectedHerd,r.dataset.introId)});
  $$('.tracking-inline').forEach(input=>{
    input.onclick=e=>e.stopPropagation();
    input.onchange=async e=>{e.stopPropagation();await handleInlineTrackingToggle(input)};
  });
  enhanceSortableTables($('#app')||document);
  $$('.herd-kpi').forEach(b=>b.onclick=()=>applyHerdTableFilter(b.dataset.herdTarget,b.dataset.herdFilter||''));
  $$('.herd-table-reset').forEach(b=>b.onclick=e=>{e.stopPropagation();applyHerdTableFilter(b.dataset.tableReset,'');});
  if($('#exportFullExcel')) $('#exportFullExcel').onclick=exportFullExcel;
  if($('#btnHerdAssistant')) $('#btnHerdAssistant').onclick=()=>openTreatment(state.selectedHerd);
  if($('#btnEditHerd')) $('#btnEditHerd').onclick=()=>openHerdEdit(state.selectedHerd);
  if($('#btnAddStatusEvent')) $('#btnAddStatusEvent').onclick=()=>openStatusEventForm(state.selectedHerd,-1);
  $$('.edit-status-event').forEach(b=>b.onclick=()=>openStatusEventForm(state.selectedHerd,Number(b.dataset.idx)));
  if($('#btnAddAnalysisForHerd')) $('#btnAddAnalysisForHerd').onclick=()=>openAnalysisForm(state.selectedHerd);if($('#btnImportedAnalysisLotsV1112'))$('#btnImportedAnalysisLotsV1112').onclick=()=>openImportedAnalysisLots_v1112(state.selectedHerd,state.campaign);
  $$('.edit-campaign').forEach(b=>b.onclick=e=>{e.stopPropagation();openCampaignEdit(b.dataset.campaignId)});
  if($('#backToHerds')) $('#backToHerds').onclick=()=>{state.view='herds';render()};
  if($('#saveCampaign')) $('#saveCampaign').onclick=async()=>{await changeActiveCampaign($('#settingCampaign').value.trim())};
  if($('#addQualification')) $('#addQualification').onclick=()=>openQualificationForm();
  $$('.edit-qualification').forEach(b=>b.onclick=()=>openQualificationForm(b.dataset.qid));
  if($('#addVeterinarian')) $('#addVeterinarian').onclick=()=>openVeterinarianForm();
  $$('.edit-veterinarian').forEach(b=>b.onclick=()=>openVeterinarianForm(b.dataset.vid));
  if($('#saveSupabase')) $('#saveSupabase').onclick=async()=>{await setMeta('supabaseUrl',$('#sbUrl').value.trim().replace(/\/$/,''));await setMeta('supabaseKey',$('#sbKey').value.trim());toast('Paramètres Supabase enregistrés')};
  if($('#pushSupabase')) $('#pushSupabase').onclick=pushSupabase;
  if($('#pullSupabase')) $('#pullSupabase').onclick=pullSupabase;
  if($('#loginSupabase')) $('#loginSupabase').onclick=loginSupabase;
    if($('#usersAdminLogin')) $('#usersAdminLogin').onclick=async()=>{
    try{
      const email=$('#usersAdminEmail')?.value.trim()||'';
      const password=$('#usersAdminPassword')?.value||'';
      if(!email||!password)return toast('E-mail et mot de passe obligatoires');
      const d=await authRequest('token?grant_type=password',{email,password});
      state.auth.accessToken=d.access_token;state.auth.refreshToken=d.refresh_token;state.auth.user=d.user;saveAuthLocal();
      await loadProfile();
      if(state.auth.profile?.active===false)throw new Error('Compte désactivé');
      render();
      toast(isAdmin()?'Connexion administrateur réussie':'Connexion réussie, mais ce compte n’est pas Administrateur');
    }catch(e){console.error(e);toast('Connexion : '+(e.message||e));}
  };
  if($('#usersLogout')) $('#usersLogout').onclick=logoutSupabase;
  if($('#createCloudUser')) $('#createCloudUser').onclick=adminCreateCloudUser;
  if($('#refreshCloudUsers')) $('#refreshCloudUsers').onclick=loadCloudUsers;
  if($('#logoutSupabase')) $('#logoutSupabase').onclick=logoutSupabase;
  if(isAdmin()&&$('#cloudUsers')) loadCloudUsers();
  if($('#restoreJsonBtn')) $('#restoreJsonBtn').onclick=()=>$('#restoreJsonInput').click();
  if($('#restoreJsonInput')) $('#restoreJsonInput').onchange=e=>restoreBackup(e.target.files[0]);
  if($('#resetDbBtn')) $('#resetDbBtn').onclick=resetDb;

  // v1.2.56 — branchements explicites des actions ajoutées dans les vues récentes.
  // Le second bindView historique écrasait auparavant ces gestionnaires.
  $$('[data-edit-reimbursement]').forEach(b=>b.onclick=e=>{
    e.preventDefault(); e.stopPropagation();
    openReimbursementForm(b.dataset.editReimbursement||state.selectedHerd);
  });
  $$('.analysis-manual-list').forEach(b=>b.onclick=e=>{
    e.preventDefault(); e.stopPropagation();
    openManualAnalysisList(b.dataset.ede,b.dataset.campaign,b.dataset.ids||'');
  });
  $$('.herd-xlsx').forEach(b=>b.onclick=e=>{
    e.preventDefault(); e.stopPropagation();
    exportHerdExcel(b.dataset.type,b.dataset.label||b.dataset.type);
  });
  $$('.herd-ede-csv').forEach(b=>b.onclick=e=>{
    e.preventDefault(); e.stopPropagation();
    exportHerdEdeCsv(b.dataset.type,b.dataset.label||b.dataset.type);
  });
  enhanceExtraViewUI();
}
function applyProgrammingFilters(){const box=$('#programmingTable');if(!box)return;box.innerHTML=programmingTableHTML(filteredProgrammingRows());$$('[data-herd]',box).forEach(r=>r.onclick=()=>openHerd(r.dataset.herd))}
function campaignResultReallyMissing(c){const a=c?.analysis;if(a)return false;if(activeOutOfProphyPositive(c?.ede,c?.campaign||state.campaign))return false;if(isIntermediateCampaign(c,herdByEde(c?.ede)))return false;if(num(c?.tested)>0)return false;return true}
function applyCampaignFilters(){const q=norm($('#campaignQ')?.value||''),f=$('#campaignResult')?.value||'';let rows=campaignEffectiveRows();rows=rows.filter(c=>{const h=herdByEde(c.ede),a=c.analysis,act=campaignAction(c);const hay=norm([c.ede,h?.name,c.mode,h?.mode,c.status,c.screeningPlanned,act.label,act.detail].join(' '));if(q&&!hay.includes(q))return false;if(f==='missing'&&!campaignResultReallyMissing(c))return false;if(f==='received'&&!a)return false;if(f==='positive'&&act.key!=='positive')return false;if(f==='todo'&&act.key!=='todo')return false;if(f==='intermediate'&&act.key!=='intermediate')return false;if(f==='tracking'&&act.key!=='tracking')return false;if(f==='inconsistent'&&act.key!=='inconsistent')return false;if(f==='done'&&act.key!=='done')return false;return true});$('#campaignTable').innerHTML=campaignTableHTML(rows);$$('[data-herd]',$('#campaignTable')).forEach(r=>r.onclick=()=>openHerd(r.dataset.herd))}

function openModal(html){$('#modalBody').innerHTML=html;$('#modal').hidden=false;bindShortDateInputs($('#modalBody'))}
function closeModal(){$('#modal').hidden=true;$('#modalBody').innerHTML=''}
$('#modalClose').onclick=closeModal;$('#modal').onclick=e=>{if(e.target===$('#modal'))closeModal()};
function openHerd(ede){state.selectedHerd=String(ede);state.view='herdDetail';render()}
function treatmentDraft(ede,t){return{id:key(ede,state.campaign),ede:String(ede),campaign:state.campaign,context:$('#trContext')?.value||t.context||'surveillance',serologySituation:$('#trSerology')?.value||t.serologySituation||'',repeatSerology:$('#trRepeatSerology')?.value||t.repeatSerology||'',pcrOutcome:$('#trPcr')?.value||t.pcrOutcome||'',pcrCt:$('#trPcrCt')?.value||t.pcrCt||'',pcreOutcome:$('#trPcre')?.value||t.pcreOutcome||'',lrConclusion:$('#trLR')?.value||t.lrConclusion||'',idcRecent:($('#trIdc')?.value||String(!!t.idcRecent))==='true',infectedCount:$('#trInfectedCount')?.value||t.infectedCount||'',reformStatus:$('#trReform')?.value||t.reformStatus||'',descendantsReformed:$('#trDesc')?.value||t.descendantsReformed||'',treatmentDate:readShortDate('#trDate')||t.treatmentDate||today(),qualificationUpdated:($('#trQual')?.value||String(!!t.qualificationUpdated))==='true',positivesManaged:($('#trPos')?.value||String(!!t.positivesManaged))==='true',comment:$('#trCom')?.value??t.comment??'',updatedAt:new Date().toISOString()}}

function applyProgrammingFilters(){const box=$('#programmingTable');if(!box)return;box.innerHTML=programmingTableHTML(filteredProgrammingRows());$$('[data-herd]',box).forEach(r=>r.onclick=()=>openHerd(r.dataset.herd));enhanceProgrammingUI()}
function campaignResultReallyMissing(c){const a=c?.analysis;if(a)return false;if(activeOutOfProphyPositive(c?.ede,c?.campaign||state.campaign))return false;if(isIntermediateCampaign(c,herdByEde(c?.ede)))return false;if(num(c?.tested)>0)return false;return true}
function applyCampaignFilters(){const q=norm($('#campaignQ')?.value||''),f=$('#campaignResult')?.value||'';let rows=campaignEffectiveRows();rows=rows.filter(c=>{const h=herdByEde(c.ede),a=c.analysis,act=campaignAction(c);const hay=norm([c.ede,h?.name,c.mode,h?.mode,c.status,c.screeningPlanned,act.label,act.detail].join(' '));if(q&&!hay.includes(q))return false;if(f==='missing'&&!campaignResultReallyMissing(c))return false;if(f==='received'&&!a)return false;if(f==='positive'&&act.key!=='positive')return false;if(f==='todo'&&act.key!=='todo')return false;if(f==='intermediate'&&act.key!=='intermediate')return false;if(f==='tracking'&&act.key!=='tracking')return false;if(f==='inconsistent'&&act.key!=='inconsistent')return false;if(f==='done'&&act.key!=='done')return false;return true});$('#campaignTable').innerHTML=campaignTableHTML(rows);$$('[data-herd]',$('#campaignTable')).forEach(r=>r.onclick=()=>openHerd(r.dataset.herd))}

function openModal(html){$('#modalBody').innerHTML=html;$('#modal').hidden=false;bindShortDateInputs($('#modalBody'))}
function closeModal(){$('#modal').hidden=true;$('#modalBody').innerHTML=''}
$('#modalClose').onclick=closeModal;$('#modal').onclick=e=>{if(e.target===$('#modal'))closeModal()};
function openHerd(ede){state.selectedHerd=String(ede);state.view='herdDetail';render()}
function treatmentDraft(ede,t){return{id:key(ede,state.campaign),ede:String(ede),campaign:state.campaign,context:$('#trContext')?.value||t.context||'surveillance',serologySituation:$('#trSerology')?.value||t.serologySituation||'',repeatSerology:$('#trRepeatSerology')?.value||t.repeatSerology||'',pcrOutcome:$('#trPcr')?.value||t.pcrOutcome||'',pcrCt:$('#trPcrCt')?.value||t.pcrCt||'',pcreOutcome:$('#trPcre')?.value||t.pcreOutcome||'',lrConclusion:$('#trLR')?.value||t.lrConclusion||'',idcRecent:($('#trIdc')?.value||String(!!t.idcRecent))==='true',infectedCount:$('#trInfectedCount')?.value||t.infectedCount||'',reformStatus:$('#trReform')?.value||t.reformStatus||'',descendantsReformed:$('#trDesc')?.value||t.descendantsReformed||'',treatmentDate:readShortDate('#trDate')||t.treatmentDate||today(),qualificationUpdated:($('#trQual')?.value||String(!!t.qualificationUpdated))==='true',positivesManaged:($('#trPos')?.value||String(!!t.positivesManaged))==='true',comment:$('#trCom')?.value??t.comment??'',updatedAt:new Date().toISOString()}}
function openAnalysisValidation(ede){if(!ensureWrite())return;const a=effectiveAnalysisForHerd(ede);if(!a)return toast('Aucune prophylaxie à valider');const hasSpecial=num(a.positive)>0||num(a.doubtful)>0||num(a.hemolyzed)>0||num(a.uninterpretable)>0;if(hasSpecial)return openTreatment(ede);const t=state.analysisTreatments.find(x=>x.id===key(String(ede),state.campaign))||a?.treatment||{};const planned=num(a.plannedCount),tested=num(a.tested),ok=coverageRequirementSatisfied(planned,tested);openModal(`<h2>Valider la prophylaxie — ${esc(herdByEde(ede)?.name||ede)}</h2><p><b>${tested}</b> bovin(s) dépisté(s) sur <b>${planned||'—'}</b> programmé(s) · ${planned?pct1(tested/planned*100):'taux non calculable'}</p>${planned&&planned<=10?`<div class="notice">Règle petit lot : pour 10 bovins programmés ou moins, 1 bovin peut ne pas être dépisté sans bloquer la validation.</div>`:''}${planned&&!ok?`<div class="notice warning">${esc(coverageRequirementLabel(planned,tested))} Tu peux quand même enregistrer la vérification, mais la campagne restera signalée comme incomplète dans l'aide à la décision.</div>`:''}<div class="form-grid"><div class="field"><label>Date de validation</label><input id="qvDate" class="short-date" value="${esc(shortDateValue(t.treatmentDate||today()))}" placeholder="JJMMAA"></div><div class="field"><label>Situation / qualification vérifiée et mise à jour ?</label><select id="qvQual"><option value="true" ${t.qualificationUpdated===false?'':'selected'}>Oui</option><option value="false" ${t.qualificationUpdated===false?'selected':''}>Non</option></select></div><div class="field full"><label>Commentaire</label><textarea id="qvComment">${esc(t.comment||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveQuickValidation">Valider / clôturer la prophylaxie</button></div>`);$('#saveQuickValidation').onclick=async()=>{const treatmentDate=readShortDate('#qvDate',{required:true,label:'Date de validation'});if(treatmentDate===null)return;const qualificationUpdated=$('#qvQual').value==='true';if(!qualificationUpdated)return toast('Pour sortir la prophylaxie de « à traiter », confirme que la situation / qualification a été vérifiée et mise à jour.');const obj={...t,id:key(String(ede),state.campaign),ede:String(ede),campaign:state.campaign,treatmentDate,qualificationUpdated:true,positivesManaged:true,comment:$('#qvComment').value.trim(),updatedAt:new Date().toISOString()};await db.put('analysisTreatments',obj);state.analysisTreatments=await db.all('analysisTreatments');await touchHerd(ede,'Prophylaxie validée');closeModal();render();toast('Prophylaxie validée : elle ne doit plus apparaître à traiter')};}
function openTreatment(ede){if(!ensureWrite())return;
  const a=effectiveAnalysisForHerd(ede);const t=state.analysisTreatments.find(x=>x.id===key(String(ede),state.campaign))||a?.treatment||{};const autoFirst=firstIntentionForHerd(ede,a,t);const p=managementProposal(ede,a,t);
  openModal(`<h2>Traitement / assistant référentiel - ${esc(ede)}</h2><p>${a?.tested||0} dépistés · ${a?.positive||0} positif(s) · dernière MAJ ${fmtDate(a?.lastUpdate)}</p><div id="assistantDynamic">${firstIntentionHTML(ede,a,t)}${decisionHTML(p)}</div>
  <div class="card rule-inputs"><h3>Données utiles au moteur de gestion</h3><p class="help">La première intention est calculée automatiquement selon l'année / le référentiel et le caractère isolé ou non des non négatifs. Les champs ci-dessous affinent ensuite la proposition finale.</p><div class="form-grid">
  <div class="field"><label>Contexte</label><select id="trContext"><option value="surveillance" ${!t.context||t.context==='surveillance'?'selected':''}>Surveillance / prophylaxie</option><option value="clinical" ${t.context==='clinical'?'selected':''}>Clinique évocatrice</option><option value="intro_serology" ${t.context==='intro_serology'?'selected':''}>Introduction - sérologie non négative (Cas 5)</option><option value="intro_pcr" ${t.context==='intro_pcr'?'selected':''}>Introduction - séro négative/inconnue + PCR positive (Cas 6)</option><option value="intro_post" ${t.context==='intro_post'?'selected':''}>Contrôle post-introduction (Cas 7)</option></select></div>
  <div class="field"><label>Année / étape du référentiel</label><select id="trReferenceYear"><option value="1" ${String(t.referenceYear||autoFirst.year||1)==='1'?'selected':''}>Année 1</option><option value="2" ${String(t.referenceYear||autoFirst.year||'')==='2'?'selected':''}>Année 2</option><option value="3" ${String(t.referenceYear||autoFirst.year||'')==='3'?'selected':''}>Année 3</option><option value="4" ${Number(t.referenceYear||autoFirst.year||0)>=4?'selected':''}>Année 4 ou + / maintien</option></select><small class="help">Prérempli depuis la fiche/campagne, modifiable si nécessaire.</small></div>
  <div class="field"><label>Isolé / non isolé (calcul automatique)</label><input id="trIsolation" value="${esc(autoFirst.isolated===null?'À déterminer':autoFirst.isolated?'Isolé':'Non isolé')}" readonly></div>
  <div class="field"><label>Première intention retenue</label><select id="trFirstIntention">${referenceCaseOptions(t.firstIntentionCase||autoFirst.caseValue||'')}</select><small class="help">Proposée automatiquement ; tu peux la corriger manuellement.</small></div>
  <div class="field"><label>Situation sérologique</label><select id="trSerology"><option value="">Selon l'import / non négatifs saisis</option><option value="positive_mixed" ${t.serologySituation==='positive_mixed'?'selected':''}>Au moins 1 positif (± douteux)</option><option value="doubt_only" ${t.serologySituation==='doubt_only'?'selected':''}>Douteux uniquement, aucun positif</option></select></div>
  <div class="field"><label>IDC dans les 3 mois avant la prise de sang ?</label><select id="trIdc"><option value="false" ${!t.idcRecent?'selected':''}>Non / inconnu</option><option value="true" ${t.idcRecent?'selected':''}>Oui</option></select></div>
  <div class="field"><label>Sérologie au recontrôle PS2</label><select id="trRepeatSerology"><option value="">Non renseignée</option><option value="negative" ${t.repeatSerology==='negative'?'selected':''}>Négative</option><option value="doubtful" ${t.repeatSerology==='doubtful'?'selected':''}>Douteuse</option><option value="positive" ${t.repeatSerology==='positive'?'selected':''}>Positive</option></select></div>
  <div class="field"><label>PCR fèces</label><select id="trPcr"><option value="">Non faite / inconnue</option><option value="negative" ${t.pcrOutcome==='negative'?'selected':''}>Toutes PCR négatives</option><option value="positive" ${t.pcrOutcome==='positive'?'selected':''}>Au moins une PCR positive</option></select></div>
  <div class="field"><label>Ct PCR introduction (Cas 6)</label><select id="trPcrCt"><option value="">Non renseigné</option><option value="lt32" ${t.pcrCt==='lt32'?'selected':''}>Ct &lt; 32</option><option value="gt32" ${t.pcrCt==='gt32'?'selected':''}>Ct &gt; 32</option></select></div>
  <div class="field"><label>PCRe (si protocole concerné)</label><select id="trPcre"><option value="">Non applicable / inconnue</option><option value="negative" ${t.pcreOutcome==='negative'?'selected':''}>Négative</option><option value="positive_gt32" ${t.pcreOutcome==='positive_gt32'?'selected':''}>Positive Ct &gt; 32</option><option value="positive_lt32" ${t.pcreOutcome==='positive_lt32'?'selected':''}>Positive Ct &lt; 32</option></select></div>
  <div class="field"><label>Conclusion laboratoire de référence</label><select id="trLR"><option value="">Pas de conclusion LR</option><option value="presumed" ${t.lrConclusion==='presumed'?'selected':''}>Présumé non infecté</option><option value="suspect" ${t.lrConclusion==='suspect'?'selected':''}>Suspect</option><option value="infected" ${t.lrConclusion==='infected'?'selected':''}>Infecté</option><option value="genetic" ${t.lrConclusion==='genetic'?'selected':''}>Discordant - analyses génétiques</option></select></div>
  <div class="field"><label>Nb bovins conclus infectés depuis dernière prophylaxie</label><input id="trInfectedCount" type="number" min="0" value="${esc(t.infectedCount||'')}" placeholder="Si différent du nb importé"></div>
  <div class="field"><label>Réforme des infectés</label><select id="trReform"><option value="">À suivre / inconnu</option><option value="reformed" ${t.reformStatus==='reformed'?'selected':''}>Réformés dans le délai</option><option value="not_reformed" ${t.reformStatus==='not_reformed'?'selected':''}>Non réformés dans le délai</option></select></div>
  <div class="field"><label>Descendance N / N-1 réformée ?</label><select id="trDesc"><option value="">À suivre / non applicable</option><option value="yes" ${t.descendantsReformed==='yes'?'selected':''}>Oui</option><option value="no" ${t.descendantsReformed==='no'?'selected':''}>Non</option></select></div>
  </div></div>
  <div class="form-grid"><div class="field"><label>Date de traitement</label><input id="trDate" class="short-date" value="${esc(shortDateValue(t.treatmentDate||today()))}" placeholder="JJMMAA"></div><div class="field"><label>Qualification mise à jour ?</label><select id="trQual"><option value="false" ${!t.qualificationUpdated?'selected':''}>Non</option><option value="true" ${t.qualificationUpdated?'selected':''}>Oui</option></select></div><div class="field"><label>Positifs / non négatifs gérés ?</label><select id="trPos"><option value="false" ${!t.positivesManaged?'selected':''}>Non</option><option value="true" ${t.positivesManaged?'selected':''}>Oui</option></select></div><div class="field"><label>Commentaire / décision validée</label><textarea id="trCom">${esc(t.comment||'')}</textarea></div></div>
  <div class="actions"><button class="primary" id="saveTreatment">Enregistrer</button></div>`);
  const refresh=()=>{const draft=treatmentDraft(ede,t);const f=firstIntentionForHerd(ede,a,draft),p2=managementProposal(ede,a,draft);const iso=$('#trIsolation');if(iso)iso.value=f.isolated===null?'À déterminer':f.isolated?'Isolé':'Non isolé';const fi=$('#trFirstIntention');if(fi&&!fi.dataset.touched&&f.caseValue)fi.value=f.caseValue;const box=$('#assistantDynamic');if(box)box.innerHTML=firstIntentionHTML(ede,a,{...draft,firstIntentionCase:fi?.value||draft.firstIntentionCase})+decisionHTML(p2)};
  $$('.rule-inputs select,.rule-inputs input').forEach(el=>{el.onchange=refresh;el.oninput=refresh});if($('#trFirstIntention'))$('#trFirstIntention').onchange=e=>{e.target.dataset.touched='1';refresh()};refresh();
  $('#saveTreatment').onclick=async()=>{const obj=treatmentDraft(ede,t);await db.put('analysisTreatments',obj);state.analysisTreatments=await db.all('analysisTreatments');await touchHerd(ede,'Assistant référentiel mis à jour');closeModal();render();toast('Traitement / proposition enregistrés')};
}
function openCampaignEdit(id){if(!ensureWrite())return;const c=state.campaigns.find(x=>String(x.id)===String(id));if(!c)return toast('Campagne introuvable');openModal(`<h2>Modifier la campagne ${esc(c.campaign||'')}</h2><div class="form-grid"><div class="field"><label>Campagne</label><input id="ceCamp" value="${esc(c.campaign||'')}"></div><div class="field"><label>Mode</label><input id="ceMode" value="${esc(c.mode||'')}"></div><div class="field"><label>Protocole</label><input id="ceProtocol" value="${esc(c.protocol||'')}"></div><div class="field"><label>Année protocole / ancienneté</label><input id="ceYear" value="${esc(c.protocolYear||'')}"></div><div class="field"><label>Dépistage prévu</label><input id="ceScreen" value="${esc(c.screeningPlanned||'')}"></div><div class="field"><label>Méthode</label><input id="ceMethod" value="${esc(c.method||'')}"></div><div class="field"><label>Dépistés</label><input id="ceTested" type="number" value="${esc(c.tested||0)}"></div><div class="field"><label>Négatifs</label><input id="ceNeg" type="number" value="${esc(c.negative||0)}"></div><div class="field"><label>Douteux</label><input id="ceDoubt" type="number" value="${esc(c.doubtful||0)}"></div><div class="field"><label>Positifs</label><input id="cePos" type="number" value="${esc(c.positive||0)}"></div><div class="field"><label>Statut / qualification campagne</label><input id="ceStatus" value="${esc(c.status||c.situation||'')}"></div><div class="field full"><label>Commentaire</label><textarea id="ceComment">${esc(c.comment||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveCampaignEdit">Enregistrer</button></div>`);$('#saveCampaignEdit').onclick=async()=>{const obj={...c,campaign:$('#ceCamp').value.trim(),mode:$('#ceMode').value.trim(),protocol:$('#ceProtocol').value.trim(),protocolYear:$('#ceYear').value.trim(),screeningPlanned:$('#ceScreen').value.trim(),method:$('#ceMethod').value.trim(),tested:num($('#ceTested').value),negative:num($('#ceNeg').value),doubtful:num($('#ceDoubt').value),positive:num($('#cePos').value),status:$('#ceStatus').value.trim(),comment:$('#ceComment').value.trim()};await db.put('campaigns',obj);state.campaigns=await db.all('campaigns');await touchHerd(obj.ede,'Campagne modifiée');closeModal();render();toast('Campagne modifiée')}}
function openAnalysisForm(defaultEde='',editId=''){if(!ensureWrite())return;const old=editId?state.analysisLots.find(x=>String(x.id)===String(editId)&&x.manual):null;const ede0=old?.ede||defaultEde,camp0=old?.campaign||state.campaign,h=herdByEde(ede0)||{},c=currentCampaignRecord(ede0,camp0)||{},pop=old?.plannedPopulation||analysisPopulationForHerd(ede0,camp0);openModal(`<h2>${old?'Modifier':'Saisir'} une analyse manuellement</h2><p class="help">${old?'Corrige ici les valeurs de cette analyse.':'Pour les analyses qui ne remontent pas dans le fichier.'} La population prévue est proposée depuis la programmation de campagne et reste modifiable.</p><div class="form-grid"><div class="field"><label>EDE</label><input id="maEde" value="${esc(ede0)}"></div><div class="field"><label>Campagne</label><input id="maCamp" value="${esc(camp0)}"></div><div class="field"><label>Population prévue</label><select id="maPopulation"><option ${pop==='>24 mois'?'selected':''}>&gt;24 mois</option><option ${pop==='24-72 mois'?'selected':''}>24-72 mois</option><option ${!['>24 mois','24-72 mois'].includes(pop)?'selected':''}>À préciser</option></select></div><div class="field"><label>Nb bovins programmés</label><input id="maPlanned" type="number" min="0" value="${esc(old?.plannedCount??c.plannedCount??'')}"></div><div class="field"><label>Date prélèvement</label><input id="maDate" class="short-date" value="${esc(shortDateValue(old?.sampleDate||today()))}" placeholder="JJMMAA"></div><div class="field"><label>Nb dépistés</label><input id="maTested" type="number" min="0" value="${esc(old?.tested??'')}"></div><div class="field"><label>Nb positifs</label><input id="maPos" type="number" min="0" value="${esc(old?.positive??0)}"></div><div class="field"><label>Nb douteux</label><input id="maDoubt" type="number" min="0" value="${esc(old?.doubtful??0)}"></div><div class="field"><label>Nb hémolysés</label><input id="maHemolyzed" type="number" min="0" value="${esc(old?.hemolyzed??0)}"></div><div class="field"><label>Nb ininterprétables</label><input id="maUninterpretable" type="number" min="0" value="${esc(old?.uninterpretable??0)}"></div><div class="field"><label>Nb négatifs (calculé)</label><input id="maNeg" readonly value="${esc(old?.negative??0)}"></div><div class="field"><label>Taux de réalisation</label><div id="maCoverage" class="coverage-preview">—</div></div><div class="field"><label>Dossier laboratoire</label><input id="maLab" value="${esc(old?.labFile||'')}"></div><div class="field full"><label>Commentaire</label><textarea id="maComment">${esc(old?.comment||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveManualAnalysis">${old?'Enregistrer les modifications':'Enregistrer'}</button>${old?'<button class="danger" id="deleteManualAnalysis">Supprimer cette analyse</button>':''}</div>`);
  const refresh=()=>{const tested=num($('#maTested').value),pos=num($('#maPos').value),doubt=num($('#maDoubt').value),hem=num($('#maHemolyzed').value),unint=num($('#maUninterpretable').value),planned=num($('#maPlanned').value),neg=Math.max(0,tested-pos-doubt-hem-unint);$('#maNeg').value=neg;const rate=planned>0?tested/planned*100:null,ok=coverageRequirementSatisfied(planned,tested);$('#maCoverage').innerHTML=rate===null?'—':`<span class="${ok?'coverage-ok-text':'coverage-low-text'}"><b>${pct1(rate)}</b> · ${tested}/${planned}</span>${planned<=10?`<small> ${ok?'✓':'⚠'} tolérance : 1 bovin peut manquer</small>`:(!ok?'<small> ⚠ inférieur à 95 %</small>':'')}`};
  ['maTested','maPos','maDoubt','maHemolyzed','maUninterpretable','maPlanned'].forEach(id=>$('#'+id).addEventListener('input',refresh));
  const refreshPop=()=>{const ede=digits($('#maEde').value),camp=$('#maCamp').value.trim()||state.campaign,pop2=analysisPopulationForHerd(ede,camp);if(!old||ede!==String(old.ede)||camp!==String(old.campaign))$('#maPopulation').value=['>24 mois','24-72 mois'].includes(pop2)?pop2:'À préciser'};$('#maEde').addEventListener('change',refreshPop);$('#maCamp').addEventListener('change',refreshPop);refresh();
  $('#saveManualAnalysis').onclick=async()=>{const ede=digits($('#maEde').value),campaign=$('#maCamp').value.trim(),sampleDate=readShortDate('#maDate',{required:true,label:'Date prélèvement'}),tested=num($('#maTested').value),positive=num($('#maPos').value),doubtful=num($('#maDoubt').value),hemolyzed=num($('#maHemolyzed').value),uninterpretable=num($('#maUninterpretable').value),plannedCount=num($('#maPlanned').value),plannedPopulation=$('#maPopulation').value;if(sampleDate===null)return;if(!ede||!campaign||!sampleDate)return toast('EDE, campagne et date obligatoires');if(positive+doubtful+hemolyzed+uninterpretable>tested)return toast('La somme positifs + douteux + hémolysés + ininterprétables ne peut pas dépasser le nombre dépisté');const negative=Math.max(0,tested-positive-doubtful-hemolyzed-uninterpretable),hh=herdByEde(ede)||h,obj={...(old||{}),id:old?.id||key('manual',ede,campaign,sampleDate,Date.now()),dept:Number(hh.dept||ede.slice(0,2)),ede,campaign,sampleDate,tested,positive,doubtful,hemolyzed,uninterpretable,negative,plannedCount,plannedPopulation,animalsConcerned:tested,lastUpdate:today(),labFile:$('#maLab').value.trim(),manual:true,comment:$('#maComment').value.trim()};await db.put('analysisLots',obj);state.analysisLots=await db.all('analysisLots');await touchHerd(ede,old?'Analyse manuelle modifiée':'Analyse manuelle saisie');closeModal();render();toast(plannedCount>0&&!coverageRequirementSatisfied(plannedCount,tested)?(old?'Analyse modifiée · attention : réalisation insuffisante':'Analyse enregistrée · attention : réalisation insuffisante'):(old?'Analyse modifiée':'Analyse manuelle enregistrée'))};
  if(old&&$('#deleteManualAnalysis'))$('#deleteManualAnalysis').onclick=async()=>{if(!confirm('Supprimer cette analyse saisie manuellement ?'))return;await db.delete('analysisLots',old.id);state.analysisLots=await db.all('analysisLots');closeModal();render();toast('Analyse supprimée')};
}
function openReimbursementForm(ede){if(!ensureWrite())return;const h=herdByEde(ede);if(!h||Number(h.dept)!==32)return toast('Remboursements disponibles uniquement pour le Gers (32)');openModal(`<h2>Remboursement analyses — ${esc(h.name||ede)}</h2><div class="form-grid"><div class="field"><label>Facture reçue</label><select id="rbInvoice"><option ${h.invoiceReceived==='Non'?'selected':''}>Non</option><option ${h.invoiceReceived==='Oui'?'selected':''}>Oui</option></select></div><div class="field"><label>Date réception facture</label><input id="rbInvoiceDate" class="short-date" value="${esc(shortDateValue(h.invoiceReceivedDate||''))}" placeholder="JJMMAA"></div><div class="field"><label>Année de remboursement</label><select id="rbYear"><option value="">Non renseignée</option>${[1,2,3,4].map(x=>`<option value="${x}" ${String(h.reimbursementYear||'')===String(x)?'selected':''}>Année ${x} / 4</option>`).join('')}</select></div><div class="field"><label>Date réponse à la compta</label><input id="rbAccountingDate" class="short-date" value="${esc(shortDateValue(h.accountingReplyDate||''))}" placeholder="JJMMAA"></div></div><div class="actions"><button class="primary" id="saveReimbursement">Enregistrer</button></div>`);$('#saveReimbursement').onclick=async()=>{const d1=readShortDate('#rbInvoiceDate'),d2=readShortDate('#rbAccountingDate');if(d1===null||d2===null)return;const obj={...h,invoiceReceived:$('#rbInvoice').value,invoiceReceivedDate:d1,reimbursementYear:$('#rbYear').value,accountingReplyDate:d2,lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:'Remboursement mis à jour'};await db.put('herds',obj);state.herds=await db.all('herds');closeModal();render();toast('Remboursement enregistré')}}
function openHerdEdit(ede){
 if(!ensureWrite())return;const h=herdByEde(ede)||{ede},c=currentCampaignRecord(ede)||{};
 const nAgds=String(h.qualificationAgds||h.currentQualification||'').trim(),nSigal=String(h.qualificationSigalCurrent||h.qualificationAfterCampaign||sigalQualificationDisplay(h,c)||'').trim(),nStatus=String(h.statusOverride||statusForQualification(nAgds,nSigal)||'').trim();
 const prevAgds=String(h.previousAgds||'').trim(),prevSigal=String(h.previousSigal||h.qualificationNational||'').trim(),prevStatus=String(h.previousStatus||'').trim();
 const cats=qualificationCatalog(),agdsOpts=(v)=>['<option value="">Non renseigné</option>',...cats.map(q=>`<option value="${esc(q.agdsCode)}" ${norm(q.agdsCode)===norm(v)?'selected':''}>${esc(q.agdsCode+' - '+q.agdsLabel)}</option>`)].join('');
 const sigals=sigalCatalog(),sigalOpts=(v)=>['<option value="">Non renseigné</option>',...sigals.map(q=>`<option value="${esc(q.code)}" ${norm(q.code)===norm(v)?'selected':''}>${esc(q.code+(q.label?' - '+q.label:''))}</option>`),v&&!sigals.some(q=>norm(q.code)===norm(v))?`<option selected value="${esc(v)}">${esc(v)}</option>`:''].join('');
 const statOpts=(v)=>['<option value="">Non renseigné</option>',...STATUS_OPTIONS.map(x=>`<option ${norm(x)===norm(v)?'selected':''}>${esc(x)}</option>`)].join('');
 const vets=veterinarianDirectory(),vetNames=[...vets.map(v=>v.name),String(h.vet||'').trim()].filter((v,i,a)=>v&&a.indexOf(v)===i),vetOptions=['<option value="">Non renseigné</option>',...vetNames.map(v=>`<option value="${esc(v)}" ${v===String(h.vet||'').trim()?'selected':''}>${esc(v)}</option>`)].join('');
 const reimb=Number(h.dept)===32?`<div class="field"><label>Facture reçue</label><select id="ehInvoice"><option ${h.invoiceReceived==='Non'?'selected':''}>Non</option><option ${h.invoiceReceived==='Oui'?'selected':''}>Oui</option></select></div><div class="field"><label>Date réception facture</label><input id="ehInvoiceDate" class="short-date" value="${esc(shortDateValue(h.invoiceReceivedDate||''))}" placeholder="JJMMAA"></div><div class="field"><label>Année de remboursement</label><select id="ehReimbYear"><option value="">Non renseignée</option>${[1,2,3,4].map(x=>`<option value="${x}" ${String(h.reimbursementYear||'')===String(x)?'selected':''}>Année ${x} / 4</option>`).join('')}</select></div><div class="field"><label>Date réponse à la compta</label><input id="ehAccountingDate" class="short-date" value="${esc(shortDateValue(h.accountingReplyDate||''))}" placeholder="JJMMAA"></div>`:'';
 openModal(`<h2>Modifier la fiche éleveur - ${esc(ede)}</h2><div class="form-grid"><div class="field"><label>Nom</label><input id="ehName" value="${esc(h.name||'')}"></div><div class="field"><label>Vétérinaire</label><select id="ehVet">${vetOptions}</select></div><div class="field"><label>Mode</label><select id="ehMode"><option ${h.mode==='Garantie'?'selected':''}>Garantie</option><option ${h.mode==='Assainissement'?'selected':''}>Assainissement</option></select></div><div class="field"><label>Protocole</label><input id="ehProtocol" value="${esc(h.protocol||'1 bis')}"></div></div>
 <div class="card" style="margin-top:14px"><h3>N-1 · situation précédente</h3><div class="form-grid"><div class="field"><label>Qualification AGDS N-1</label><select id="ehPrevAgds">${agdsOpts(prevAgds)}</select></div><div class="field"><label>Qualification SIGAL N-1</label><select id="ehPrevSigal">${sigalOpts(prevSigal)}</select></div><div class="field"><label>Statut N-1</label><select id="ehPrevStatus">${statOpts(prevStatus)}</select></div><div class="field"><label>Campagne N-1</label><input id="ehPrevCampaign" value="${esc(h.previousCampaign||'')}"></div></div></div>
 <div class="card current-situation-card" style="margin-top:14px"><h3>N · situation actuelle</h3><p class="help">La qualification AGDS propose automatiquement le SIGAL, le statut et N+1. Toutes les valeurs restent modifiables.</p><div class="form-grid"><div class="field"><label>Qualification AGDS N</label><select id="ehAgds">${agdsOpts(nAgds)}</select></div><div class="field"><label>Qualification SIGAL N</label><select id="ehSigal">${sigalOpts(nSigal)}</select><small class="help">Catalogue SIGAL séparé : code + libellé, différent d’AGDS.</small></div><div class="field"><label>Statut N</label><select id="ehStatus">${statOpts(nStatus)}</select></div><div class="field"><label>Campagne N</label><input id="ehCurrentCampaign" value="${esc(h.currentStatusCampaign||state.campaign)}"></div></div></div>
 <div class="card" style="margin-top:14px"><h3>N+1 · suite prévue</h3><div class="field"><label>Type de dépistage N+1</label><input id="ehNext" value="${esc(h.nextScreeningOverride||nextScreeningFromHistory(ede))}"></div></div>
 <div class="form-grid" style="margin-top:14px">${reimb}<div class="field full"><label>Commentaire / pourquoi cette situation</label><textarea id="ehComment">${esc(h.comment||h.currentSituation||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveHerdEdit">Enregistrer</button></div>`);
 const applyDefaults=()=>{const ag=$('#ehAgds').value,mSig=mappedSigalForAgds(ag),mSt=mappedStatusForAgds(ag),mNx=mappedNextForAgds(ag);if(mSig)$('#ehSigal').value=mSig;if(mSt)$('#ehStatus').value=mSt;if(mNx)$('#ehNext').value=mNx};$('#ehAgds').onchange=applyDefaults;
 $('#saveHerdEdit').onclick=async()=>{const agds=$('#ehAgds').value.trim(),sigal=$('#ehSigal').value.trim();const newComment=$('#ehComment').value.trim();const obj={...h,name:$('#ehName').value.trim(),vet:$('#ehVet').value,mode:$('#ehMode').value,protocol:$('#ehProtocol').value.trim(),previousAgds:$('#ehPrevAgds').value.trim(),previousSigal:$('#ehPrevSigal').value.trim(),previousStatus:$('#ehPrevStatus').value.trim(),previousCampaign:$('#ehPrevCampaign').value.trim(),currentQualification:agds,qualificationAgds:agds,qualificationSigalCurrent:sigal,statusOverride:$('#ehStatus').value.trim(),currentStatusCampaign:$('#ehCurrentCampaign').value.trim(),nextScreeningOverride:$('#ehNext').value.trim(),comment:newComment,currentSituation:newComment,lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:'Fiche situation modifiée'};if(Number(h.dept)===32){obj.invoiceReceived=$('#ehInvoice').value;obj.invoiceReceivedDate=readShortDate('#ehInvoiceDate')??h.invoiceReceivedDate;obj.reimbursementYear=$('#ehReimbYear').value;obj.accountingReplyDate=readShortDate('#ehAccountingDate')??h.accountingReplyDate}await db.put('herds',obj);state.herds=await db.all('herds');closeModal();render();toast('Fiche éleveur modifiée')};
}
function statusHistoryHTML(h){const rows=Array.isArray(h.statusHistory)?h.statusHistory.map((x,i)=>({...x,_i:i})).sort((a,b)=>String(b.date||b.campaign||'').localeCompare(String(a.date||a.campaign||''))):[];return `<div class="card" style="margin-top:14px"><div class="page-head"><div><h3>Historique du statut</h3><p>Conserve les attributions, suspensions et rétablissements sans effacer les étapes précédentes.</p></div><button class="ghost" id="btnAddStatusEvent">+ Ajouter un événement</button></div>${rows.length?`<div class="table-wrap"><table><thead><tr><th>Statut</th><th>Date / campagne</th><th>Qualification AGDS</th><th>SIGAL</th><th>Motif</th><th></th></tr></thead><tbody>${rows.map((x,i)=>`<tr><td><b>${esc(x.status||'')}</b></td><td>${esc(x.date?fmtDate(x.date):(x.campaign||''))}</td><td>${esc(qualFull(x.agds||'','agds'))}</td><td>${esc(qualFull(x.sigal||'','sigal')||x.sigal||'')}</td><td>${esc(x.reason||'')}</td><td><button class="mini-btn edit-status-event" data-idx="${x._i}">Modifier</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Aucun événement enregistré.</div>'}</div>`}
function openStatusEventForm(ede,idx=-1){if(!ensureWrite())return;const h=herdByEde(ede)||{ede},arr=Array.isArray(h.statusHistory)?[...h.statusHistory]:[],old=idx>=0?arr[idx]:{},cats=qualificationCatalog(),sigs=sigalCatalog();openModal(`<h2>${idx>=0?'Modifier':'Ajouter'} un événement de statut</h2><div class="form-grid"><div class="field"><label>Statut</label><select id="seStatus"><option value="">Non renseigné</option>${STATUS_OPTIONS.map(x=>`<option ${norm(x)===norm(old.status)?'selected':''}>${esc(x)}</option>`).join('')}</select></div><div class="field"><label>Date</label><input id="seDate" class="short-date" value="${esc(shortDateValue(old.date||''))}" placeholder="JJMMAA"></div><div class="field"><label>Campagne</label><input id="seCampaign" value="${esc(old.campaign||'')}"></div><div class="field"><label>Qualification AGDS</label><select id="seAgds"><option value="">Non renseigné</option>${cats.map(q=>`<option value="${esc(q.agdsCode)}" ${norm(q.agdsCode)===norm(old.agds)?'selected':''}>${esc(q.agdsCode+' - '+q.agdsLabel)}</option>`).join('')}</select></div><div class="field"><label>Qualification SIGAL</label><select id="seSigal"><option value="">Non renseigné</option>${sigs.map(q=>`<option value="${esc(q.code)}" ${norm(q.code)===norm(old.sigal)?'selected':''}>${esc(q.code+(q.label?' - '+q.label:''))}</option>`).join('')}</select></div><div class="field full"><label>Motif / commentaire</label><textarea id="seReason">${esc(old.reason||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveStatusEvent">Enregistrer</button>${idx>=0?'<button class="danger" id="deleteStatusEvent">Supprimer</button>':''}</div>`);$('#seAgds').onchange=()=>{const a=$('#seAgds').value,m=mappedSigalForAgds(a),st=mappedStatusForAgds(a);if(m)$('#seSigal').value=m;if(st)$('#seStatus').value=st};$('#saveStatusEvent').onclick=async()=>{const ev={status:$('#seStatus').value,date:(readShortDate('#seDate')??old.date??''),campaign:$('#seCampaign').value.trim(),agds:$('#seAgds').value,sigal:$('#seSigal').value,reason:$('#seReason').value.trim()};if(idx>=0)arr[idx]=ev;else arr.push(ev);await db.put('herds',{...h,statusHistory:arr});state.herds=await db.all('herds');closeModal();render();toast('Historique du statut mis à jour')};if(idx>=0&&$('#deleteStatusEvent'))$('#deleteStatusEvent').onclick=async()=>{if(!confirm('Supprimer cet événement ?'))return;arr.splice(idx,1);await db.put('herds',{...h,statusHistory:arr});state.herds=await db.all('herds');closeModal();render()}}

function openNNForm(defaultEde='',editId=''){if(!ensureWrite())return;const old=editId?state.nonnegatives.find(x=>String(x.id)===String(editId)):null,n=old||{ede:defaultEde,campaign:state.campaign,date:today(),resultContext:'Prophylaxie'};openModal(`<h2>${old?'Modifier':'Ajouter / suivre'} un non négatif</h2><div class="form-grid"><div class="field"><label>EDE</label><input id="nnEde" value="${esc(n.ede||defaultEde)}"></div><div class="field"><label>Animal</label><input id="nnAnimal" value="${esc(n.animalId||'')}"></div><div class="field"><label>Campagne</label><input id="nnCamp" value="${esc(n.campaign||state.campaign)}"></div><div class="field"><label>Contexte du résultat</label><select id="nnContext"><option value="Prophylaxie" ${!isOutOfProphy(n)&&!norm(n.resultContext).includes('introduction')&&!norm(n.resultContext).includes('clinique')?'selected':''}>Prophylaxie</option><option value="Hors prophylaxie" ${isOutOfProphy(n)?'selected':''}>Hors prophylaxie</option><option value="Introduction" ${norm(n.resultContext).includes('introduction')?'selected':''}>Introduction</option><option value="Clinique / diagnostic" ${norm(n.resultContext).includes('clinique')||norm(n.resultContext).includes('diagnostic')?'selected':''}>Clinique / diagnostic</option></select></div><div class="field"><label>Résultat sérologique</label><select id="nnRes"><option value="" ${!n.result?'selected':''}>Non réalisée / non concernée</option><option ${n.result==='Positif'?'selected':''}>Positif</option><option ${n.result==='Douteux'?'selected':''}>Douteux</option><option ${n.result==='Non négatif'?'selected':''}>Non négatif</option></select></div><div class="field"><label>Mère déjà connue non négative ?</label><select id="nnMotherKnown"><option value="">Inconnu / automatique</option><option value="Oui" ${(n.motherKnownNonNegative||n.motherKnownPositive)==='Oui'?'selected':''}>Oui</option><option value="Non" ${(n.motherKnownNonNegative||n.motherKnownPositive)==='Non'?'selected':''}>Non</option></select></div><div class="field"><label>PCR fèces</label><select id="nnPcr"><option value="" ${!n.pcrResult?'selected':''}>Non faite / inconnue</option><option ${n.pcrResult==='Négative'?'selected':''}>Négative</option><option ${n.pcrResult==='Positive'?'selected':''}>Positive</option></select></div><div class="field"><label>Sérologie PS2</label><select id="nnPS2"><option value="">Non faite / inconnue</option><option ${n.repeatSerology==='Négative'?'selected':''}>Négative</option><option ${n.repeatSerology==='Douteuse'?'selected':''}>Douteuse</option><option ${n.repeatSerology==='Positive'?'selected':''}>Positive</option></select></div><div class="field"><label>Recontrôle / LR</label><select id="nnFollowup"><option value="">Non renseigné</option><option value="Recontrôle non fait / absent" ${n.followupStatus==='Recontrôle non fait / absent'?'selected':''}>Recontrôle non fait / absent</option><option value="Recontrôle effectué" ${n.followupStatus==='Recontrôle effectué'?'selected':''}>Recontrôle effectué</option><option value="Dossier transmis au LR" ${n.followupStatus==='Dossier transmis au LR'?'selected':''}>Dossier transmis au LR</option><option value="Conclusion LR reçue" ${n.followupStatus==='Conclusion LR reçue'?'selected':''}>Conclusion LR reçue</option></select></div><div class="field"><label>Conclusion LR / finale</label><select id="nnConclusion"><option value="">À conclure</option><option ${n.conclusion==='Présumé non infecté'?'selected':''}>Présumé non infecté</option><option ${n.conclusion==='Suspect'?'selected':''}>Suspect</option><option ${n.conclusion==='Infecté'?'selected':''}>Infecté</option><option ${n.conclusion==='Discordant - analyses génétiques'?'selected':''}>Discordant - analyses génétiques</option></select></div><div class="field"><label>Réforme</label><select id="nnReform"><option value="">À suivre</option><option ${n.reformStatus==='Réformé'?'selected':''}>Réformé</option><option ${n.reformStatus==='Non réformé'?'selected':''}>Non réformé</option></select></div><div class="field"><label>Présence</label><input value="${esc(effectiveAnimalData(n).presence)}" readonly><small class="help">Automatique : sans date de sortie = présent.</small></div><div class="field"><label>Date sortie</label><input id="nnExitDate" class="short-date" value="${esc(shortDateValue(n.exitDate||''))}" placeholder="JJMMAA"></div><div class="field"><label>Cause sortie</label><select id="nnExitCause"><option value=""></option>${['Élevage','Boucherie','Mort','Héritage','Autoconsommation'].map(x=>`<option ${n.exitCause===x?'selected':''}>${x}</option>`).join('')}</select></div><div class="field"><label>Date résultat / notification</label><input id="nnDate" class="short-date" value="${esc(shortDateValue(n.date||today()))}" placeholder="JJMMAA"></div><div class="field"><label>Cas du référentiel</label><select id="nnReferenceCase">${referenceCaseOptions(n.referenceCase||firstIntentionForHerd(n.ede||defaultEde,effectiveAnalysisForHerd(n.ede||defaultEde),{}).caseValue||'')}</select><small class="help">Liste normalisée pour éviter les libellés différents.</small></div><div class="field full"><label>Cas de gestion / décision</label><textarea id="nnDecision">${esc(n.managementDecision||n.decision||'')}</textarea></div><div class="field"><label>Contrôle N+1 requis ?</label><select id="nnN1"><option value=""></option><option ${n.controlN1==='Oui'?'selected':''}>Oui</option><option ${n.controlN1==='Non'?'selected':''}>Non</option></select></div><div class="field full"><label>Commentaire</label><textarea id="nnCom">${esc(n.comment||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveNN">Enregistrer</button>${old?'<button class="danger" id="deleteNN">Supprimer</button>':''}</div>`);$('#saveNN').onclick=async()=>{const ede=$('#nnEde').value.trim(),animalId=digits($('#nnAnimal').value);if(!ede||!animalId)return toast('EDE et animal obligatoires');const context=$('#nnContext').value,pcr=$('#nnPcr').value,serology=$('#nnRes').value;if(!old&&!serology&&!pcr)return toast('Renseigner au moins une sérologie ou une PCR pour créer un nouveau non négatif');const exitDate=readShortDate('#nnExitDate'),resultDate=readShortDate('#nnDate');if(exitDate===null||resultDate===null)return;const obj={...n,id:old?.id||key($('#nnCamp').value,ede,animalId,resultDate||today()),campaign:$('#nnCamp').value,ede,animalId,resultContext:context,result:serology,motherKnownNonNegative:$('#nnMotherKnown').value,pcrResult:pcr,repeatSerology:$('#nnPS2').value,followupStatus:$('#nnFollowup').value,conclusion:$('#nnConclusion').value,reformStatus:$('#nnReform').value,presence:exitDate?'Sorti':'Présent',exitDate,exitCause:$('#nnExitCause').value,date:resultDate||n.date||'',referenceCase:$('#nnReferenceCase').value,managementDecision:$('#nnDecision').value.trim(),controlN1:$('#nnN1').value,comment:$('#nnCom').value};if(isOutOfProphy(obj)&&obj.pcrResult==='Positive'&&!obj.conclusion)obj.conclusion='Infecté';await db.put('nonnegatives',obj);state.nonnegatives=await db.all('nonnegatives');await touchHerd(ede,'Non négatif mis à jour');closeModal();render();toast(isOutOfProphy(obj)&&obj.pcrResult==='Positive'?'PCR positive hors prophylaxie enregistrée · statut suspendu':'Non négatif enregistré')};if(old&&$('#deleteNN'))$('#deleteNN').onclick=async()=>{if(!confirm('Supprimer ce non négatif ?'))return;await db.delete('nonnegatives',old.id);state.nonnegatives=await db.all('nonnegatives');closeModal();render()}}
function openDescForm(defaultEde='',editId=''){if(!ensureWrite())return;const old=editId?state.descendants.find(x=>String(x.id)===String(editId)):null,d=old||{ede:defaultEde,campaign:state.campaign},e=effectiveAnimalData(d);openModal(`<h2>${old?'Modifier':'Ajouter'} un descendant</h2><div class="form-grid"><div class="field"><label>EDE</label><input id="dEde" value="${esc(d.ede||defaultEde)}"></div><div class="field"><label>Campagne</label><input id="dCamp" value="${esc(d.campaign||state.campaign)}"></div><div class="field"><label>N° descendant</label><input id="dAnimal" value="${esc(d.animalId||'')}"></div><div class="field"><label>N° mère</label><input id="dMother" value="${esc(e.motherId||'')}"></div><div class="field"><label>Date naissance</label><input id="dBirth" class="short-date" value="${esc(shortDateValue(e.birthDate||''))}" placeholder="JJMMAA"></div><div class="field"><label>Date sortie</label><input id="dExit" class="short-date" value="${esc(shortDateValue(e.exitDate||''))}" placeholder="JJMMAA"></div><div class="field"><label>Résultat / contrôle</label><input id="dResult" value="${esc(d.result||d.control||'')}"></div><div class="field"><label><input id="dExcinAgds" type="checkbox" ${d.excinAgds?'checked':''}> EXCME AGDS</label><small class="help">Événement descendant EXCME détecté automatiquement lorsqu’il est présent dans l’export AGDS.</small></div><div class="field"><label><input id="dExcinClosed" type="checkbox" ${d.excinClosed?'checked':''}> EXCME clôturée</label></div><div class="field full"><label>Commentaire</label><textarea id="dComment">${esc(d.comment||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveDesc">Enregistrer</button>${old?'<button class="danger" id="deleteDesc">Supprimer</button>':''}</div>`);const fill=()=>{const a=animalIndex().get(String(digits($('#dAnimal').value)));if(a){if(!$('#dMother').value)$('#dMother').value=a.motherId||'';if(!$('#dBirth').value)$('#dBirth').value=shortDateValue(a.birthDate||'');if(!$('#dExit').value&&a.exitDate)$('#dExit').value=shortDateValue(a.exitDate)}};$('#dAnimal').onchange=fill;$('#saveDesc').onclick=async()=>{fill();const ede=$('#dEde').value.trim(),animalId=digits($('#dAnimal').value);if(!ede||!animalId)return toast('EDE et descendant obligatoires');const birthDate=readShortDate('#dBirth'),exitDate=readShortDate('#dExit');if(birthDate===null||exitDate===null)return;const obj={...d,id:old?.id||key(ede,animalId,Date.now()),ede,campaign:$('#dCamp').value||state.campaign,motherId:digits($('#dMother').value),animalId,birthDate,presence:exitDate?'Sorti':'Présent',exitDate,result:$('#dResult').value.trim(),excinAgds:$('#dExcinAgds').checked,excinClosed:$('#dExcinClosed').checked,comment:$('#dComment').value.trim()};await db.put('descendants',obj);state.descendants=await db.all('descendants');await touchHerd(ede,'Descendant mis à jour');closeModal();render();toast('Descendant enregistré')};if(old&&$('#deleteDesc'))$('#deleteDesc').onclick=async()=>{if(!confirm('Supprimer ce descendant ?'))return;await db.delete('descendants',old.id);state.descendants=await db.all('descendants');closeModal();render()}}
function openIntroForm(defaultEde='',editId=''){if(!ensureWrite())return;const h=herdByEde(defaultEde);if(h&&!norm(h.mode).includes('garantie'))return toast('Les introductions sont suivies uniquement pour les cheptels Garantie');const old=editId?state.introductions.find(x=>String(x.id)===String(editId)):null,i=old||{ede:defaultEde},e=effectiveAnimalData(i);openModal(`<h2>${old?'Modifier':'Ajouter'} une introduction</h2><div class="form-grid"><div class="field"><label>EDE</label><input id="iEde" value="${esc(i.ede||defaultEde)}"></div><div class="field"><label>N° bovin</label><input id="iAnimal" value="${esc(i.animalId||'')}"></div><div class="field"><label>Date introduction</label><input id="iDate" class="short-date" value="${esc(shortDateValue(i.entryDate||i.introductionDate||''))}" placeholder="JJMMAA"></div><div class="field"><label>Date sortie de cet épisode</label><input id="iExitDate" class="short-date" value="${esc(shortDateValue(i.episodeExitDate||i.exitDate||''))}" placeholder="JJMMAA"><small class="help">Laisser vide si le bovin est toujours présent pour cette introduction.</small></div><div class="field"><label>Date naissance</label><input id="iBirth" class="short-date" value="${esc(shortDateValue(e.birthDate||''))}" placeholder="JJMMAA"></div><div class="field"><label>18 mois le</label><input id="i18" value="${esc(fmtDate(addMonths(e.birthDate,18)))}" readonly></div><div class="field"><label>PCR introduction</label><input id="iPcr" value="${esc(i.pcr||i.pcrResult||'')}"></div><div class="field"><label>Sérologie introduction</label><input id="iSero" value="${esc(i.serology||i.serologyResult||'')}"></div><div class="field"><label>Résultat / contrôle</label><input id="iResult" value="${esc(i.result||i.control||'')}"></div><div class="field"><label><input id="iExcinAgds" type="checkbox" ${i.excinAgds?'checked':''}> EXCIN AGDS</label></div><div class="field"><label><input id="iExcinClosed" type="checkbox" ${i.excinClosed?'checked':''}> EXCIN clôturée</label></div><div class="field full"><label>Commentaire</label><textarea id="iComment">${esc(i.comment||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveIntro">Enregistrer</button>${old?'<button class="danger" id="deleteIntro">Supprimer</button>':''}</div>`);const fill=()=>{const a=animalIndex().get(String(digits($('#iAnimal').value)));if(a&&!$('#iBirth').value)$('#iBirth').value=shortDateValue(a.birthDate||'');$('#i18').value=fmtDate(addMonths($('#iBirth').value,18))};$('#iAnimal').onchange=fill;$('#iBirth').onchange=fill;$('#saveIntro').onclick=async()=>{fill();const ede=$('#iEde').value.trim(),animalId=digits($('#iAnimal').value),entryDate=readShortDate('#iDate'),birthDate=readShortDate('#iBirth');if(entryDate===null||birthDate===null)return;if(!ede||!animalId)return toast('EDE et bovin obligatoires');const hh=herdByEde(ede);if(hh&&!norm(hh.mode).includes('garantie'))return toast('Introduction refusée : le cheptel n’est pas en Garantie');const obj={...i,id:old?.id||key(ede,animalId,entryDate||Date.now()),ede,animalId,entryDate,birthDate,pcr:$('#iPcr').value.trim(),serology:$('#iSero').value.trim(),result:$('#iResult').value.trim(),excinAgds:$('#iExcinAgds').checked||closing,excinClosed:closing,agdsEventEnd:closing?(episodeExitDate||i.agdsEventEnd||''):(i.agdsEventEnd||''),comment:$('#iComment').value.trim()};await db.put('introductions',obj);state.introductions=await db.all('introductions');await touchHerd(ede,'Introduction mise à jour');closeModal();render();toast('Introduction enregistrée')};if(old&&$('#deleteIntro'))$('#deleteIntro').onclick=async()=>{if(!confirm('Supprimer cette introduction ?'))return;await db.delete('introductions',old.id);state.introductions=await db.all('introductions');closeModal();render()}}
function openAnimalsModal(ede){const rows=activeAnimals(ede);openModal(`<h2>Animaux du cheptel ${esc(ede)}</h2><p class="help">Données issues du dernier import animaux. Elles servent automatiquement à la présence, aux sorties et aux liens mère-descendant.</p>${animalTable(rows.slice(0,1000))}`)}
function exportFullExcel(){if(!window.XLSX)return toast('Bibliothèque Excel indisponible. Ouvrir l’application avec internet puis réessayer.');const wb=XLSX.utils.book_new(),add=(name,rows)=>{const cleaned=(rows||[]).map(r=>{const o={};for(const [k,v] of Object.entries(r||{})){if(k==='raw')continue;o[k]=v instanceof Date?v.toISOString():v}return o});const ws=XLSX.utils.json_to_sheet(cleaned.length?cleaned:[{Info:'Aucune donnée'}]);XLSX.utils.book_append_sheet(wb,ws,name.slice(0,31))};add('CHEPTELS',state.herds);add('CAMPAGNES',state.campaigns);add('NON_NEGATIFS',state.nonnegatives);add('DESCENDANTS',state.descendants);add('INTRODUCTIONS',state.introductions);add('ANIMAUX',state.animals);add('ANALYSES_LOTS',state.analysisLots);add('TRAITEMENTS',state.analysisTreatments);add('PARAMETRES',[{Campagne_active:state.campaign,Version:APP_VERSION,Date_export:new Date().toISOString()}]);XLSX.writeFile(wb,`Sauvegarde_Paratuberculose_GDS_32_65_${today()}.xlsx`);toast('Sauvegarde Excel créée')}



async function applyEnd2526QualificationFix(){
  if(state.meta.end2526QualificationFix==='1.2.37')return;
  const seed=window.PTB_BUNDLED_HISTORY||null;
  if(!seed||!Array.isArray(seed.herds))return;
  const byEde=new Map(seed.herds.map(h=>[String(h.ede),h]));
  const updates=[];
  for(const h of state.herds){
    const src=byEde.get(String(h.ede)); if(!src)continue;
    const oldAgds=String(h.qualificationAgds||h.currentQualification||'').trim();
    const oldSigal=canonicalSigal(h.qualificationSigalCurrent||h.qualificationNational||'');
    const expectedPrevAgds=String(src.previousAgds||'').trim();
    const expectedPrevSigal=canonicalSigal(src.previousSigal||'');
    // Correction ciblée : on ne remplace automatiquement la situation N que si la fiche
    // porte encore les valeurs de début de campagne 25/26 (ou une valeur vide).
    const looksLikeOldStart=!oldAgds||norm(oldAgds)===norm(expectedPrevAgds)||!oldSigal||norm(oldSigal)===norm(expectedPrevSigal);
    if(!looksLikeOldStart)continue;
    const obj={...h,
      previousCampaign:src.previousCampaign||h.previousCampaign||'2024/2025',
      previousAgds:src.previousAgds||h.previousAgds||'',
      previousSigal:src.previousSigal||h.previousSigal||'',
      currentQualification:src.currentQualification||src.qualificationAgds||h.currentQualification||'',
      qualificationAgds:src.qualificationAgds||src.currentQualification||h.qualificationAgds||'',
      qualificationSigalCurrent:src.qualificationSigalCurrent||h.qualificationSigalCurrent||'',
      qualificationNational:src.qualificationNational||h.qualificationNational||'',
      qualificationAfterCampaign:src.qualificationAfterCampaign||h.qualificationAfterCampaign||'',
      statusOverride:src.statusOverride||h.statusOverride||'',
      currentStatusCampaign:'2025/2026',
      qualificationUpdateSource:'Fin campagne 2025/2026 – fichier engagés (qualification après prophylaxie / MAJ dossier)'
    };
    // Conserve les événements manuels et remplace seulement l'ancien événement généré de situation actuelle.
    const hist=Array.isArray(h.statusHistory)?h.statusHistory.map(x=>({...x})):[];
    const kept=hist.filter(e=>!(String(e.campaign)==='2025/2026'&&String(e.reason||'').startsWith('Situation actuelle issue des fiches Excel')));
    const seedCurrent=(Array.isArray(src.statusHistory)?src.statusHistory:[]).find(e=>String(e.campaign)==='2025/2026'&&String(e.reason||'').startsWith('Situation de fin de campagne 2025/2026'));
    if(seedCurrent&&!kept.some(e=>String(e.campaign)==='2025/2026'&&norm(e.agds)===norm(seedCurrent.agds)&&norm(canonicalSigal(e.sigal))===norm(canonicalSigal(seedCurrent.sigal))&&norm(e.status)===norm(seedCurrent.status)))kept.push({...seedCurrent});
    obj.statusHistory=kept;
    updates.push(obj);
  }
  if(updates.length)await db.bulkPut('herds',updates);
  await setMeta('end2526QualificationFix','1.2.37');
  if(updates.length)await loadState();
}

async function restoreBundledHistory(opts={}){
  const silent=!!opts.silent, force=!!opts.force;
  try{
    if(!silent&&force&&!confirm('Restaurer l’historique initial complet ? Les données historiques locales seront remplacées par la base fournie avec l’application.'))return;
    if(!silent)toast('Restauration de l’historique initial…');
    let seed=window.PTB_BUNDLED_HISTORY||null;
    if(!seed){
      const r=await fetch('./migration/history_seed.json',{cache:'no-store'});
      if(!r.ok)throw new Error('Base historique intégrée introuvable');
      seed=await r.json();
    }
    if(!seed||!Array.isArray(seed.herds)||!Array.isArray(seed.campaigns))throw new Error('Base historique intégrée invalide');
    for(const store of ['herds','campaigns','nonnegatives','descendants','introductions']){
      await db.clear(store);
      const arr=Array.isArray(seed[store])?seed[store]:[];
      if(arr.length)await db.bulkPut(store,arr);
    }
    // IMPORTANT : l'historique initial ne doit jamais effacer les analyses de campagne ni les traitements déjà validés.
    // On conserve donc analysisLots et analysisTreatments tels quels.
    await db.clear('animals'); if(Array.isArray(seed.animals)&&seed.animals.length)await db.bulkPut('animals',seed.animals)
    await setMeta('currentCampaign','2025/2026');
    await setMeta('campaignUserSet',false);
    await setMeta('bundledHistoryLoaded',APP_VERSION);
    await setMeta('historyCounts',{herds:(seed.herds||[]).length,campaigns:(seed.campaigns||[]).length,nonnegatives:(seed.nonnegatives||[]).length,descendants:(seed.descendants||[]).length,introductions:(seed.introductions||[]).length});
    await loadState();
    if(!silent){render();toast(`Historique restauré : ${state.herds.length} éleveurs, ${state.campaigns.length} campagnes`)}
  }catch(e){console.error(e);if(!silent)toast('Historique : '+e.message);else throw e}
}

async function importBundledHistory(opts={}){const silent=!!opts.silent;return restoreBundledHistory({silent,force:false})}
async function handleImport(type,file){if(!ensureWrite())return;try{toast(`Import de ${file.name}…`);let recap=null;if(type==='migration')await importExcel(file);else if(type==='bo232'||type==='bo265')await importBO2(file,type==='bo232'?32:65);else if(type.startsWith('animals'))await importAnimals(file,type.endsWith('32')?32:65);else if(type==='trackingDesc'||type==='trackingIntro')await importTrackingFile(file,type==='trackingDesc'?'descendants':'introductions');else if(type.startsWith('ctrlProphy'))recap=await importCtrlProphy(file,type.endsWith('32')?32:65);else recap=await importAnalysis(file,type.endsWith('32')?32:65);if(!(type==='bo232'||type==='bo265')){await loadState();render();if(recap?.kind==='ctrlProphy')showCtrlProphyImportRecap_v1109(recap);else if(recap?.kind==='analysis')showAnalysisImportRecap_v1107(recap);else toast('Import terminé')}}catch(e){console.error(e);toast('Erreur import : '+e.message)}}
function readFile(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsArrayBuffer(file)})}
function sheetObjects(wb,name){const sh=wb.Sheets[name];if(!sh)return[];return XLSX.utils.sheet_to_json(sh,{defval:'',raw:false,dateNF:'dd/mm/yyyy'})}
function pick(o,...keys){for(const k of keys){const found=Object.keys(o).find(x=>norm(x)===norm(k));if(found!==undefined&&o[found]!==''&&o[found]!=null)return o[found]}return''}
function pickContains(o,...parts){const ps=parts.map(norm).filter(Boolean);const found=Object.keys(o).find(k=>ps.every(p=>norm(k).includes(p)));return found!==undefined&&o[found]!==''&&o[found]!=null?o[found]:''}
function parseFrenchDate(v){if(!v)return'';const iso=dateISO(v);return iso?`${iso}T00:00:00.000Z`:v}
async function importExcel(file){if(!window.XLSX)throw new Error('Bibliothèque Excel indisponible : connexion internet nécessaire au premier import.');const data=await readFile(file),w=XLSX.read(data,{type:'array',cellDates:true});
  const herds=sheetObjects(w,'CHEPTELS').map((r,i)=>{const ede=digits(pick(r,'N° cheptel','N° EDE','N° cheptel / EDE'));return{id:ede||`herd${i}`,ede,dept:Number(pick(r,'Dépt','Département'))||Number(ede.slice(0,2)),name:pick(r,'Nom','Éleveur'),commune:pick(r,'Commune'),mode:pick(r,'Mode suivi','Mode de suivi'),protocol:pick(r,'Protocole'),vet:pick(r,'Vétérinaire'),currentQualification:pick(r,'Qualif AGDS actuelle','Qualification actuelle','Qualif après campagne','Situation garantie','Qualification AGDS'),qualificationAgds:pick(r,'Qualif AGDS actuelle','Qualification AGDS'),qualificationNational:pick(r,'Qualif logiciel national actuelle','Qualification logiciel national'),qualificationAfterCampaign:pick(r,'Qualif sigal suite réa prophy et MAJ dossier','Qualif SIGAL suite réa prophy et MAJ dossier','Qualification après campagne','Qualif après campagne'),raw:r}}).filter(x=>x.ede);
  const campaigns=sheetObjects(w,'CAMPAGNES').map((r,i)=>{const ede=digits(pick(r,'N° cheptel','N° EDE'));const camp=pick(r,'Campagne');return repairLegacyHistoryRecord({id:key(camp,ede,i),campaign:camp,ede,dept:Number(pick(r,'Dépt')),name:pick(r,'Nom'),mode:pick(r,'Mode suivi'),situation:pick(r,'Situation garantie'),protocol:pick(r,'Protocole'),protocolYear:pick(r,'Année protocole / ancienneté'),screeningPlanned:pick(r,'Dépistage prévu'),method:pick(r,'Méthode'),tested:num(pick(r,'Nb dépistés')),negative:num(pick(r,'Nb négatifs')),doubtful:num(pick(r,'Nb douteux')),positive:num(pick(r,'Nb positifs')),status:pick(r,'Qualif / statut campagne'),campaignDate:parseFrenchDate(pick(r,'Date campagne')),comment:pick(r,'Commentaires / source'),raw:r})}).filter(x=>x.ede&&x.campaign);
  const nns=sheetObjects(w,'NON_NEGATIFS').map((r,i)=>{const ede=digits(pick(r,'N° cheptel','N° EDE')),animalId=digits(pick(r,'N° bovin','Animal','Identifiant bovin'));const camp=pick(r,'Campagne');return{id:key(camp,ede,animalId,i),campaign:camp,dept:Number(pick(r,'Dépt')),ede,animalId,result:pick(r,'Résultat initial','Résultat'),date:parseFrenchDate(pick(r,'Date notification / recontrôle','Date','Date résultat')),presence:pick(r,'Présence actuelle','Présent / sorti','Présence'),exitDate:parseFrenchDate(pick(r,'Date sortie')),exitCause:pick(r,'Cause sortie'),motherKnownNonNegative:pick(r,'Mère connue non négative ?','Mère connue positive ?'),motherKnownPositive:pick(r,'Mère connue positive ?'),comment:pick(r,'Commentaires','Commentaire'),raw:r}}).filter(x=>x.ede&&x.animalId);
  const desc=sheetObjects(w,'DESCENDANTS').map((r,i)=>{const ede=digits(pick(r,'N° cheptel','N° EDE')),animalId=digits(pick(r,'N° descendant','N° bovin','Animal')),closure=pick(r,'Clôture exclusion','EXCME clôturée');return{id:key(ede,animalId,i),dept:Number(pick(r,'Dépt')),ede,motherId:digits(pick(r,'N° mère positive','N° mère')),animalId,birthDate:parseFrenchDate(pick(r,'Date naissance')),presence:pick(r,'Présence actuelle','Présent / sorti','Présence'),exitDate:parseFrenchDate(pick(r,'Date sortie')),exitCause:pick(r,'Cause sortie'),result:pick(r,'Date recontrôle','Résultat','Contrôle'),excinAgds:true,agdsEventCode:'EXCME',agdsSeenSource:'Fiche Excel éleveur',excinClosed:!!String(closure||'').trim(),agdsClosureEvidence:String(closure||'').trim(),comment:pick(r,'Commentaires','Commentaire'),raw:r}}).filter(x=>x.ede&&x.animalId);
  const intro=sheetObjects(w,'INTRODUCTIONS').map((r,i)=>{const ede=digits(pick(r,'N° cheptel','N° EDE')),animalId=digits(pick(r,'N° bovin','Animal'));return{id:key(ede,animalId,i),dept:Number(pick(r,'Dépt')),ede,animalId,entryDate:parseFrenchDate(pick(r,'Date introduction','Date entrée')),birthDate:parseFrenchDate(pick(r,'Date naissance')),date18m:parseFrenchDate(pick(r,'Date 18 mois')),origin:pick(r,'Provenance','Cheptel provenance'),pcr:pick(r,'PCR intro'),serology:pick(r,'Sérologie intro'),control:pick(r,'Contrôle','Analyse','PCR intro','Sérologie intro'),result:pick(r,'Résultat','PCR intro','Sérologie intro'),excinAgds:true,agdsEventCode:'EXCIN',agdsSeenSource:'Fiche Excel éleveur',comment:pick(r,'Commentaires','Commentaire'),raw:r}}).filter(x=>x.ede&&x.animalId);
  const animals=[32,65].flatMap(dept=>sheetObjects(w,`ANIMAUX_${dept}_IMPORT`).map((r,i)=>{const animalId=digits(pick(r,'ID bovin normalisé','Identifiant bovin','N° bovin'));if(!animalId)return null;const exitDate=parseFrenchDate(pick(r,'Date sortie'));return{id:key(dept,animalId),dept,animalId,motherId:digits(pick(r,'ID mère normalisé','Numéro mère','N° mère')),ede:digits(pick(r,'N° EDE','Exploitation')),birthDate:parseFrenchDate(pick(r,'Date naissance')),exitDate,presence:pick(r,'Présence')||(exitDate?'Sorti':'Présent'),exitCause:pick(r,'Cause sortie','Cause de sortie'),workNo:pick(r,'N° travail','Numéro travail'),name:pick(r,'Nom'),sex:pick(r,'Sexe'),raw:r}}).filter(Boolean));
  for(const [s,arr] of [['herds',herds],['campaigns',campaigns],['nonnegatives',nns],['descendants',desc],['introductions',intro],['animals',animals]]){await db.clear(s);await db.bulkPut(s,arr)}
  const camp=pick(sheetObjects(w,'PARAMETRES')[1]||{},'Valeur')||currentCampaignDefault(); if(/^\d{4}\/\d{4}$/.test(camp))await setMeta('currentCampaign',camp);
}
function parseDelimited(text){const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim());if(!lines.length)return[];const sep=(lines[0].match(/;/g)||[]).length>(lines[0].match(/,/g)||[]).length?';':',';const parseLine=line=>{const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(q&&line[i+1]==='"'){cur+='"';i++}else q=!q}else if(ch===sep&&!q){out.push(cur);cur=''}else cur+=ch}out.push(cur);return out.map(v=>{let x=String(v??'').trim();x=x.replace(/^="(.*)"$/,'$1');if(/^=[^=]/.test(x))x=x.slice(1).trim();return x})};const headers=parseLine(lines[0]);return lines.slice(1).map(l=>{const a=parseLine(l),o={};headers.forEach((h,i)=>o[h]=a[i]??'');return o})}
async function rowsFromAnyFile(file){if(/\.xlsx?$/i.test(file.name)){if(!window.XLSX)throw new Error('Bibliothèque Excel indisponible');const data=await readFile(file),w=XLSX.read(data,{type:'array',cellDates:true});return XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames[0]],{defval:''})}return parseDelimited(await file.text())}

function normalizedRowObject(r){const out={};for(const [k,v] of Object.entries(r||{}))out[norm(k).replace(/[^a-z0-9]+/g,' ')]=v;return out}
function pickFlexible(r,candidates=[],contains=[]){
  const keys=Object.keys(r||{}), nk=keys.map(k=>[k,norm(k)]);
  for(const c of candidates){const n=norm(c),hit=nk.find(([,x])=>x===n);if(hit&&r[hit[0]]!==''&&r[hit[0]]!=null)return r[hit[0]]}
  for(const parts of contains){const ps=(Array.isArray(parts)?parts:[parts]).map(norm);const hit=nk.find(([,x])=>ps.every(p=>x.includes(p)));if(hit&&r[hit[0]]!==''&&r[hit[0]]!=null)return r[hit[0]]}
  return'';
}
function bo2RecordFromRow(r,deptHint){
  const ede=digits(pickFlexible(r,['N° cheptel','N° EDE','EDE','Cheptel','Numéro cheptel','No cheptel'],[['cheptel'],['ede']]));
  if(ede.length!==8)return null;
  const dept=Number(deptHint)||Number(ede.slice(0,2));
  const name=String(pickFlexible(r,['Nom exploitation','Raison sociale','Éleveur','Eleveur','Nom','Dénomination'],[['raison','sociale'],['nom','exploitation']])||'').trim();
  const commune=String(pickFlexible(r,['Commune','Commune exploitation','Ville'],[['commune']])||'').trim();
  const address=String(pickFlexible(r,['Adresse','Adresse exploitation'],[['adresse']])||'').trim();
  const phone=String(pickFlexible(r,['Téléphone','Telephone','Tél','Tel'],[['telephone']])||'').trim();
  const mobile=String(pickFlexible(r,['Portable','Mobile'],[['portable'],['mobile']])||'').trim();
  const email=String(pickFlexible(r,['Mail','Email','E-mail'],[['mail']])||'').trim();
  const vet=String(pickFlexible(r,['Vétérinaire sanitaire','Veterinaire sanitaire','Vétérinaire','Veterinaire','Cabinet vétérinaire','Cabinet veterinaire'],[['veterinaire','sanitaire'],['cabinet','veterinaire'],['veterinaire']])||'').trim();
  const vetOrderNo=String(pickFlexible(r,['N° ordre vétérinaire','Numéro ordre vétérinaire'],[['ordre','veterinaire']])||'').trim();
  const vetCommune=String(pickFlexible(r,['Commune vétérinaire','Commune veterinaire'],[['commune','veterinaire']])||'').trim();
  return{ede,dept,name,commune,address,phone,mobile,email,vet,vetCabinet:vet,vetOrderNo,vetCommune};
}
function bo2TraceHTML(h){
  const rows=Array.isArray(h?.bo2History)?h.bo2History.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))):[];
  if(!rows.length)return'';
  return `<div class="card" style="margin-top:14px"><h3>Traçabilité BO2</h3><p class="help">Modifications automatiques des coordonnées / vétérinaire lors des imports BO2.</p><div class="table-wrap"><table><thead><tr><th>Date</th><th>Champ</th><th>Ancienne valeur</th><th>Nouvelle valeur</th><th>Source</th></tr></thead><tbody>${rows.slice(0,50).map(x=>`<tr><td>${fmtDate(x.date)||esc(x.date||'')}</td><td>${esc(x.field||'')}</td><td>${esc(x.oldValue||'')}</td><td><b>${esc(x.newValue||'')}</b></td><td>${esc(x.source||'Import BO2')}</td></tr>`).join('')}</tbody></table></div></div>`;
}
async function importBO2(file,dept){
  const rows=await rowsFromAnyFile(file), now=new Date().toISOString(), day=today();
  const parsed=rows.map(r=>bo2RecordFromRow(r,dept)).filter(Boolean);
  if(!parsed.length)throw new Error('Aucun n° de cheptel reconnu dans ce fichier BO2');
  const dirMap=new Map((state.meta.bo2Directory||[]).map(x=>[String(x.ede),{...x}]));
  const herdMap=new Map(state.herds.map(h=>[String(h.ede),h]));
  const updates=[]; let herdsUpdated=0,vetsChanged=0,createdDir=0,unchanged=0;
  const fieldMap=[['name','Nom exploitation'],['commune','Commune'],['address','Adresse'],['phone','Téléphone'],['mobile','Portable'],['email','Email'],['vet','Vétérinaire'],['vetCabinet','Cabinet vétérinaire'],['vetOrderNo','N° ordre vétérinaire'],['vetCommune','Commune vétérinaire']];
  for(const rec of parsed){
    const k=String(rec.ede), prevDir=dirMap.get(k)||{}; if(!dirMap.has(k))createdDir++;
    dirMap.set(k,{...prevDir,...Object.fromEntries(Object.entries(rec).filter(([_,v])=>v!==''&&v!=null)),lastBo2ImportAt:now,lastBo2Source:file.name});
    const h=herdMap.get(k); if(!h)continue;
    const obj={...h}, traces=Array.isArray(h.bo2History)?[...h.bo2History]:[]; let changed=false;
    for(const [f,label] of fieldMap){const nv=String(rec[f]??'').trim();if(!nv)continue;const ov=String(obj[f]??'').trim();if(ov!==nv){obj[f]=nv;traces.push({date:day,field:label,oldValue:ov,newValue:nv,source:`Import BO2 ${dept} · ${file.name}`});changed=true;if(f==='vet')vetsChanged++;}}
    if(changed){obj.bo2History=traces.slice(-100);obj.lastUpdatedAt=now;obj.lastUpdatedReason=`Mise à jour automatique suite import BO2 ${dept}`;obj.lastBo2ImportAt=now;obj.lastBo2Source=file.name;updates.push(obj);herdsUpdated++;}else unchanged++;
  }
  if(updates.length)await db.bulkPut('herds',updates);
  await setMeta('bo2Directory',[...dirMap.values()]);
  const vets=[...new Set([...veterinarianDirectory().map(x=>x.name),...parsed.map(x=>x.vet).filter(Boolean)])].sort((a,b)=>a.localeCompare(b,'fr'));
  await setMeta('veterinarianDirectory',vets.map((name,i)=>({id:`vet_bo2_${i}`,name})));
  await setMeta(`lastBo2Import${dept}`,{date:now,file:file.name,rows:parsed.length,herdsUpdated,vetsChanged,directoryCount:dirMap.size});
  await loadState();
  openModal(`<h2>Import BO2 ${dept} terminé</h2><div class="grid kpi-grid">${kpi('Cheptels lus',parsed.length,'dans le fichier')}${kpi('Fiches mises à jour',herdsUpdated,'coordonnées / vétérinaire')}${kpi('Vétérinaires modifiés',vetsChanged,'changements tracés')}${kpi('Base cheptels',dirMap.size,'références disponibles')}</div><p class="help">Les changements sont tracés dans chaque fiche éleveur, rubrique « Traçabilité BO2 ». Les nouvelles fiches créées ensuite utiliseront cette base mise à jour.</p><div class="actions"><button class="primary" id="closeBo2Report">Fermer</button></div>`);$('#closeBo2Report').onclick=()=>{closeModal();render()};
}

async function importTrackingFile(file,kind){
  if(!ensureWrite())return;
  const rows=await rowsFromAnyFile(file),isIntro=kind==='introductions',existing=state[kind];
  const code=isIntro?'EXCIN':'EXCME';
  const sum={total:rows.length,added:0,already:0,treated:0,openTracked:0,pendingCreate:0,createAndClose:0,toClose:0,resurfacedClosed:0,ignored:0,assainissement:0,unknownMode:0};
  const report=[];

  for(const r of rows){
    const ede=digits(pick(r,'N° cheptel','N° EDE','N° exploitation','Exploitation','EDE')),
      animalId=digits(pick(r,'Identifiant bovin','N° bovin','Numéro bovin','Animal','N° descendant')),
      entryDate=parseFrenchDate(pick(r,'Date introduction','Date entrée','Date mouvement',"Date d'introduction")),
      birthDate=parseFrenchDate(pick(r,'Date naissance','Date de naissance')),
      motherId=digits(pick(r,'N° mère','Numéro mère','N° mère positive')),
      exitDate=parseFrenchDate(pick(r,'Date sortie','Date de sortie')),
      result=pick(r,'Résultat','Résultat contrôle','Contrôle','Sérologie','Résultat sérologie'),
      origin=String(pickFlexible(r,['N° cheptel provenance','N° EDE provenance','Cheptel provenance','Exploitation provenance','N° cheptel origine','Cheptel origine','Exploitation origine','Provenance'],[['cheptel','provenance'],['exploitation','provenance'],['cheptel','origine'],['provenance']])||'').trim(),
      originStatus=String(pickFlexible(r,['Statut cheptel provenance','Qualification cheptel provenance','Statut origine','Qualification origine','Statut provenance','Qualification provenance'],[['statut','provenance'],['qualification','provenance'],['statut','origine'],['qualification','origine']])||'').trim(),
      ps1Date=parseFrenchDate(pickFlexible(r,['Date PS1','Date prise de sang 1','Date sérologie introduction','Date serologie introduction','Date 1er contrôle sérologique','Date premier contrôle sérologique'],[['date','ps1'],['date','serologie','introduction'],['date','premier','controle','serologique']])),
      ps1Result=String(pickFlexible(r,['Résultat PS1','Resultat PS1','Résultat sérologie introduction','Resultat serologie introduction','Résultat 1er contrôle','Resultat 1er controle'],[['resultat','ps1'],['resultat','serologie','introduction']])||'').trim(),
      ps2Date=parseFrenchDate(pickFlexible(r,['Date PS2','Date prise de sang 2','Date 2ème contrôle sérologique','Date deuxième contrôle sérologique'],[['date','ps2'],['date','deuxieme','controle','serologique']])),
      ps2Result=String(pickFlexible(r,['Résultat PS2','Resultat PS2','Résultat 2ème contrôle','Resultat 2eme controle'],[['resultat','ps2'],['resultat','deuxieme','controle']])||'').trim(),
      eventEde=digits(pickContains(r,'numéro exploitation','dernier évènement',code)),
      eventStart=parseFrenchDate(pickContains(r,'date début','dernier évènement',code)),
      eventEnd=parseFrenchDate(pickContains(r,'date fin','dernier évènement',code)),
      eventInfo=pickContains(r,'informations','dernier évènement',code),
      hasAgdsEvent=!!(eventEde||eventStart||eventInfo),
      closedInAgds=!!(eventEnd||norm(eventInfo).includes('fin le'));

    if(!ede||!animalId||(isIntro&&!entryDate)){sum.ignored++;continue}

    const herd=herdByEde(ede),herdMode=norm(herd?.mode||''),herdName=herd?.name||'';

    if(isIntro && herdMode.includes('assain')){
      sum.assainissement++;
      report.push({kind,code,animalId,ede,herdName,entryDate:entryDate||'',motherId:'',birthDate:birthDate||'',exitDate:exitDate||'',result:result||'',origin,originStatus,ps1Date,ps1Result,ps2Date,ps2Result,eventStart,eventEnd,eventInfo,existing:false,excluded:true,agdsKnown:hasAgdsEvent,closedAgds:closedInAgds,category:'À traiter directement AGDS',action:'Introduction en assainissement : traiter directement dans AGDS, sans suivi EXCIN dans Paratu'});
      continue;
    }
    if(isIntro && !herdMode.includes('garantie')){
      sum.unknownMode++;
      report.push({kind,code,animalId,ede,herdName,entryDate:entryDate||'',motherId:'',birthDate:birthDate||'',exitDate:exitDate||'',result:result||'',origin,originStatus,ps1Date,ps1Result,ps2Date,ps2Result,eventStart,eventEnd,eventInfo,existing:false,excluded:true,agdsKnown:hasAgdsEvent,closedAgds:closedInAgds,category:'Mode à vérifier',action:'Mode de suivi non identifié : vérifier avant traitement'});
      continue;
    }

    const old=isIntro
      ?existing.find(x=>String(x.ede)===String(ede)&&String(x.animalId)===String(animalId)&&String(x.entryDate||x.introductionDate||'').slice(0,10)===String(entryDate).slice(0,10))
      :existing.find(x=>String(x.ede)===String(ede)&&String(x.animalId)===String(animalId));

    const oldSnapshot=old?{excinAgds:!!old.excinAgds,excinClosed:!!old.excinClosed,exitDate:old.exitDate||'',result:old.result||old.control||''}:null;
    const a=animalIndex().get(String(animalId))||{},effectiveExit=isIntro?(old?.episodeExitDate||old?.exitDate||exitDate||''):(old?.exitDate||exitDate||a.exitDate||''),campaign=old?.campaign||campaignFromDate(entryDate||birthDate)||state.campaign;
    const base={
      ...(old||{}),ede,dept:Number(ede.slice(0,2)),campaign,animalId,
      birthDate:old?.birthDate||birthDate||a.birthDate||'',motherId:old?.motherId||motherId||a.motherId||'',
      origin:old?.origin||origin||'',originStatus:old?.originStatus||originStatus||'',
      ps1Date:old?.ps1Date||ps1Date||'',ps1Result:old?.ps1Result||ps1Result||old?.serology||'',
      ps2Date:old?.ps2Date||ps2Date||'',ps2Result:old?.ps2Result||ps2Result||'',
      exitDate:effectiveExit,...(isIntro?{episodeExitDate:effectiveExit}:{}),presence:effectiveExit?'Sorti':'Présent',result:old?.result||result||'',
      // Une fiche Excel historique signifie que l'événement EXCIN/EXCME a déjà été vu et saisi dans AGDS.
      // Les nouveaux animaux issus des listes AGDS restent "à traiter" jusqu'à ce qu'un événement soit retrouvé.
      excinAgds:!!(old?.excinAgds||hasAgdsEvent),excinClosed:!!(old?.excinClosed||closedInAgds),
      agdsEventCode:code,agdsEventStart:old?.agdsEventStart||eventStart||'',agdsEventEnd:old?.agdsEventEnd||eventEnd||'',agdsEventInfo:old?.agdsEventInfo||eventInfo||'',
      trackingImportDate:today(),trackingSourceFile:file.name||'',trackingLastSeen:today(),
      ...(isIntro?{introWorkBaselineV187:false,introWorkBatchDateV187:today(),agdsReviewBaselineV157:false,...(!old?{introReviewedV194:false}:{})}:{})
    };
    const obj=isIntro
      ?{...base,id:old?.id||key(campaign,ede,animalId,entryDate),entryDate}
      :{...base,id:old?.id||key(ede,animalId,Date.now(),sum.added)};

    await db.put(kind,obj);
    if(old)sum.already++;else sum.added++;

    const canClose=closureCandidate(obj);
    const toCloseNow=trackingToClose(obj);
    let category='',action='';
    if(obj.excinClosed){
      sum.resurfacedClosed++;
      category='Déjà clôturé — ressort dans la liste';
      action=`${code} déjà clôturé dans le suivi : vérifier seulement pourquoi AGDS le ressort encore`;
    }else if(!obj.excinAgds && canClose){
      sum.createAndClose++;
      category='À créer + clôturer AGDS';
      action=`Créer ${code} dans AGDS puis le clôturer (sortie ou contrôle favorable déjà détecté)`;
    }else if(!obj.excinAgds){
      sum.pendingCreate++;
      category='À traiter dans AGDS';
      action=`Créer l'événement ${code} dans AGDS`;
    }else if(toCloseNow){
      sum.toClose++;
      category='À clôturer AGDS';
      action=`Clôturer l'événement ${code} dans AGDS`;
    }else{
      sum.treated++;sum.openTracked++;
      category='Déjà traité — suivi ouvert';
      action=`${code} déjà saisi dans AGDS ; rien à ressaisir dans Paratu`;
    }

    const paratuChanges=[];
    if(!old)paratuChanges.push('Nouveau suivi créé dans Paratu');
    if(oldSnapshot&&!oldSnapshot.excinAgds&&obj.excinAgds)paratuChanges.push(`${code} confirmé comme saisi dans AGDS`);
    if(oldSnapshot&&!oldSnapshot.excinClosed&&obj.excinClosed)paratuChanges.push('Suivi marqué clôturé dans Paratu');
    if((!oldSnapshot?.exitDate)&&effectiveExit)paratuChanges.push(`Date de sortie prise en compte : ${fmtDate(effectiveExit)}`);
    if(!paratuChanges.length)paratuChanges.push('Aucun changement automatique dans Paratu');
    const paratuAction=paratuChanges.join(' · ');
    report.push({kind,code,animalId,ede,herdName,entryDate:entryDate||'',motherId:obj.motherId||'',birthDate:obj.birthDate||'',origin:obj.origin||'',originStatus:obj.originStatus||'',ps1Date:obj.ps1Date||'',ps1Result:obj.ps1Result||'',ps2Date:obj.ps2Date||'',ps2Result:obj.ps2Result||'',exitDate:effectiveExit||'',result:obj.result||'',eventStart,eventEnd,eventInfo,existing:!!old,excluded:false,agdsKnown:!!obj.excinAgds,closedAgds:!!obj.excinClosed,category,action,paratuAction});
  }

  await loadState();

  const actionableCategories=new Set(['À traiter dans AGDS','À créer + clôturer AGDS','À clôturer AGDS','Déjà clôturé — ressort dans la liste','À traiter directement AGDS','Mode à vérifier']);
  const actionRows=report.filter(x=>actionableCategories.has(x.category)||(isIntro&&introFollowupInfo_v185(x).actionable));
  const details=actionRows.slice(0,250).map(x=>{const f=isIntro?introFollowupInfo_v185(x):null;return `<tr><td><strong>${esc(x.animalId)}</strong></td><td>${esc(x.ede)}</td><td>${esc(x.herdName||'')}</td>${isIntro?`<td>${fmtDate(x.entryDate)}</td><td><span class="tracking-status ${f?.actionable?'warn':''}">${esc(f?.ageClass||'')}</span><div class="help">${esc(f?.controlLabel||'')}</div></td>`:`<td>${esc(x.motherId||'')}</td>`}<td><span class="tracking-status ${x.category.includes('clôturer')?'warn':''}">${esc(x.category)}</span></td><td>${esc(x.action)}</td><td>${esc(x.paratuAction||'Aucune modification automatique')}</td></tr>`}).join('');

  function reportRows(src){return src.map(x=>{const f=isIntro?introFollowupInfo_v185(x):null;return ({
    'Type':isIntro?'Introduction':'Descendant',
    'EDE':x.ede,
    'Éleveur':x.herdName||'',
    'N° bovin':x.animalId,
    ...(isIntro?{'Date introduction':fmtDate(x.entryDate),'Âge à introduction (mois)':f?.ageMonths??'','Classe âge introduction':f?.ageClass||'','Dépistable à introduction':f?.atIntroTestable||'','Date 18 mois':fmtDate(f?.date18m),'Cheptel provenance':x.origin||'','Statut provenance':f?.originLabel||'','PS1 à partir du':fmtDate(f?.ps1Due),'Date PS1':fmtDate(x.ps1Date),'Résultat PS1':x.ps1Result||'','PS2 requise':f?.ps2RequiredLabel||'','PS2 à partir du':fmtDate(f?.ps2Due),'Date PS2':fmtDate(x.ps2Date),'Résultat PS2':x.ps2Result||'','Alerte contrôles introduction':f?.controlLabel||''}:{'N° mère':x.motherId||''}),
    'Date naissance':fmtDate(x.birthDate),
    'Date sortie':fmtDate(x.exitDate),
    'Résultat / contrôle':x.result||'',
    [`${code} déjà saisi AGDS`]:x.agdsKnown?'Oui':'Non',
    [`${code} clôturé`]:x.closedAgds?'Oui':'Non',
    'État rapprochement':x.category,
    'Action AGDS':x.action,
    'Traitement effectué dans Paratu':x.paratuAction||'Aucune modification automatique',
    'Déjà dans Paratu':x.existing?'Oui':'Non',
    'Début événement AGDS':fmtDate(x.eventStart),
    'Fin événement AGDS':fmtDate(x.eventEnd),
    'Info événement AGDS':x.eventInfo||''
  })})}

  function exportTrackingRecap(){
    const all=reportRows(report),todo=reportRows(actionRows),summary=[
      {Indicateur:'Lignes importées',Nombre:sum.total},
      {Indicateur:'Nouveaux suivis créés automatiquement dans Paratu',Nombre:sum.added},
      {Indicateur:'Déjà présents dans Paratu',Nombre:sum.already},
      {Indicateur:`${code} à créer dans AGDS`,Nombre:sum.pendingCreate},
      {Indicateur:`${code} à créer puis clôturer`,Nombre:sum.createAndClose},
      {Indicateur:`${code} à clôturer dans AGDS`,Nombre:sum.toClose},
      {Indicateur:'Déjà clôturés mais ressortent dans la liste AGDS',Nombre:sum.resurfacedClosed},
      {Indicateur:'Déjà traités / suivi encore ouvert',Nombre:sum.openTracked},
      ...(isIntro?[{Indicateur:'Assainissement - traitement direct AGDS sans suivi Paratu',Nombre:sum.assainissement},{Indicateur:'Mode à vérifier',Nombre:sum.unknownMode}]:[]),
      {Indicateur:'Lignes ignorées',Nombre:sum.ignored}
    ];
    const base=`Rapprochement_${isIntro?'INTRO_EXCIN':'DESC_EXCME'}_${today()}`;
    if(window.XLSX){
      const wb=XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(summary),'SYNTHESE');
      XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(todo.length?todo:[{Info:'Aucune action à faire'}]),'A_FAIRE_AGDS');
      XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(all.length?all:[{Info:'Aucune ligne'}]),'RECAP_COMPLET');
      XLSX.writeFile(wb,base+'.xlsx');
      toast('Récapitulatif Excel créé');
    }else{
      const headers=Object.keys((todo[0]||all[0]||{'Info':'Aucune ligne'}));
      download(base+'.csv',toCSV(todo.length?todo:all,headers),'text/csv;charset=utf-8');
      toast('Récapitulatif CSV créé');
    }
  }

  const modeKpis=isIntro?`${kpi('Assainissement',sum.assainissement,'traitement direct AGDS, sans suivi dans Paratu')}${kpi('Mode à vérifier',sum.unknownMode,'non importés tant que le mode n’est pas identifié')}`:'';
  openModal(`<h2>Rapprochement ${isIntro?'introductions':'descendants'}</h2>
    <div class="notice"><b>Pas de double saisie :</b> l’import crée ou actualise automatiquement le suivi dans Paratu. Tu travailles ensuite uniquement la liste « À faire dans AGDS » ci-dessous.</div>
    <div class="grid kpi-grid">
      ${kpi('Lignes lues',sum.total,'')}
      ${kpi('Nouveaux suivis',sum.added,'créés automatiquement dans Paratu')}
      ${kpi(`${code} à créer`,sum.pendingCreate,'pas encore traité dans ton suivi')}
      ${kpi('Créer + clôturer',sum.createAndClose,'déjà sorti ou contrôle favorable')}
      ${kpi('À clôturer AGDS',sum.toClose,'événement déjà saisi, clôture à faire')}
      ${kpi('Déjà clôturé mais ressort',sum.resurfacedClosed,'à vérifier seulement dans AGDS')}
      ${kpi('Déjà traité / ouvert',sum.openTracked,'aucune ressaisie à faire')}
      ${modeKpis}
    </div>
    <div class="actions" style="margin:14px 0"><button class="primary" id="btnExportTrackingRecap">Exporter le récap Excel</button></div>
    <p class="help">${isIntro?'Rapprochement strict = bovin + EDE + date d’introduction. Le récap Excel indique aussi si le bovin avait <18 mois ou ≥18 mois à l’introduction, l’échéance PS1 dès 18 mois et, si l’origine est non Garantie, l’échéance PS2 au moins 9 mois après PS1.':'Pour les descendants, le suivi métier est EXCME. Les bovins déjà présents dans tes fiches historiques sont considérés comme déjà vus et saisis dans AGDS.'}</p>
    <p class="help"><b>Lecture :</b> « À traiter dans AGDS » = événement ${code} à créer. « À clôturer AGDS » = événement déjà connu mais sortie ou contrôle favorable détecté. « Déjà clôturé mais ressort » = ton suivi le considère terminé alors qu’il réapparaît dans la liste AGDS.</p>
    ${actionRows.length?`<h3>À faire / vérifier dans AGDS</h3><div class="table-wrap"><table><thead><tr><th>Bovin</th><th>EDE</th><th>Éleveur</th><th>${isIntro?'Introduction':'Mère'}</th>${isIntro?'<th>Âge / contrôles</th>':''}<th>État</th><th>Action AGDS</th><th>Mise à jour Paratu</th></tr></thead><tbody>${details}</tbody></table></div>${actionRows.length>250?`<p class="help">${actionRows.length-250} autre(s) ligne(s) sont incluses dans l’export Excel.</p>`:''}`:'<div class="success-box">Aucune action AGDS détectée sur ce fichier.</div>'}
    ${sum.ignored?`<p>${sum.ignored} ligne(s) ignorée(s) faute d’identifiants suffisants.</p>`:''}`);
  const btn=$('#btnExportTrackingRecap');if(btn)btn.onclick=exportTrackingRecap;
}

async function importAnimals(file,dept){const text=await file.text(),rows=parseDelimited(text);const arr=rows.map((r,i)=>{const animalId=digits(pick(r,'Identifiant bovin'));if(!animalId)return null;const exitDate=parseFrenchDate(pick(r,'Date sortie'));const code=pick(r,'Cause de sortie');const cm={E:'Élevage',B:'Boucherie',M:'Mort',H:'Héritage',C:'Autoconsommation'};return{id:key(dept,animalId),dept,animalId,motherId:digits(pick(r,'Numéro mère')),ede:digits(pick(r,'Exploitation')),birthDate:parseFrenchDate(pick(r,'Date naissance')),exitDate,presence:exitDate?'Sorti':'Présent',exitCause:cm[code]||code,workNo:pick(r,'Numéro travail'),name:pick(r,'Nom'),sex:pick(r,'Sexe'),raw:r}}).filter(Boolean);const old=state.animals.filter(a=>Number(a.dept)!==dept);await db.clear('animals');await db.bulkPut('animals',[...old,...arr])}
function ctrlProphyLotMatchKey_v1113(x){
  return `${String(x?.ede||'')}|${String(x?.campaign||'')}|${dateISO(x?.sampleDate||'')}|${num(x?.importedTested??x?.tested)}|${num(x?.importedPositive??x?.positive)}`;
}
async function syncCampaignAnalysisTotals_v1113(ede,campaign){
  const lots=state.analysisLots.filter(x=>String(x.ede)===String(ede)&&String(x.campaign)===String(campaign)&&!isOutOfProphy(x));
  const tested=lots.reduce((a,x)=>a+num(x.tested),0),positive=lots.reduce((a,x)=>a+num(x.positive),0),doubtful=lots.reduce((a,x)=>a+num(x.doubtful),0),hemolyzed=lots.reduce((a,x)=>a+num(x.hemolyzed),0),uninterpretable=lots.reduce((a,x)=>a+num(x.uninterpretable),0);
  const negative=Math.max(0,tested-positive-doubtful-hemolyzed-uninterpretable),c=currentCampaignRecord(ede,campaign)||{},h=herdByEde(ede)||{};
  const obj={...c,id:c.id||key(campaign,ede),campaign,ede,dept:Number(c.dept||h.dept||String(ede).slice(0,2)),name:c.name||h.name||'',mode:c.mode||h.mode||'',tested,positive,doubtful,negative};
  await db.put('campaigns',obj);
  const ix=state.campaigns.findIndex(x=>String(x.id)===String(obj.id));if(ix>=0)state.campaigns[ix]=obj;else state.campaigns.push(obj);
}
function openImportedAnalysisEdit_v1113(id){
  if(!ensureWrite())return;
  const old=state.analysisLots.find(x=>String(x.id)===String(id));if(!old)return toast('Passage importé introuvable');
  openModal(`<h2>Modifier un passage importé</h2><p class="help">Les valeurs du fichier AGDS restent la base. Complète ici uniquement ce qui manque ou corrige un résultat connu. Aucun douteux n’est déduit automatiquement.</p><div class="form-grid"><div class="field"><label>EDE</label><input value="${esc(old.ede||'')}" readonly></div><div class="field"><label>Campagne</label><input value="${esc(old.campaign||'')}" readonly></div><div class="field"><label>Date prélèvement</label><input value="${esc(fmtDate(old.sampleDate))}" readonly></div><div class="field"><label>Nb analysés / dépistés</label><input id="ieTested" type="number" min="0" value="${esc(old.tested??0)}"></div><div class="field"><label>Nb positifs</label><input id="iePos" type="number" min="0" value="${esc(old.positive??0)}"></div><div class="field"><label>Nb douteux</label><input id="ieDoubt" type="number" min="0" value="${esc(old.doubtful??0)}"></div><div class="field"><label>Nb hémolysés</label><input id="ieHem" type="number" min="0" value="${esc(old.hemolyzed??0)}"></div><div class="field"><label>Nb ininterprétables</label><input id="ieUnint" type="number" min="0" value="${esc(old.uninterpretable??0)}"></div><div class="field"><label>Nb négatifs (calculé)</label><input id="ieNeg" readonly></div><div class="field"><label>Dossier laboratoire</label><input id="ieLab" value="${esc(old.labFile||'')}"></div><div class="field full"><label>Commentaire / complément d’information</label><textarea id="ieComment">${esc(old.comment||'')}</textarea></div></div><div class="notice"><b>Valeurs importées d’origine :</b> ${num(old.importedTested??old.tested)} dépistés · ${num(old.importedPositive??old.positive)} positifs. Les douteux/hémolysés/ininterprétables ne sont ajoutés que si tu les saisis ici.</div><div class="actions"><button class="primary" id="saveImportedAnalysisV1113">Enregistrer les modifications</button><button class="ghost" id="cancelImportedAnalysisV1113">Annuler</button></div>`);
  const refresh=()=>{const t=num($('#ieTested').value),p=num($('#iePos').value),d=num($('#ieDoubt').value),h=num($('#ieHem').value),u=num($('#ieUnint').value);$('#ieNeg').value=Math.max(0,t-p-d-h-u)};
  ['#ieTested','#iePos','#ieDoubt','#ieHem','#ieUnint'].forEach(s=>{const e=$(s);if(e){e.oninput=refresh;e.onchange=refresh}});refresh();
  $('#cancelImportedAnalysisV1113').onclick=closeModal;
  $('#saveImportedAnalysisV1113').onclick=async()=>{const tested=num($('#ieTested').value),positive=num($('#iePos').value),doubtful=num($('#ieDoubt').value),hemolyzed=num($('#ieHem').value),uninterpretable=num($('#ieUnint').value);if(positive+doubtful+hemolyzed+uninterpretable>tested)return toast('La somme des résultats non négatifs / non interprétables dépasse le nombre dépisté');const obj={...old,tested,positive,doubtful,hemolyzed,uninterpretable,negative:Math.max(0,tested-positive-doubtful-hemolyzed-uninterpretable),labFile:$('#ieLab').value.trim(),comment:$('#ieComment').value.trim(),manualCorrectionV1113:true,manualCorrectionAt:new Date().toISOString(),importedTested:old.importedTested??old.tested,importedPositive:old.importedPositive??old.positive};await db.put('analysisLots',obj);const ix=state.analysisLots.findIndex(x=>String(x.id)===String(obj.id));state.analysisLots[ix]=obj;await syncCampaignAnalysisTotals_v1113(obj.ede,obj.campaign);await touchHerd(obj.ede,'Résultats d’un passage AGDS complétés manuellement');closeModal();render();toast('Passage importé modifié')};
}
function importedAnalysisLotsForHerd_v1112(ede,campaign=state.campaign){
  return state.analysisLots.filter(x=>!x.manual&&String(x.ede)===String(ede)&&String(x.campaign)===String(campaign))
    .slice().sort((a,b)=>String(a.sampleDate||'').localeCompare(String(b.sampleDate||''))||num(a.sourceRow)-num(b.sourceRow));
}
function openImportedAnalysisLots_v1112(ede,campaign=state.campaign){
  const rows=importedAnalysisLotsForHerd_v1112(ede,campaign),agg=effectiveAnalysisForHerd(ede,campaign);
  if(!rows.length)return toast('Aucun passage importé pour cette campagne');
  const body=rows.map((r,i)=>`<tr><td>${i+1}</td><td>${fmtDate(r.sampleDate)}</td><td>${num(r.tested)}</td><td>${num(r.negative)}</td><td>${num(r.positive)}</td><td>${num(r.doubtful)}</td><td>${num(r.hemolyzed)}</td><td>${num(r.uninterpretable)}</td><td>${esc(r.sourceType||'Import')}${r.manualCorrectionV1113?'<div class="help">Complété manuellement</div>':''}</td><td><button class="ghost imported-analysis-edit-v1113" data-analysis-id="${esc(r.id)}">Modifier</button></td></tr>`).join('');
  openModal(`<h2>Passages importés — ${esc(campaign)}</h2><p class="help">Chaque ligne AGDS est conservée séparément. Le résumé de campagne additionne tous les passages.</p><div class="notice"><b>Total campagne :</b> ${num(agg?.tested)} dépistés · ${num(agg?.negative)} négatifs · ${num(agg?.positive)} positifs · ${num(agg?.doubtful)} douteux · <b>${num(agg?.positive)+num(agg?.doubtful)} non négatifs</b></div><div class="table-wrap"><table><thead><tr><th>Passage</th><th>Date</th><th>Dépistés</th><th>Négatifs</th><th>Positifs</th><th>Douteux</th><th>Hémolysés</th><th>Ininterprétables</th><th>Source</th><th>Action</th></tr></thead><tbody>${body}</tbody></table></div><div class="actions"><button class="primary" id="closeImportedLotsV1112">OK</button></div>`);
  $$('.imported-analysis-edit-v1113').forEach(b=>b.onclick=()=>openImportedAnalysisEdit_v1113(b.dataset.analysisId));const b=$('#closeImportedLotsV1112');if(b)b.onclick=closeModal;
}
async function importCtrlProphy(file,dept){
  const text=await file.text(),rows=parseDelimited(text),rawLots=[],rejected=[];
  const groupMap=new Map();
  for(let i=0;i<rows.length;i++){
    const r=rows[i],ede=digits(pick(r,'Exploitation')),sampleDate=parseFrenchDate(pick(r,'Date prélèvement')),camp=campaignFromDate(sampleDate);
    if(!ede||!sampleDate||!camp){rejected.push({row:i+2,reason:!ede?'EDE manquant':'Date de prélèvement manquante / invalide'});continue;}
    const tested=num(pick(r,'Nb analyses','Nb bovins prélevés')),positive=num(pick(r,'Nb analyses positives'));
    const h=herdByEde(ede)||{};
    if(!isEngagedHerd(h)){rejected.push({row:i+2,reason:`EDE ${ede} non engagé — résultat ignoré`,nonEngaged:true,ede});continue;}
    const existing=currentCampaignRecord(ede,camp)||{};
    const screening=screeningCategoryValue(existing.screeningPlanned||h.currentCampaignScreening||h.screeningPlanned||'');
    const pop24=num(pick(r,'Nb bovins +24 mois')),pop2472=num(pick(r,'Nb bovins de 24 à 72 mois'));
    const pct24=num(pick(r,'Pourcentage animaux prélevés de +24 mois')),pct2472=num(pick(r,'Pourcentage animaux prélevés de 24 à 72 mois'));
    let plannedCount=num(existing.plannedCount),plannedPopulation=existing.plannedPopulation||screening||'';
    if(screening==='24-72 mois'){plannedCount=pop2472||plannedCount;plannedPopulation='24-72 mois';}
    else if(screening==='>24 mois'){plannedCount=pop24||plannedCount;plannedPopulation='>24 mois';}
    else if(pop2472&&pct2472>0&&pct2472<=110){plannedCount=pop2472;plannedPopulation='24-72 mois';}
    else if(pop24){plannedCount=pop24;plannedPopulation='>24 mois';}
    const qual=String(pick(r,'Qualification PTB')||'').trim(),contract=String(pick(r,'Contrat')||'').trim(),protocol=String(pick(r,'Protocole')||existing.protocol||h.protocol||'').trim();
    const lot={
      // Une même prophylaxie peut être réalisée en plusieurs passages, y compris le même jour.
      // On conserve donc chaque ligne AGDS comme un lot distinct ; analysisAggregate les additionne ensuite.
      id:key('ctrlprophy',dept,ede,camp,dateISO(sampleDate),i+2),dept:Number(dept),ede:String(ede),campaign:camp,sampleDate,tested,positive,negative:Math.max(0,tested-positive),doubtful:0,hemolyzed:0,uninterpretable:0,animalsConcerned:num(pick(r,'Nb bovins prélevés'))||tested,plannedCount,plannedPopulation,lastUpdate:parseFrenchDate(pick(r,'Date maj')),labFile:'',sourceType:'CTRL_PROPHY_AGDS',sourceFile:file.name||'',sourceRow:i+2,importedTested:tested,importedPositive:positive,raw:r
    };
    rawLots.push(lot);
    const gk=`${ede}|${camp}`;
    if(!groupMap.has(gk))groupMap.set(gk,{ede:String(ede),camp,h,existing,screening,plannedCount,plannedPopulation,tested:0,positive:0,nbPreleves:0,pop24:0,pop2472:0,pct24:0,pct2472:0,qual:'',qualDate:'',qualComment:'',contract:'',contractStart:'',assainissement:'',protocol:'',updateDate:'',introNonControlees:0,intro18NonControlees:0,intro18Recontrole:0,nonSeronegatifs:0,excludedTotal:0,excludedIntro:0,confirmedPositive:0,lastPositiveExit:'',name:''});
    const g=groupMap.get(gk);
    g.tested+=tested;g.positive+=positive;g.nbPreleves+=num(pick(r,'Nb bovins prélevés'))||tested;
    g.pop24=Math.max(g.pop24,pop24);g.pop2472=Math.max(g.pop2472,pop2472);g.pct24=Math.max(g.pct24,pct24);g.pct2472=Math.max(g.pct2472,pct2472);
    g.plannedCount=Math.max(g.plannedCount,plannedCount);if(!g.plannedPopulation&&plannedPopulation)g.plannedPopulation=plannedPopulation;
    g.qual=qual||g.qual;g.qualDate=parseFrenchDate(pick(r,'Date qualification PTB'))||g.qualDate;g.qualComment=pick(r,'Commentaire qualification PTB')||g.qualComment;
    g.contract=contract||g.contract;g.contractStart=parseFrenchDate(pick(r,'Date début contrat'))||g.contractStart;g.assainissement=pick(r,'Assainissement')||g.assainissement;g.protocol=protocol||g.protocol;
    const upd=parseFrenchDate(pick(r,'Date maj'));if(upd&&(!g.updateDate||upd>g.updateDate))g.updateDate=upd;
    g.introNonControlees=Math.max(g.introNonControlees,num(pick(r,"Nb introductions dans l'année non contrôlées")));
    g.intro18NonControlees=Math.max(g.intro18NonControlees,num(pick(r,'Nb intro. +18 mois non contrôlés')));
    g.intro18Recontrole=Math.max(g.intro18Recontrole,num(pick(r,'Nb intro. +18 mois en recontrôle')));
    g.nonSeronegatifs=Math.max(g.nonSeronegatifs,num(pick(r,'Nb bovins non séronégatifs')));
    g.excludedTotal=Math.max(g.excludedTotal,num(pick(r,'Nb bovins exclus de la garantie toutes causes')));
    g.excludedIntro=Math.max(g.excludedIntro,num(pick(r,'Nb bovins exclus de la garantie cause introduction')));
    g.confirmedPositive=Math.max(g.confirmedPositive,num(pick(r,'Nombre bovins positifs confirmés')));
    g.lastPositiveExit=parseFrenchDate(pick(r,'Date de sortie du dernier bovin positif confirmé'))||g.lastPositiveExit;
    g.name=g.name||pick(r,'Nom détenteur')||'';
  }
  // Aucun douteux n'est déduit automatiquement : seuls les résultats explicitement importés ou saisis manuellement sont comptés.
  const campaignUpdates=[];
  for(const g of groupMap.values()){''
    const existing=g.existing||{},h=g.h||{};
    campaignUpdates.push({...existing,id:existing.id||key(g.camp,g.ede),campaign:g.camp,ede:g.ede,dept:Number(dept),name:h.name||g.name||existing.name||'',mode:h.mode||existing.mode||'',protocol:g.protocol||existing.protocol||'1 bis',screeningPlanned:existing.screeningPlanned||g.plannedPopulation||'',plannedCount:g.plannedCount,plannedPopulation:g.plannedPopulation,tested:g.tested,negative:Math.max(0,g.tested-g.positive),positive:g.positive,doubtful:0,campaignDate:[...rawLots.filter(x=>x.ede===g.ede&&x.campaign===g.camp).map(x=>x.sampleDate)].sort().slice(-1)[0]||'',status:g.qual||existing.status||'',qualificationPtbAgds:g.qual,qualificationPtbDate:g.qualDate,qualificationPtbComment:g.qualComment,contractAgds:g.contract,contractStartDate:g.contractStart,assainissementAgds:g.assainissement,controlProphyUpdateDate:g.updateDate,controlProphyNbBovinsPreleves:g.nbPreleves,controlProphyPop24:g.pop24,controlProphyPct24:g.pct24,controlProphyPop2472:g.pop2472,controlProphyPct2472:g.pct2472,controlProphyIntroNonControlees:g.introNonControlees,controlProphyIntro18NonControlees:g.intro18NonControlees,controlProphyIntro18Recontrole:g.intro18Recontrole,controlProphyNbNonSeronegatifs:g.nonSeronegatifs,controlProphyExcludedTotal:g.excludedTotal,controlProphyExcludedIntro:g.excludedIntro,controlProphyConfirmedPositive:g.confirmedPositive,controlProphyLastPositiveExit:g.lastPositiveExit,controlProphySource:file.name||'',controlProphyLotCount:rawLots.filter(x=>x.ede===g.ede&&x.campaign===g.camp).length});
  }
  if(campaignUpdates.length)await db.bulkPut('campaigns',campaignUpdates);
  const importedCampaigns=[...new Set(rawLots.map(x=>x.campaign))];
  // Réappliquer les compléments manuels déjà saisis sur le même passage lors d'un nouvel import.
  const corrections=new Map(state.analysisLots.filter(x=>x.sourceType==='CTRL_PROPHY_AGDS'&&x.manualCorrectionV1113).map(x=>[ctrlProphyLotMatchKey_v1113(x),x]));
  for(const lot of rawLots){const old=corrections.get(ctrlProphyLotMatchKey_v1113(lot));if(old){lot.tested=num(old.tested);lot.positive=num(old.positive);lot.doubtful=num(old.doubtful);lot.hemolyzed=num(old.hemolyzed);lot.uninterpretable=num(old.uninterpretable);lot.negative=Math.max(0,lot.tested-lot.positive-lot.doubtful-lot.hemolyzed-lot.uninterpretable);lot.labFile=old.labFile||'';lot.comment=old.comment||'';lot.manualCorrectionV1113=true;lot.manualCorrectionAt=old.manualCorrectionAt||new Date().toISOString();}}
  // Le fichier Contrôle prophylaxie est un instantané : pour les campagnes présentes dans ce nouvel export,
  // on remplace les anciens lots CTRL_PROPHY du département par toutes les lignes du fichier courant.
  const keep=state.analysisLots.filter(x=>!(Number(x.dept)===Number(dept)&&x.sourceType==='CTRL_PROPHY_AGDS'&&importedCampaigns.includes(String(x.campaign))));
  await db.clear('analysisLots');if(keep.length||rawLots.length)await db.bulkPut('analysisLots',[...keep,...rawLots]);
  state.campaigns=await db.all('campaigns');state.analysisLots=await db.all('analysisLots');
  for(const g of groupMap.values())await syncCampaignAnalysisTotals_v1113(g.ede,g.camp);
  const campaigns=[...new Set(rawLots.map(x=>x.campaign))],edes=[...new Set(rawLots.map(x=>x.ede))];
  return{kind:'ctrlProphy',fileName:file.name||'',dept:Number(dept),rowsRead:rows.length,imported:groupMap.size,importedRows:rawLots.length,rejected:rejected.length,rejectedRows:rejected,nonEngagedIgnored:rejected.filter(x=>x.nonEngaged).length,campaigns,edes,totalTested:rawLots.reduce((a,x)=>a+num(x.tested),0),totalPositive:rawLots.reduce((a,x)=>a+num(x.positive),0),totalDoubtful:rawLots.reduce((a,x)=>a+num(x.doubtful),0),multiPass:[...groupMap.values()].filter(g=>rawLots.filter(x=>x.ede===g.ede&&x.campaign===g.camp).length>1).map(g=>({ede:g.ede,campaign:g.camp,lots:rawLots.filter(x=>x.ede===g.ede&&x.campaign===g.camp).length,tested:g.tested,positive:g.positive,doubtful:0}))};
}
function showCtrlProphyImportRecap_v1109(r){
  const camps=(r.campaigns||[]).join(' · ')||'—',edes=(r.edes||[]).join(', ')||'—';
  const rejected=(r.rejectedRows||[]).slice(0,10).map(x=>`Ligne ${x.row} : ${esc(x.reason)}`).join('<br>');
  const multi=(r.multiPass||[]).slice(0,10).map(x=>`${esc(x.ede)} : ${num(x.lots)} passages · ${num(x.tested)} dépistés · ${num(x.positive)} positif(s) · ${num(x.doubtful)} douteux`).join('<br>');
  openModal(`<h2>Import Contrôle prophylaxie PTB terminé</h2><div class="grid kpi-grid"><div class="campaign-kpi"><span>Cheptels / prophylaxies</span><strong>${num(r.imported)}</strong></div><div class="campaign-kpi"><span>Lignes prises en compte</span><strong>${num(r.importedRows)}</strong></div><div class="campaign-kpi"><span>Bovins analysés cumulés</span><strong>${num(r.totalTested)}</strong></div><div class="campaign-kpi"><span>Positifs cumulés</span><strong>${num(r.totalPositive)}</strong></div><div class="campaign-kpi"><span>Douteux cumulés</span><strong>${num(r.totalDoubtful)}</strong></div><div class="campaign-kpi"><span>Lignes rejetées</span><strong>${num(r.rejected)}</strong></div><div class="campaign-kpi"><span>Non engagés ignorés</span><strong>${num(r.nonEngagedIgnored)}</strong></div></div><div class="notice"><b>Campagne(s) détectée(s) :</b> ${esc(camps)}<br><b>EDE importé(s) :</b> ${esc(edes)}</div><div class="success-box">Toutes les lignes d’un même cheptel sont conservées comme passages distincts et cumulées pour le résultat de campagne.</div>${multi?`<div class="notice"><b>Prophylaxies réalisées en plusieurs passages :</b><br>${multi}</div>`:''}${rejected?`<div class="notice warning"><b>Lignes non importées :</b><br>${rejected}</div>`:''}<div class="actions"><button class="primary" id="ctrlProphyImportRecapClose">OK</button></div>`);
  const b=$('#ctrlProphyImportRecapClose');if(b)b.onclick=closeModal;
}

async function importAnalysis(file,dept){
  const text=await file.text(),rows=parseDelimited(text),arr=[],rejected=[];
  rows.forEach((r,i)=>{
    const disease=pick(r,'Code maladie'),base=pick(r,"Base de l'analyse"),type=pick(r,"Type d'analyse"),context=pick(r,'Contexte');
    if(disease!=='PTB'||base!=='S'||type!=='I'||context!=='P'){rejected.push({row:i+2,reason:`Critères ${disease||'—'}/${base||'—'}/${type||'—'}/${context||'—'}`});return;}
    const ede=digits(pick(r,"N° d'exploitation")),sampleDate=parseFrenchDate(pick(r,'Date de prélèvement')),camp=campaignFromDate(sampleDate);
    if(!ede||!camp){rejected.push({row:i+2,reason:!ede?'EDE manquant':'Date de prélèvement invalide'});return;}
    arr.push({id:key(dept,ede,camp,pick(r,"N° incrément du lot d'analyse")||i,pick(r,'Numéro du dossier laboratoire')),dept,ede,campaign:camp,sampleDate,tested:num(pick(r,"Nombre d'analyse ou de prélèvements effectués")),positive:num(pick(r,"Nombre d'analyses positives")),animalsConcerned:num(pick(r,"Nombre d'animaux concernés par l'analyse")),lastUpdate:parseFrenchDate(pick(r,'Date de la dernière mise à jour')),labFile:pick(r,'Numéro du dossier laboratoire'),raw:r});
  });
  const importedCampaigns=[...new Set(arr.map(x=>x.campaign))];
  const keep=state.analysisLots.filter(x=>Number(x.dept)!==Number(dept)||!importedCampaigns.includes(String(x.campaign)));
  await db.clear('analysisLots');if(keep.length||arr.length)await db.bulkPut('analysisLots',[...keep,...arr]);

  const createdCampaigns=[];
  for(const a of arr){
    if(state.campaigns.some(c=>String(c.ede)===String(a.ede)&&String(c.campaign)===String(a.campaign)))continue;
    if(createdCampaigns.some(c=>String(c.ede)===String(a.ede)&&String(c.campaign)===String(a.campaign)))continue;
    const h=herdByEde(a.ede)||{};
    const prev=historyFor(a.ede).find(c=>String(c.campaign)!==String(a.campaign))||{};
    const screening=h.currentCampaignScreening||h.screeningPlanned||prev.prophyNext||'';
    createdCampaigns.push({id:key(a.campaign,a.ede),campaign:a.campaign,ede:String(a.ede),dept:Number(dept),name:h.name||'',mode:h.mode||prev.mode||'',protocol:h.protocol||prev.protocol||'1 bis',protocolYear:h.protocolYear||'',screeningPlanned:screening,method:'Sérologie individuelle',tested:0,negative:0,doubtful:0,positive:0,status:'',campaignDate:a.sampleDate||'',comment:`Fiche campagne créée automatiquement lors de l'import analyses AGDS du ${today()}`});
  }
  if(createdCampaigns.length){await db.bulkPut('campaigns',createdCampaigns);state.campaigns=await db.all('campaigns');}
  state.analysisLots=await db.all('analysisLots');
  const edes=[...new Set(arr.map(x=>String(x.ede)))],lots=arr.length,totalTested=arr.reduce((s,x)=>s+num(x.tested),0),totalPositive=arr.reduce((s,x)=>s+num(x.positive),0);
  return{kind:'analysis',fileName:file.name||'',dept:Number(dept),rowsRead:rows.length,imported:lots,rejected:rejected.length,rejectedRows:rejected,campaigns:importedCampaigns,edes,createdCampaigns:createdCampaigns.map(c=>String(c.ede)),totalTested,totalPositive};
}
function showAnalysisImportRecap_v1107(r){
  const camps=(r.campaigns||[]).join(' · ')||'—',edes=(r.edes||[]).join(', ')||'—',created=(r.createdCampaigns||[]).join(', ');
  const rejected=(r.rejectedRows||[]).slice(0,10).map(x=>`Ligne ${x.row} : ${esc(x.reason)}`).join('<br>');
  openModal(`<h2>Import analyses AGDS terminé</h2><div class="grid kpi-grid"><div class="campaign-kpi"><span>Prophylaxies importées</span><strong>${num(r.imported)}</strong></div><div class="campaign-kpi"><span>Bovins dépistés</span><strong>${num(r.totalTested)}</strong></div><div class="campaign-kpi"><span>Positifs</span><strong>${num(r.totalPositive)}</strong></div><div class="campaign-kpi"><span>Lignes rejetées</span><strong>${num(r.rejected)}</strong></div></div><div class="notice"><b>Campagne(s) détectée(s) :</b> ${esc(camps)}<br><b>EDE importé(s) :</b> ${esc(edes)}${created?`<br><b>Fiche(s) campagne créée(s) automatiquement :</b> ${esc(created)}`:''}</div>${created?'<div class="success-box">Les analyses sans fiche campagne existante sont désormais rattachées automatiquement et remontent dans « À traiter ».</div>':''}${rejected?`<div class="notice warning"><b>Lignes non importées :</b><br>${rejected}</div>`:''}<div class="actions"><button class="primary" id="analysisImportRecapClose">OK</button></div>`);
  const b=$('#analysisImportRecapClose');if(b)b.onclick=closeModal;
}

function runExport(type){let rows=[],headers=[];const herdRows=state.herds.map(h=>({Département:h.dept,EDE:h.ede,Nom:h.name,Commune:h.commune,Mode:h.mode,Qualification:h.currentQualification,Vétérinaire:h.vet}));if(type==='engages'){rows=herdRows;headers=Object.keys(rows[0]||{})}else if(type.startsWith('garantie')||type.startsWith('ass')){const guarantee=type.startsWith('garantie'),dept=type.endsWith('32')?32:type.endsWith('65')?65:null;rows=herdRows.filter((r,i)=>{const h=state.herds[i];return norm(h.mode).includes(guarantee?'garantie':'assain')&&(!dept||Number(h.dept)===dept)});headers=Object.keys(herdRows[0]||{})}else if(type==='bilan'){rows=[balance()];headers=Object.keys(rows[0])}else if(type==='positifs'){rows=[...analysisAggregate().values()].filter(a=>a.positive>0).map(a=>({EDE:a.ede,Nom:herdByEde(a.ede)?.name||'',Dépistés:a.tested,Négatifs:a.negative,Positifs:a.positive,Date:fmtDate(a.last),Statut:a.status}));headers=Object.keys(rows[0]||{EDE:'',Nom:'',Dépistés:'',Négatifs:'',Positifs:'',Date:'',Statut:''})}else if(type==='nonnegpresent'){const ai=animalIndex();rows=state.nonnegatives.filter(n=>(ai.get(String(n.animalId))?.presence||n.presence)==='Présent'&&isCountedNonNegative(n)).map(n=>({...n,animalName:ai.get(String(n.animalId))?.name||''}));headers=['campaign','dept','ede','animalId','animalName','result','date','comment']}else if(type==='descendants'){rows=state.descendants;headers=['dept','ede','motherId','animalId','birthDate','presence','exitDate','exitCause','comment']}else if(type==='introducedAnimals'){const ai=animalIndex();rows=state.introductions.map(i=>{const a=ai.get(String(i.animalId))||{};return{Département:i.dept||herdByEde(i.ede)?.dept||'',EDE:i.ede,Éleveur:herdByEde(i.ede)?.name||'',Bovin:i.animalId,'Date introduction':fmtDate(i.entryDate),'Date naissance':fmtDate(i.birthDate||a.birthDate),Présence:effectiveAnimalData(i).presence,'Date sortie':fmtDate(effectiveAnimalData(i).exitDate),Origine:i.origin||'',EXCIN:i.excinAgds?'Oui':'Non','EXCIN clôturée':i.excinClosed?'Oui':'Non',Contrôle:i.control||i.result||'',Commentaire:i.comment||''}});headers=Object.keys(rows[0]||{EDE:'',Bovin:''})}else if(type==='introductions'){rows=state.introductions;headers=['dept','ede','animalId','entryDate','origin','control','result','comment']}else if(type==='animalsAll'||type==='animalsPresent'){const engaged=new Set(engagedHerds().map(h=>String(h.ede)));rows=state.animals.filter(a=>(type==='animalsAll'||engaged.has(String(a.ede)))&&(type==='animalsAll'||a.presence==='Présent')).map(a=>({Département:a.dept,EDE:a.ede,'N° bovin':a.animalId,'N° travail':a.workNo,Nom:a.name,Sexe:a.sex,'Date naissance':fmtDate(a.birthDate),Présence:a.presence,'Date sortie':fmtDate(a.exitDate),'Cause sortie':a.exitCause,'N° mère':a.motherId}));headers=Object.keys(rows[0]||{'Département':'','EDE':'','N° bovin':''})}else if(type==='nextProgramming'){rows=filteredProgrammingRows().map(r=>({Département:r.dept,EDE:r.ede,Éleveur:r.name,Mode:r.mode,'Statut actuel':r.currentStatus,'Campagne préparée':nextCampaign(),Catégorie:r.category,Programmation:r.programming,'Bovins programmés estimés':programmedAnimalCount(r),'>40 animaux':programmedAnimalCount(r)>40?'Oui':'Non',Source:r.source}));headers=Object.keys(rows[0]||{Département:'',EDE:'',Éleveur:'',Catégorie:'',Programmation:''})}else if(type==='campaignFollowup'){const ag=analysisAggregate();rows=state.campaigns.filter(c=>c.campaign===state.campaign).map(c=>{const h=herdByEde(c.ede),a=ag.get(String(c.ede)),p=managementProposal(c.ede,a);return{EDE:c.ede,Nom:h?.name||c.name,Mode:h?.mode||c.mode,'Résultat reçu':a?'Oui':'Non','Dépistés':a?.tested||'',Positifs:a?.positive||'',Statut:a?.status||'En attente','Qualification proposée':p.qualification,'N+1 proposé':p.nextScreening,'Cas référentiel':p.caseRef}});headers=Object.keys(rows[0]||{EDE:'',Nom:''})};download(`PTB_${type}_${state.campaign.replace('/','-')}.csv`,toCSV(rows,headers),'text/csv;charset=utf-8')}

async function makeBackup(){const obj={version:APP_VERSION,createdAt:new Date().toISOString(),meta:state.meta};for(const s of STORES.filter(x=>x!=='meta'))obj[s]=await db.all(s);download(`PTB_GDS_backup_${today()}.json`,JSON.stringify(obj,null,2),'application/json')}
async function restoreBackup(file){if(!file)return;const obj=JSON.parse(await file.text());for(const s of STORES.filter(x=>x!=='meta')){await db.clear(s);if(Array.isArray(obj[s]))await db.bulkPut(s,obj[s])}if(obj.meta)for(const [k,v] of Object.entries(obj.meta))await setMeta(k,v);await loadState();render();toast('Sauvegarde restaurée')}
async function resetDb(){if(!confirm('Effacer toutes les données locales de l’application ?'))return;for(const s of STORES)await db.clear(s);await loadState();render()}

async function supabaseRequest(path,opts={}){const url=state.meta.supabaseUrl,keyv=state.meta.supabaseKey;if(!url||!keyv)throw new Error('Supabase non configuré');const token=state.auth.accessToken||keyv;const r=await fetch(url+'/rest/v1/'+path,{...opts,headers:{apikey:keyv,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal',...(opts.headers||{})}});if(!r.ok)throw new Error(await r.text());return r.status===204?null:r.json()}
async function authRequest(path,body){const url=state.meta.supabaseUrl,keyv=state.meta.supabaseKey;if(!url||!keyv)throw new Error('Supabase non configuré');const r=await fetch(url+'/auth/v1/'+path,{method:'POST',headers:{apikey:keyv,'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error_description||data.msg||data.message||'Erreur authentification');return data}
async function adminCreateCloudUser(){
  if(!isAdmin())return toast('Création réservée à un administrateur');
  try{
    const email=$('#newUserEmail')?.value.trim().toLowerCase()||'';
    const password=$('#newUserPassword')?.value||'';
    const role=$('#newUserRole')?.value||'read';
    if(!email||!email.includes('@'))return toast('Renseigne une adresse e-mail valide');
    if(password.length<6)return toast('Le mot de passe initial doit contenir au moins 6 caractères');
    const existing=await supabaseRequest(`ptb_user_profiles?select=id,email&email=eq.${encodeURIComponent(email)}`,{method:'GET'}).catch(()=>[]);
    if(existing?.length)return toast('Ce collègue existe déjà');
    const data=await authRequest('signup',{email,password});
    const userId=data?.user?.id||'';
    if(!userId)throw new Error('Compte créé mais identifiant utilisateur non retourné. Vérifie les paramètres de confirmation e-mail Supabase.');
    // Le trigger crée le profil en lecture ; l’admin applique ensuite le rôle choisi.
    await new Promise(r=>setTimeout(r,150));
    await supabaseRequest(`ptb_user_profiles?id=eq.${encodeURIComponent(userId)}`,{method:'PATCH',body:JSON.stringify({role,active:true,email})});
    toast(`Collègue créé : ${email} — ${roleLabel(role)}`);
    if($('#newUserEmail'))$('#newUserEmail').value='';
    if($('#newUserPassword'))$('#newUserPassword').value='';
    if($('#newUserRole'))$('#newUserRole').value='read';
    await loadCloudUsers();
  }catch(e){console.error(e);toast('Création du collègue : '+(e.message||e));}
}

async function signupSupabase(){
  try{
    const email=$('#sbEmail')?.value.trim(),password=$('#sbPassword')?.value||'';
    if(!email||password.length<6)return toast('Renseigner un e-mail et un mot de passe d’au moins 6 caractères.');
    const data=await authRequest('signup',{email,password});
    if(data?.access_token){state.auth.accessToken=data.access_token;state.auth.refreshToken=data.refresh_token||'';state.auth.user=data.user||null;await loadProfile();toast('Compte créé en Consultation');render();}
    else toast('Compte créé. Vérifie ton e-mail si Supabase demande une confirmation.');
  }catch(e){toast('Création du compte : '+(e.message||e));}
}
async function loadProfile(){if(!cloudLoggedIn())return null;const rows=await supabaseRequest(`ptb_user_profiles?select=id,email,role,active&id=eq.${encodeURIComponent(state.auth.user.id)}`,{method:'GET'});state.auth.profile=rows?.[0]||{id:state.auth.user.id,email:state.auth.user.email,role:'read',active:true};return state.auth.profile}
function saveAuthLocal(){localStorage.setItem('ptb_auth',JSON.stringify({accessToken:state.auth.accessToken,refreshToken:state.auth.refreshToken,user:state.auth.user}))}
async function loginSupabase(){try{await setMeta('supabaseUrl',$('#sbUrl').value.trim().replace(/\/$/,''));await setMeta('supabaseKey',$('#sbKey').value.trim());const email=$('#sbEmail').value.trim(),password=$('#sbPassword').value;if(!email||!password)return toast('E-mail et mot de passe obligatoires');const d=await authRequest('token?grant_type=password',{email,password});state.auth.accessToken=d.access_token;state.auth.refreshToken=d.refresh_token;state.auth.user=d.user;saveAuthLocal();await loadProfile();if(state.auth.profile?.active===false)throw new Error('Compte désactivé');await pullSupabase();render();toast('Connexion réussie')}catch(e){console.error(e);toast('Connexion : '+e.message)}}
async function logoutSupabase(){state.auth={accessToken:'',refreshToken:'',user:null,profile:null};localStorage.removeItem('ptb_auth');render();toast('Déconnecté')}
async function restoreAuth(){try{const x=JSON.parse(localStorage.getItem('ptb_auth')||'null');if(!x?.accessToken)return;state.auth={...state.auth,...x};await loadProfile()}catch(e){console.warn('Session cloud non restaurée',e);localStorage.removeItem('ptb_auth');state.auth={accessToken:'',refreshToken:'',user:null,profile:null}}}
async function pushSupabase(){try{if(!cloudLoggedIn())throw new Error('Connecte-toi d’abord');if(!canWrite())throw new Error('Compte en lecture seule');const records=[];for(const s of STORES.filter(x=>x!=='meta'))for(const o of await db.all(s))records.push({dataset:s,id:o.id,payload:o,updated_at:new Date().toISOString()});for(let i=0;i<records.length;i+=500)await supabaseRequest('ptb_records?on_conflict=dataset,id',{method:'POST',body:JSON.stringify(records.slice(i,i+500))});for(const [k,v] of Object.entries(state.meta))if(!['supabaseKey'].includes(k))await supabaseRequest('ptb_records?on_conflict=dataset,id',{method:'POST',body:JSON.stringify([{dataset:'meta',id:k,payload:{id:k,value:v},updated_at:new Date().toISOString()}])});toast('Base envoyée dans Supabase')}catch(e){console.error(e);toast('Supabase : '+e.message)}}
async function pullSupabase(){try{if(!cloudLoggedIn())throw new Error('Connecte-toi d’abord');const rows=await supabaseRequest('ptb_records?select=dataset,id,payload',{method:'GET'});if(!rows?.length){toast('Base cloud vide : aucune donnée remplacée');return}for(const s of STORES)if(s!=='meta')await db.clear(s);for(const r of rows){const target=r.dataset==='meta'?'meta':r.dataset;if(STORES.includes(target)){if(target==='meta'&&r.payload?.id==='supabaseKey')continue;await db.put(target,r.payload)}}await loadState();render();toast('Données cloud récupérées')}catch(e){console.error(e);toast('Supabase : '+e.message)}}
async function loadCloudUsers(){try{const rows=await supabaseRequest('ptb_user_profiles?select=id,email,role,active&order=email.asc',{method:'GET'});const box=$('#cloudUsers');if(!box)return;box.innerHTML=`<div class="table-wrap"><table><thead><tr><th>E-mail</th><th>Rôle</th><th>Actif</th></tr></thead><tbody>${rows.map(u=>`<tr><td>${esc(u.email||u.id)}</td><td><select class="cloud-role" data-uid="${esc(u.id)}"><option value="read" ${u.role==='read'?'selected':''}>Consultation</option><option value="write" ${u.role==='write'?'selected':''}>Consultation + écriture</option><option value="admin" ${u.role==='admin'?'selected':''}>Administrateur</option></select></td><td><input class="cloud-active" data-uid="${esc(u.id)}" type="checkbox" ${u.active!==false?'checked':''}></td></tr>`).join('')}</tbody></table></div>`;$$('.cloud-role',box).forEach(el=>el.onchange=()=>updateCloudUser(el.dataset.uid,{role:el.value}));$$('.cloud-active',box).forEach(el=>el.onchange=()=>updateCloudUser(el.dataset.uid,{active:el.checked}))}catch(e){const box=$('#cloudUsers');if(box)box.innerHTML=`<div class="error">${esc(e.message)}</div>`}}
async function updateCloudUser(id,patch){if(!isAdmin())return;try{await supabaseRequest(`ptb_user_profiles?id=eq.${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify(patch)});toast('Droits mis à jour')}catch(e){toast('Droits : '+e.message)}}

let deferredInstallPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();
  deferredInstallPrompt=e;
  const b=document.getElementById('btnInstall');
  if(b){b.textContent='Installer l’appli';b.disabled=false;}
});
window.addEventListener('appinstalled',()=>{
  deferredInstallPrompt=null;
  const b=document.getElementById('btnInstall');
  if(b){b.textContent='Appli installée';b.disabled=true;}
});
function isStandaloneMode(){
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone===true;
}
async function installApp(){
  if(isStandaloneMode()){
    toast('L’application est déjà installée sur cet appareil.');
    return;
  }
  if(deferredInstallPrompt){
    const p=deferredInstallPrompt;
    deferredInstallPrompt=null;
    await p.prompt();
    try{await p.userChoice}catch(e){}
    return;
  }
  const ua=navigator.userAgent||'';
  if(/iphone|ipad|ipod/i.test(ua)) toast('Sur iPhone/iPad : Partager → Sur l’écran d’accueil.');
  else if(/android/i.test(ua)) toast('Dans Chrome : menu ⋮ → Installer l’application / Ajouter à l’écran d’accueil.');
  else toast('Dans Chrome/Edge : utilise l’icône d’installation dans la barre d’adresse ou le menu ⋮ → Installer Paratuberculose GDS 32-65.');
}



/* ===== Correctifs v1.2.54 : fiche, analyses, remboursements, exports, programmation ===== */
function manualAnalysisRowsForHerd(ede,campaign=state.campaign){
  return state.analysisLots.filter(x=>x.manual&&String(x.ede)===String(ede)&&String(x.campaign)===String(campaign))
    .slice().sort((a,b)=>String(b.sampleDate||'').localeCompare(String(a.sampleDate||''))||String(b.id||'').localeCompare(String(a.id||'')));
}
function analysisLotCoverageHTML(lot){
  const planned=num(lot.plannedCount),tested=num(lot.tested);
  if(!planned)return '—';
  const rate=tested/planned*100,ok=coverageRequirementSatisfied(planned,tested);
  return `<div class="coverage-box ${ok?'coverage-ok':'coverage-low'}"><b>${pct1(rate)}</b><br><small>${tested} / ${planned} prévus</small>${planned<=10?`<br><small>${ok?'✓':'⚠'} 1 bovin peut manquer</small>`:''}</div>`;
}

function analysisTable(rows){
  if(!rows||!rows.length)return '<div class="empty">Aucune analyse.</div>';
  return `<div class="table-wrap"><table><thead><tr><th>Population prévue</th><th>Programmés</th><th>Dépistés</th><th>Réalisation</th><th>Négatifs</th><th>Positifs</th><th>Douteux</th><th>Hémolysés</th><th>Ininterprétables</th><th>Prélèvement</th><th>Dossier labo</th><th>Statut</th></tr></thead><tbody>${rows.map(r=>{
    const ede=String(r.ede||''),campaign=r.campaign||state.campaign;
    const planned=num(r.plannedCount ?? r.programmed ?? r.planned ?? 0),tested=num(r.tested ?? r.screened ?? 0);
    const population=r.plannedPopulation||analysisPopulationForHerd(ede,campaign)||'À préciser';
    const coverage=planned?analysisLotCoverageHTML({plannedCount:planned,tested}):'—';
    return `<tr><td>${esc(population)}</td><td>${planned||'—'}</td><td>${tested}</td><td>${coverage}</td><td>${num(r.negative)}</td><td><strong>${num(r.positive)}</strong></td><td>${num(r.doubtful)}</td><td>${num(r.hemolyzed)}</td><td>${num(r.uninterpretable)}</td><td>${fmtDate(r.sampleDate||r.date)}</td><td>${esc(r.labFile||r.labDossier||'')}</td><td>${esc(r.status||'')}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function analysisDetailForHerdHTML(ede,campaign=state.campaign){
  const manual=manualAnalysisRowsForHerd(ede,campaign);
  if(manual.length){
    const agg=effectiveAnalysisForHerd(ede,campaign);return `<div class="table-wrap"><table><thead><tr><th>Population prévue</th><th>Programmés</th><th>Dépistés</th><th>Réalisation</th><th>Négatifs</th><th>Positifs</th><th>Douteux</th><th>Hémolysés</th><th>Ininterprétables</th><th>Prélèvement</th><th>Dossier labo</th><th></th></tr></thead><tbody>${manual.map(r=>`<tr><td>${esc(r.plannedPopulation||analysisPopulationForHerd(ede,campaign)||'À préciser')}</td><td>${num(r.plannedCount)||'—'}</td><td>${num(r.tested)}</td><td>${analysisLotCoverageHTML(r)}</td><td>${num(r.negative)}</td><td><strong>${num(r.positive)}</strong></td><td>${num(r.doubtful)}</td><td>${num(r.hemolyzed)}</td><td>${num(r.uninterpretable)}</td><td>${fmtDate(r.sampleDate)}</td><td>${esc(r.labFile||'')}</td><td><button class="ghost analysis-edit" data-analysis-id="${esc(r.id)}">Modifier</button></td></tr>`).join('')}</tbody></table></div><div class="actions" style="margin-top:12px"><button class="primary analysis-treat" data-ede="${esc(ede)}">${agg?.status==='TRAITÉ'?'Prophylaxie validée ✓':(num(agg?.positive)>0||num(agg?.doubtful)>0||num(agg?.hemolyzed)>0||num(agg?.uninterpretable)>0?'Traiter la prophylaxie':'Valider la prophylaxie')}</button></div>`;
  }
  const a=effectiveAnalysisForHerd(ede,campaign);
  return a?analysisTable([a]):'<div class="empty">Aucun résultat de prophylaxie enregistré pour cette campagne.</div>';
}

function herdDetailHTML(ede){
  if(!ede)return pageHead('Éleveur','Aucun dossier sélectionné');
  const h=herdByEde(ede)||{ede},hist=historyFor(ede),nn=state.nonnegatives.filter(x=>String(x.ede)===String(ede)),desc=state.descendants.filter(x=>String(x.ede)===String(ede)),intro=state.introductions.filter(x=>String(x.ede)===String(ede)),c=currentCampaignRecord(ede)||{},a=effectiveAnalysisForHerd(ede),p=managementProposal(ede,a),isGuarantee=norm(h.mode).includes('garantie'),qAgds=String(h.qualificationAgds||h.currentQualification||'').trim(),oop=activeOutOfProphyPositive(ede,state.campaign),qSigalBase=canonicalSigal(sigalQualificationDisplay(h,c)),qSigal=oop?'S1':qSigalBase,qSigalSource=oop?'Décision plus récente dans l’application : PCR positive hors prophylaxie':sigalQualificationSource(h,c),qStatus=oop?'Garantie suspendue':(h.statusOverride||statusForQualification(qAgds,qSigal)),qCurrent=qSigal||qAgds||c.status||h.currentQualification,protocolYear=c.protocolYear||protocolYearValue(c,h)||'',nnPresent=nn.filter(x=>effectiveAnimalData(x).presence==='Présent'&&isCountedNonNegative(x)).length,nnOpen=nn.filter(nonNegativeOpen).length,descOpen=desc.filter(trackingOpen).length,descClose=desc.filter(trackingToClose).length,introOpen=intro.filter(trackingOpen).length,introClose=intro.filter(trackingToClose).length;
  return `<button class="ghost back-btn" id="backToHerds">← Retour</button>
  <div class="herd-head"><div>${pageHead(h.name||'Éleveur',`EDE ${esc(ede)} · département ${esc(h.dept||'')}`)}</div><div class="stat-line">${badgeMode(h.mode)}<span class="stat-pill">${esc(qCurrent||'Qualification non renseignée')}</span><span class="stat-pill update-pill"><b>Dernière MAJ :</b> ${esc(herdLastUpdateLabel(h))}</span><span class="stat-pill"><b>Dernier non négatif éliminé :</b> ${lastNonNegativeEliminationDate(ede)?fmtDate(lastNonNegativeEliminationDate(ede)):'Aucune date renseignée'}</span></div></div>
  <div class="grid kpi-grid">${herdKpi('Non négatifs présents',nnPresent,`${nnOpen} dossier(s) en cours`,'nonneg','present')}${herdKpi('Descendants à suivre',descOpen,descClose?`${descClose} à vérifier / clôturer AGDS`:'aucun à clôturer détecté','desc','open')}${isGuarantee?herdKpi('Introductions à suivre',introOpen,introClose?`${introClose} à vérifier / clôturer AGDS`:'aucune à clôturer détectée','intro','open'):''}</div>
  <div class="quick-followup card"><div><span>Maintenant</span><strong>${esc(qStatus)}${protocolYear||protocolStageLabel(c,h)?` · ${esc(protocolYear||protocolStageLabel(c,h))}`:''}</strong></div><div><span>À faire ensuite</span><strong>${esc(campaignAction({...c,analysis:a}).label)}</strong><small>${esc(nextScreeningFromHistory(ede))}</small></div><div><span>Suivis animaux</span><strong>${nnOpen} non négatif(s) · ${descOpen} EXCME ouvert(s)${isGuarantee?` · ${introOpen} EXCIN ouvert(s)`:''}</strong></div></div>
  <div class="section-nav"><a href="#situation">Situation</a><a href="#analyses">Analyses</a><a href="#nonneg">Non négatifs (${nn.length})</a><a href="#desc">Descendants (${desc.length})</a>${isGuarantee?`<a href="#intro">Introductions (${intro.length})</a>`:''}<a href="#history">Historique</a></div>
  <section id="situation" class="herd-section card"><div class="page-head"><div><h2>Situation et suite prévue</h2><p>Lecture chronologique N-1 → N → N+1</p></div><button class="ghost" id="btnEditHerd">Modifier la fiche</button></div>
  <div class="card" style="margin-bottom:12px"><h3>N-1 · situation précédente</h3><div class="form-grid"><div><b>Campagne</b><br>${esc(h.previousCampaign||'Non renseignée')}</div><div><b>Qualification AGDS</b><br>${esc(qualFull(h.previousAgds||'','agds')||'Non renseignée')}</div><div><b>Qualification SIGAL</b><br>${esc(qualFull(h.previousSigal||h.qualificationNational||'','sigal')||h.previousSigal||h.qualificationNational||'Non renseignée')}</div><div><b>Statut</b><br>${esc(h.previousStatus||'Non renseigné')}</div></div></div>
  <div class="card current-situation-card" style="margin-bottom:12px"><h3>N · situation actuelle</h3><div class="form-grid"><div><b>Campagne</b><br>${esc(h.currentStatusCampaign||state.campaign)}</div><div><b>Qualification AGDS</b><br>${esc(qualFull(qAgds,'agds')||qAgds||'Non renseignée')}</div><div><b>Qualification SIGAL</b><br>${esc(qualFull(qSigal,'sigal')||qSigal||'Non renseignée')}</div><div><b>Statut</b><br><b>${esc(qStatus)}</b> <span class="help">${esc(currentStatusTrace(h))}</span></div><div><b>Année protocole / ancienneté</b><br>${esc(protocolYear||protocolStageLabel(c,h)||'Non renseignée')}</div><div><b>Source SIGAL</b><br><span class="help">${esc(qSigalSource)}</span></div></div></div>
  <div class="card"><h3>N+1 · suite prévue</h3><div><b>Type de dépistage</b><br>${esc(nextScreeningFromHistory(ede))}</div></div>
  <div class="field full" style="margin-top:12px"><b>Pourquoi / commentaire</b><br>${esc(h.comment||h.currentSituation||'')}</div>${statusHistoryHTML(h)}${bo2TraceHTML(h)}
  ${Number(h.dept)===32?`<div class="reimbursement-box"><div class="page-head"><div><h3>Remboursement analyses - Gers (32)</h3><p class="help">Saisie indépendante de la fiche de situation.</p></div><button type="button" class="primary edit-reimbursement" id="btnEditReimbursement" data-edit-reimbursement="${esc(ede)}">Saisir / modifier</button></div><div class="form-grid"><div><b>Facture reçue</b><br>${esc(h.invoiceReceived||'Non')}</div><div><b>Date réception</b><br>${fmtDate(h.invoiceReceivedDate)}</div><div><b>Année de remboursement</b><br>${esc(h.reimbursementYear||'Non renseignée')} / 4</div><div><b>Date réponse compta</b><br>${fmtDate(h.accountingReplyDate)}</div></div></div>`:''}
  ${isGuarantee?`<div class="actions" style="margin:12px 0"><button class="primary" id="btnHerdAssistant">Ouvrir l’assistant référentiel</button></div>${firstIntentionHTML(ede,a,state.analysisTreatments.find(x=>x.id===key(String(ede),state.campaign))||a?.treatment||{})}${decisionHTML(p)}`:''}</section>
  <section id="analyses" class="herd-section card"><div class="page-head"><div><h2>Analyses - ${esc(state.campaign)}</h2></div><div class="actions">${importedAnalysisLotsForHerd_v1112(ede).length?`<button class="ghost" id="btnImportedAnalysisLotsV1112">Voir les passages importés (${importedAnalysisLotsForHerd_v1112(ede).length})</button>`:''}<button class="primary" id="btnAddAnalysisForHerd">+ Ajouter une analyse manuelle</button></div></div>${outOfProphySummaryHTML(ede)}${analysisDetailForHerdHTML(ede)}</section>
  <div class="herd-management-grid"><section id="nonneg" class="herd-section card management-panel"><div class="page-head"><div><h2>Non négatifs</h2><p>${nn.length} animal(aux) · présence automatique : sans date de sortie = présent</p></div><button class="primary" id="btnAddNNForHerd">+ Ajouter</button></div>${nonNegTableForHerd(nn)}</section><section id="desc" class="herd-section card management-panel"><div class="page-head"><div><h2>Descendants</h2><p>${descOpen} non clôturé(s)${descClose?` · ${descClose} à clôturer AGDS`:''}</p></div><button class="primary" id="btnAddDescForHerd">+ Ajouter</button></div>${descendantTable(desc)}</section>${isGuarantee?`<section id="intro" class="herd-section card management-panel"><div class="page-head"><div><h2>Introductions</h2><p>${introOpen} non clôturée(s)${introClose?` · ${introClose} à clôturer AGDS`:''}</p></div><button class="primary" id="btnAddIntroForHerd">+ Ajouter</button></div>${introductionTable(intro)}</section>`:''}</div>
  <section id="history" class="herd-section card"><h2>Historique campagnes</h2><p class="help">Chaque campagne est modifiable. Hémolysés et ininterprétables sont inclus dans le détail des résultats lorsqu’ils existent.</p><div class="timeline">${hist.map(historyEventHTML).join('')||'<div class="empty">Pas d’historique.</div>'}</div></section>`;
}

function programmingTableHTML(rows){
  if(!rows.length)return'<div class="empty">Aucun cheptel dans cette catégorie.</div>';
  return `<div class="table-wrap"><table><thead><tr><th>Dépt</th><th>EDE</th><th>Éleveur</th><th>Mode</th><th>Statut actuel</th><th>Programmation ${esc(nextCampaign())}</th><th>Bovins à dépister</th><th>&gt;40 ?</th><th>Source</th></tr></thead><tbody>${rows.map(r=>{const n=programmedAnimalCount(r);return`<tr class="click-row ${n>40?'programming-over40':''}" data-herd="${esc(r.ede)}"><td>${esc(r.dept)}</td><td><strong>${esc(r.ede)}</strong></td><td>${esc(r.name)}</td><td>${badgeMode(r.mode)}</td><td>${esc(r.currentStatus)}</td><td><strong>${esc(r.category)}</strong><br><small>${esc(r.programming)}</small></td><td><strong>${n||0}</strong></td><td>${n>40?`<span class="over40-badge">Oui · ${n}</span>`:'Non'}</td><td>${esc(r.source)}</td></tr>`}).join('')}</tbody></table></div>`;
}
function programmingViewHTML(){
  const rows=filteredProgrammingRows();
  return pageHead('Programmation N+1',`Préparation de la campagne ${esc(nextCampaign())} à partir de ${esc(state.campaign)}`)+`<div class="card"><div class="toolbar"><input id="progQ" type="search" placeholder="EDE, éleveur, statut, programmation…"><select id="progDept"><option value="">32 + 65</option><option value="32">32</option><option value="65">65</option></select><select id="progMode"><option value="">Garantie + Assainissement</option><option>Garantie</option><option>Assainissement</option></select><select id="progCat"><option value="">Toutes les programmations</option><option>Année intermédiaire</option><option>&gt;24 mois</option><option>24-72 mois</option><option>À vérifier</option></select></div><p class="help">La charge de dépistage est affichée directement au niveau de chaque cheptel. Les lignes &gt;40 animaux sont mises en évidence.</p><div id="programmingTable">${programmingTableHTML(rows)}</div></div>`;
}
function enhanceProgrammingUI(){
  if(state.view!=='programming')return;
  const table=$('#programmingTable'); if(!table)return;
  let panel=$('#programmingExtraTools');
  if(!panel){panel=document.createElement('div');panel.id='programmingExtraTools';panel.className='card programming-extra-tools';table.parentElement?.insertBefore(panel,table);}
  panel.innerHTML=`<div class="page-head"><div><h2>Exports de la sélection</h2><p class="help">Même sélection que les filtres affichés ci-dessous.</p></div></div><div class="actions"><button class="primary" id="progExcelFull">Excel complet</button><button class="ghost" id="progCsvFull">CSV complet</button><button class="ghost" id="progCsvEde">CSV N° cheptel uniquement</button></div>`;
  $('#progExcelFull').onclick=exportProgrammingExcel; $('#progCsvFull').onclick=()=>runExport('nextProgramming'); $('#progCsvEde').onclick=exportProgrammingEdeCsv;
}

function herdExportSelection(type){
  let rows=[...state.herds];
  if(type==='engages32'||type==='all32')rows=rows.filter(h=>Number(h.dept)===32);
  else if(type==='engages65'||type==='all65')rows=rows.filter(h=>Number(h.dept)===65);
  else if(type==='garantie')rows=rows.filter(h=>norm(h.mode).includes('garantie'));
  else if(type==='garantie32')rows=rows.filter(h=>Number(h.dept)===32&&norm(h.mode).includes('garantie'));
  else if(type==='garantie65')rows=rows.filter(h=>Number(h.dept)===65&&norm(h.mode).includes('garantie'));
  else if(type==='ass')rows=rows.filter(h=>norm(h.mode).includes('assain'));
  else if(type==='ass32')rows=rows.filter(h=>Number(h.dept)===32&&norm(h.mode).includes('assain'));
  else if(type==='ass65')rows=rows.filter(h=>Number(h.dept)===65&&norm(h.mode).includes('assain'));
  const seen=new Set();return rows.filter(h=>{const e=String(h.ede||'');if(!e||seen.has(e))return false;seen.add(e);return true});
}
function cleanHerdForExcel(h){
  const out={};for(const [k,v] of Object.entries(h||{})){if(k==='raw')continue;out[k]=(v&&typeof v==='object')?JSON.stringify(v):v;}return out;
}
function exportHerdExcel(type,label='cheptels'){
  if(!window.XLSX)return toast('Bibliothèque Excel indisponible');
  const rows=herdExportSelection(type).map(cleanHerdForExcel),wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows.length?rows:[{Info:'Aucun cheptel'}]);XLSX.utils.book_append_sheet(wb,ws,'CHEPTELS');XLSX.writeFile(wb,`PTB_${label}_${today()}.xlsx`);toast(`${rows.length} cheptel(s) exporté(s) en Excel`);
}
function exportHerdEdeCsv(type,label='cheptels'){
  const rows=herdExportSelection(type).map(h=>({'N° cheptel':String(h.ede||'')}));download(`PTB_${label}_EDE_${today()}.csv`,toCSV(rows,['N° cheptel']),'text/csv;charset=utf-8');toast(`${rows.length} n° de cheptel exporté(s)`);
}
function herdExportRow(title,type){return `<tr><td><strong>${esc(title)}</strong></td><td>${herdExportSelection(type).length}</td><td><button class="ghost herd-xlsx" data-type="${esc(type)}" data-label="${esc(title.replace(/\s+/g,'_'))}">Excel complet</button></td><td><button class="ghost herd-ede-csv" data-type="${esc(type)}" data-label="${esc(title.replace(/\s+/g,'_'))}">CSV N° cheptel</button></td></tr>`;}
views.exports=function(){return pageHead('Exports','Exports complets et fichiers AGDS minimalistes')+`<div class="card"><h2>Listes de cheptels</h2><p class="help">Excel complet = toutes les colonnes disponibles dans la fiche éleveur. CSV N° cheptel = une seule colonne, pour import AGDS.</p><div class="table-wrap"><table><thead><tr><th>Liste</th><th>Nombre</th><th>Excel complet</th><th>CSV AGDS</th></tr></thead><tbody>${herdExportRow('Tous les engagés 32','engages32')}${herdExportRow('Tous les engagés 65','engages65')}${herdExportRow('Garantie 32','garantie32')}${herdExportRow('Garantie 65','garantie65')}${herdExportRow('Assainissement 32','ass32')}${herdExportRow('Assainissement 65','ass65')}</tbody></table></div></div><div class="card"><h2>Bovins</h2><div class="actions"><button class="primary export-btn" data-export="animalsPresent">Bovins présents des engagés</button><button class="ghost export-btn" data-export="animalsAll">Tous bovins chargés</button><button class="ghost export-btn" data-export="nonnegpresent">Non négatifs présents</button><button class="ghost export-btn" data-export="descendants">Descendants</button><button class="ghost export-btn" data-export="introducedAnimals">Bovins introduits</button></div></div><div class="card"><h2>Suivi campagne</h2><div class="actions"><button class="ghost export-btn" data-export="positifs">Cheptels positifs</button><button class="ghost export-btn" data-export="campaignFollowup">Suivi de tous les engagés</button><button class="ghost export-btn" data-export="introductions">Introductions</button></div></div><div class="card"><h2>Sauvegarde complète Excel</h2><button class="primary" id="exportFullExcel">Exporter toute la base en Excel</button></div>`;};
function enhanceExportsUI(){
  if(state.view!=='exports')return;
  $$('.herd-xlsx').forEach(b=>b.onclick=()=>exportHerdExcel(b.dataset.type,b.dataset.label||b.dataset.type));
  $$('.herd-ede-csv').forEach(b=>b.onclick=()=>exportHerdEdeCsv(b.dataset.type,b.dataset.label||b.dataset.type));
}
/* ===== fin correctifs v1.2.54 ===== */


/* ===== v1.2.59 : programmation à la date anniversaire, MAJ animaux/vétérinaires, mémo ===== */
async function applyV157DataUpdate(){
  if(state.meta.dataUpdateV157)return;
  const u=window.PTB_V157_UPDATE;if(!u)return;
  if(Array.isArray(u.animals)){
    await db.clear('animals');
    if(u.animals.length)await db.bulkPut('animals',u.animals);
  }
  const hmap=new Map((u.herds||[]).map(x=>[String(x.ede),x]));
  const changed=[];
  for(const h of state.herds){
    const p=hmap.get(String(h.ede));if(!p)continue;
    changed.push({...h,vet:p.vet||h.vet||'',vetCabinet:p.vetCabinet||p.vet||h.vetCabinet||h.vet||'',vetOrderNo:p.vetOrderNo||'',vetCommune:p.vetCommune||'',prophyLastDate:p.prophyLastDate||h.prophyLastDate||'',prophyAnniversaryDefault:p.prophyAnniversaryDefault||h.prophyAnniversaryDefault||'',prophyDateSource:p.prophyDateSource||h.prophyDateSource||''});
  }
  if(changed.length)await db.bulkPut('herds',changed);
  const introExisting=new Set(state.introductions.map(x=>`${x.ede}|${x.animalId}|${String(x.entryDate||x.introductionDate||'').slice(0,10)}`));
  const descExisting=new Set(state.descendants.map(x=>`${x.ede}|${x.animalId}`));
  for(const x of (u.newIntroductions||[])){const k=`${x.ede}|${x.animalId}|${String(x.entryDate||'').slice(0,10)}`;if(!introExisting.has(k)){await db.put('introductions',x);introExisting.add(k)}}
  for(const x of (u.newDescendants||[])){const k=`${x.ede}|${x.animalId}`;if(!descExisting.has(k)){await db.put('descendants',x);descExisting.add(k)}}
  const introByKey=new Map();
  for(const x of await db.all('introductions')){const k=`${x.ede}|${x.animalId}|${String(x.entryDate||x.introductionDate||'').slice(0,10)}`;if(!introByKey.has(k))introByKey.set(k,[]);introByKey.get(k).push(x)}
  const descByKey=new Map((await db.all('descendants')).map(x=>[`${x.ede}|${x.animalId}`,x]));
  for(const e of (u.tracking65Events||[])){
    if(e.kind==='EXCIN'){
      for(const old of (introByKey.get(`${e.ede}|${e.animalId}|${String(e.entryDate||'').slice(0,10)}`)||[])){
        const obj={...old,excinAgds:true,agdsEventStart:e.start||old.agdsEventStart||'',agdsEventEnd:e.end||old.agdsEventEnd||'',agdsSeenSource:'Export animaux AGDS 16/09/2026',agdsReviewBaselineV157:true};
        if(e.end)obj.excinClosed=true;
        else if(e.exitDate){obj.agdsClosureBaselineSig=`${e.exitDate}|`;obj.agdsClosureBaselineAt='2026-09-16T00:00:00';obj.agdsClosureBaseline=true}
        await db.put('introductions',obj);
      }
    }else if(e.kind==='EXCME'){
      const old=descByKey.get(`${e.ede}|${e.animalId}`);if(old){
        const obj={...old,excinAgds:true,agdsEventStart:e.start||old.agdsEventStart||'',agdsEventEnd:e.end||old.agdsEventEnd||'',agdsSeenSource:'Export animaux AGDS 16/09/2026',agdsReviewBaselineV157:true};
        if(e.end)obj.excinClosed=true;
        else if(e.exitDate){obj.agdsClosureBaselineSig=`${e.exitDate}|`;obj.agdsClosureBaselineAt='2026-09-16T00:00:00';obj.agdsClosureBaseline=true}
        await db.put('descendants',obj);
      }
    }
  }
  const vets=[...new Set((u.herds||[]).map(x=>String(x.vet||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
  if(vets.length)await setMeta('veterinarianDirectory',vets.map((name,i)=>({id:`sigal_v157_${i}`,name})));
  await setMeta('dataUpdateV157',{doneAt:new Date().toISOString(),animals:u.animals?.length||0,herds:changed.length,newIntroductions:u.newIntroductions?.length||0,newDescendants:u.newDescendants?.length||0,note:'Exports animaux 32/65 et SIGAL 00002 du 16/09/2026 intégrés. Les EXCIN/EXCME déjà présents dans l’export AGDS sont considérés traités.'});
  await loadState();
}
function programmingOverrides(){return state.meta.programmingOverridesV157&&typeof state.meta.programmingOverridesV157==='object'?state.meta.programmingOverridesV157:{}}
function programmingOverride(ede){return programmingOverrides()[String(ede)]||{}}
function campaignYears(c=nextCampaign()){const m=String(c||'').match(/^(\d{4})\/(\d{4})$/);return m?[Number(m[1]),Number(m[2])]:[new Date().getFullYear(),new Date().getFullYear()+1]}
function anniversaryForCampaignFromMonthDay(month,day){
  const [y1,y2]=campaignYears();const year=month>=7?y1:y2;const d=new Date(year,month-1,day);return isNaN(d)?'':d.toISOString().slice(0,10);
}
function defaultProgrammingAnniversary(h){
  if(!h)return'';
  const last=dateISO(h.prophyLastDate||'');
  if(last){const d=new Date(last+'T00:00:00'),[y1,y2]=campaignYears();let y=d.getMonth()+1>=7?y1:y2;const out=new Date(y,d.getMonth(),d.getDate());if(!isNaN(out))return out.toISOString().slice(0,10)}
  const def=dateISO(h.prophyAnniversaryDefault||'');if(def){const d=new Date(def+'T00:00:00');return anniversaryForCampaignFromMonthDay(d.getMonth()+1,d.getDate())}
  return `${campaignYears()[1]}-01-01`;
}
function effectiveProgrammingAnniversary(ede){const h=herdByEde(ede)||{},o=programmingOverride(ede);return dateISO(o.anniversaryDate)||defaultProgrammingAnniversary(h)}
function programmingCountSet(ede,refDate){
  const ref=dateISO(refDate)||effectiveProgrammingAnniversary(ede);let gt24=0,r2472=0,total=0;
  for(const a of state.animals.filter(x=>String(x.ede)===String(ede))){
    if(a.exitDate&&String(a.exitDate).slice(0,10)<ref)continue;
    const m=monthsOldAt(a.birthDate,ref);if(m==null)continue;total++;
    if(m>=24)gt24++;if(m>=24&&m<=72)r2472++;
  }
  const o=programmingOverride(ede);
  if(o.gt24Count!==undefined&&o.gt24Count!==''&&Number.isFinite(Number(o.gt24Count)))gt24=Number(o.gt24Count);
  if(o.r2472Count!==undefined&&o.r2472Count!==''&&Number.isFinite(Number(o.r2472Count)))r2472=Number(o.r2472Count);
  return{gt24,r2472,total};
}
const nextProgrammingInfoBeforeV157=nextProgrammingInfo;
nextProgrammingInfo=function(h){
  const base=nextProgrammingInfoBeforeV157(h),o=programmingOverride(h.ede),cat=o.category||base.category;
  const counts=programmingCountSet(h.ede,o.anniversaryDate||defaultProgrammingAnniversary(h));
  const ann=dateISO(o.anniversaryDate)||defaultProgrammingAnniversary(h);
  const planned=cat==='Année intermédiaire'?0:cat==='24-72 mois'?counts.r2472:cat==='>24 mois'?counts.gt24:0;
  return{...base,category:cat,programming:o.category?`${cat} (modifié manuellement)`:base.programming,source:o.category||o.anniversaryDate||o.gt24Count!==undefined||o.r2472Count!==undefined?'Modification manuelle':base.source,anniversaryDate:ann,anniversarySource:o.anniversaryDate?'Date modifiée manuellement':(h.prophyDateSource||''),lastProphyDate:h.prophyLastDate||'',gt24Count:counts.gt24,r2472Count:counts.r2472,plannedCount:planned,vetCabinet:h.vetCabinet||h.vet||''};
};
function programmedAnimalCount(row){return Number(row?.plannedCount??0)||0}
function filteredProgrammingRows(){
  const dept=$('#progDept')?.value||'',cat=$('#progCat')?.value||'',mode=$('#progMode')?.value||'',vet=$('#progVet')?.value||'',q=norm($('#progQ')?.value||'');
  return nextProgrammingRows().filter(r=>(!dept||String(r.dept)===dept)&&(!cat||r.category===cat)&&(!mode||norm(r.mode).includes(norm(mode)))&&(!vet||r.vetCabinet===vet)&&(!q||norm([r.ede,r.name,r.currentStatus,r.programming,r.vetCabinet].join(' ')).includes(q)));
}
function programmingDetailedRows(rows=filteredProgrammingRows()){
  return rows.map(r=>({'Département':r.dept,'EDE':r.ede,'Éleveur':r.name,'Cabinet vétérinaire':r.vetCabinet,'Mode':r.mode,'Statut actuel':r.currentStatus,'Campagne préparée':nextCampaign(),'Catégorie prévue':r.category,'Date anniversaire retenue':fmtDate(r.anniversaryDate),'Source date':r.anniversarySource,'Dernière prophy / intervention':fmtDate(r.lastProphyDate),'Bovins >24 mois à la date':r.gt24Count,'Bovins 24-72 mois à la date':r.r2472Count,'Bovins estimés dans la catégorie prévue':r.plannedCount,'>40 dans la catégorie prévue':r.plannedCount>40?'Oui':'Non','Source programmation':r.source}));
}
function programmingTableHTML(rows){
  if(!rows.length)return'<div class="empty">Aucun cheptel dans cette catégorie.</div>';
  return `<div class="table-wrap"><table class="programming-table"><thead><tr><th>Dépt</th><th>EDE</th><th>Éleveur</th><th>Cabinet vétérinaire</th><th>Mode</th><th>Catégorie prévue</th><th>Date anniversaire retenue</th><th>&gt;24 mois</th><th>24-72 mois</th><th>À dépister</th><th>&gt;40 ?</th><th>Source</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr class="${r.plannedCount>40?'programming-over40':''}" data-herd="${esc(r.ede)}"><td>${esc(r.dept)}</td><td><strong>${esc(r.ede)}</strong></td><td>${esc(r.name)}</td><td>${esc(r.vetCabinet||'Non renseigné')}</td><td>${badgeMode(r.mode)}</td><td><strong>${esc(r.category)}</strong><br><small>${esc(r.programming)}</small></td><td data-sort-value="${esc(r.anniversaryDate)}"><strong>${fmtDate(r.anniversaryDate)}</strong><br><small>${esc(r.anniversarySource||'')}</small></td><td><strong>${r.gt24Count}</strong></td><td><strong>${r.r2472Count}</strong></td><td><strong>${r.plannedCount}</strong></td><td>${r.plannedCount>40?`<span class="over40-badge">Oui · ${r.plannedCount}</span>`:'Non'}</td><td>${esc(r.source)}</td><td><button class="mini-btn programming-edit" data-ede="${esc(r.ede)}">Modifier</button></td></tr>`).join('')}</tbody></table></div>`;
}
function programmingViewHTML(){
  const rows=filteredProgrammingRows(),vets=[...new Set(nextProgrammingRows().map(r=>r.vetCabinet).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
  return pageHead('Programmation N+1',`Préparation de la campagne ${esc(nextCampaign())} à la date anniversaire habituelle de prophylaxie`)+`<div class="card"><div class="toolbar"><input id="progQ" type="search" placeholder="EDE, éleveur, cabinet, statut…"><select id="progDept"><option value="">32 + 65</option><option value="32">32</option><option value="65">65</option></select><select id="progMode"><option value="">Garantie + Assainissement</option><option>Garantie</option><option>Assainissement</option></select><select id="progCat"><option value="">Toutes les programmations</option><option>Année intermédiaire</option><option>&gt;24 mois</option><option>24-72 mois</option><option>À vérifier</option></select><select id="progVet"><option value="">Tous les cabinets</option>${vets.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select></div><p class="help">Pour chaque cheptel : date anniversaire retenue, effectif estimé &gt;24 mois et 24-72 mois à cette date, puis effectif de la catégorie réellement programmée. La ligne ressort uniquement si la catégorie prévue dépasse 40 bovins. Date, catégorie et effectifs restent modifiables manuellement.</p><div id="programmingTable">${programmingTableHTML(rows)}</div></div>`;
}
async function saveProgrammingOverride(ede,obj){const all={...programmingOverrides(),[String(ede)]:obj};await setMeta('programmingOverridesV157',all)}
function openProgrammingEdit(ede){
  if(!ensureWrite())return;const h=herdByEde(ede)||{},r=nextProgrammingInfo(h),o=programmingOverride(ede);
  openModal(`<h2>Modifier la programmation N+1 — ${esc(ede)}</h2><p class="help">${esc(h.name||'')} · ${esc(h.vetCabinet||h.vet||'Cabinet non renseigné')}</p><div class="form-grid"><div class="field"><label>Catégorie prévue</label><select id="peCategory"><option ${r.category==='>24 mois'?'selected':''}>&gt;24 mois</option><option ${r.category==='24-72 mois'?'selected':''}>24-72 mois</option><option ${r.category==='Année intermédiaire'?'selected':''}>Année intermédiaire</option><option ${r.category==='À vérifier'?'selected':''}>À vérifier</option></select></div><div class="field"><label>Date anniversaire retenue</label><input id="peDate" class="short-date" value="${esc(fmtDate(r.anniversaryDate))}"><small>${esc(r.anniversarySource||'')}</small></div><div class="field"><label>Effectif &gt;24 mois</label><input id="peGt24" type="number" min="0" value="${r.gt24Count}"></div><div class="field"><label>Effectif 24-72 mois</label><input id="pe2472" type="number" min="0" value="${r.r2472Count}"></div></div><div class="actions"><button class="ghost" id="peRecalc">Recalculer les effectifs à cette date</button><button class="primary" id="peSave">Enregistrer</button><button class="ghost" id="peReset">Revenir au calcul automatique</button></div>`);
  bindShortDateInputs($('#modalBody'));
  $('#peRecalc').onclick=()=>{const d=dateISO($('#peDate').value);if(!d)return toast('Date invalide');const old=state.meta.programmingOverridesV157;const temp=programmingOverrides()[String(ede)]||{};const ai=state.meta.programmingOverridesV157||{};const saved={...ai};delete saved[String(ede)];state.meta.programmingOverridesV157=saved;const c=programmingCountSet(ede,d);state.meta.programmingOverridesV157=old;$('#peGt24').value=c.gt24;$('#pe2472').value=c.r2472;};
  $('#peSave').onclick=async()=>{const d=readShortDate($('#peDate'),{required:true,label:'Date anniversaire'});if(d===null)return;const obj={category:$('#peCategory').value,anniversaryDate:d,gt24Count:num($('#peGt24').value),r2472Count:num($('#pe2472').value),updatedAt:new Date().toISOString()};await saveProgrammingOverride(ede,obj);closeModal();render();toast('Programmation mise à jour')};
  $('#peReset').onclick=async()=>{const all={...programmingOverrides()};delete all[String(ede)];await setMeta('programmingOverridesV157',all);closeModal();render();toast('Calcul automatique rétabli')};
}
function exportProgrammingExcel(){const rows=programmingDetailedRows();if(!window.XLSX)return toast('Bibliothèque Excel indisponible.');const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows.length?rows:[{Info:'Aucune ligne selon les filtres'}]);XLSX.utils.book_append_sheet(wb,ws,'PROGRAMMATION_N+1');XLSX.writeFile(wb,`PTB_Programmation_N+1_${nextCampaign().replace('/','-')}.xlsx`);toast('Excel complet de programmation créé')}
function exportProgrammingCsvFull(){const rows=programmingDetailedRows(),headers=Object.keys(rows[0]||{EDE:''});download(`PTB_Programmation_N+1_${nextCampaign().replace('/','-')}.csv`,toCSV(rows,headers),'text/csv;charset=utf-8');toast('CSV complet créé')}
function exportProgrammingEdeCsv(){const rows=filteredProgrammingRows().map(r=>({'N° cheptel':String(r.ede||'')}));download(`PTB_Programmation_N+1_EDE_${nextCampaign().replace('/','-')}.csv`,toCSV(rows,['N° cheptel']),'text/csv;charset=utf-8');toast('CSV N° cheptel créé')}
function safeSheetName(name,used){let s=String(name||'Sans cabinet').replace(/[\\\/\?\*\[\]\:]/g,' ').trim().slice(0,31)||'Sans cabinet',base=s,i=2;while(used.has(s)){const suf=` ${i++}`;s=base.slice(0,31-suf.length)+suf}used.add(s);return s}
function exportOver40ByVetExcel(dept){
  if(!window.XLSX)return toast('Bibliothèque Excel indisponible.');const rows=nextProgrammingRows().filter(r=>Number(r.dept)===Number(dept)&&r.plannedCount>40).sort((a,b)=>String(a.vetCabinet).localeCompare(String(b.vetCabinet),'fr')||String(a.name).localeCompare(String(b.name),'fr'));
  const data=programmingDetailedRows(rows);const wb=XLSX.utils.book_new(),used=new Set();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data.length?data:[{Info:'Aucun cheptel >40'}]),safeSheetName('RECAP',used));
  const groups=new Map();for(const r of rows){const v=r.vetCabinet||'Sans cabinet';if(!groups.has(v))groups.set(v,[]);groups.get(v).push(r)}
  for(const [vet,rr] of groups)XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(programmingDetailedRows(rr)),safeSheetName(vet,used));
  XLSX.writeFile(wb,`PTB_${dept}_cheptels_plus40_par_cabinet_${today()}.xlsx`);toast(`${rows.length} cheptel(s) >40 exporté(s) pour le ${dept}`);
}
function enhanceProgrammingUI(){
  if(state.view!=='programming')return;const table=$('#programmingTable');if(!table)return;if($('#progVet'))$('#progVet').onchange=applyProgrammingFilters;
  let panel=$('#programmingExtraTools');if(!panel){panel=document.createElement('div');panel.id='programmingExtraTools';panel.className='card programming-extra-tools';table.parentElement?.insertBefore(panel,table)}
  panel.innerHTML=`<div class="page-head"><div><h2>Exports de programmation</h2><p class="help">Les trois premiers exports respectent les filtres affichés. Les deux derniers sortent tous les cheptels &gt;40, classés par cabinet, séparément pour chaque département.</p></div></div><div class="actions"><button class="primary" id="progExcelFull">Excel complet (sélection)</button><button class="ghost" id="progCsvFull">CSV complet (sélection)</button><button class="ghost" id="progCsvEde">CSV N° cheptel (sélection)</button><button class="ghost" id="progVet32">Excel &gt;40 par cabinet — 32</button><button class="ghost" id="progVet65">Excel &gt;40 par cabinet — 65</button></div>`;
  $('#progExcelFull').onclick=exportProgrammingExcel;$('#progCsvFull').onclick=exportProgrammingCsvFull;$('#progCsvEde').onclick=exportProgrammingEdeCsv;$('#progVet32').onclick=()=>exportOver40ByVetExcel(32);$('#progVet65').onclick=()=>exportOver40ByVetExcel(65);
  $$('.programming-edit',table).forEach(b=>b.onclick=e=>{e.stopPropagation();openProgrammingEdit(b.dataset.ede)});
}
function applyProgrammingFilters(){const box=$('#programmingTable');if(!box)return;box.innerHTML=programmingTableHTML(filteredProgrammingRows());$$('.programming-edit',box).forEach(b=>b.onclick=e=>{e.stopPropagation();openProgrammingEdit(b.dataset.ede)});enhanceProgrammingUI()}
function memoViewHTML(){return pageHead('Mémo de travail','Comment utiliser Paratu avec AGDS au fil de la campagne',`<button class="ghost" id="printMemo">Imprimer</button>`)+`<div class="card memo-card"><h2>1. Au lancement de la campagne</h2><ol><li>Importer / actualiser les bovins 32 et 65 depuis AGDS.</li><li>Ouvrir <b>Programmation N+1</b> : vérifier la date anniversaire retenue et la catégorie prévue (&gt;24 mois ou 24-72 mois).</li><li>Contrôler les cheptels mis en évidence <b>&gt;40 bovins dans leur catégorie prévue</b>.</li><li>Si besoin, cliquer <b>Modifier</b> sur le cheptel pour corriger date, catégorie ou effectif estimé.</li><li>Exporter les listes <b>&gt;40 par cabinet</b>, séparément pour le 32 et le 65, pour organiser les prophylaxies.</li></ol></div><div class="card memo-card"><h2>2. Au quotidien — introductions et descendants</h2><ol><li>Depuis les alertes AGDS, exporter les introductions (EXCIN) et descendants de mère non négative (EXCME).</li><li>Importer ces listes dans Paratu : l’application rapproche les animaux et évite la double saisie.</li><li>Un animal déjà porteur d’un événement EXCIN/EXCME dans l’export AGDS est considéré <b>déjà traité</b>.</li><li>Dans <b>Contrôle AGDS</b>, regarder uniquement ce qui reste à vérifier ou ce qui devient clôturable.</li><li>Clôturer dans AGDS lorsqu’un animal est sorti ou lorsqu’un contrôle négatif permet de conclure.</li></ol></div><div class="card memo-card"><h2>3. Résultats de prophylaxie</h2><ol><li>Importer les résultats de laboratoire ou saisir manuellement ceux qui ne remontent pas.</li><li>Vérifier le nombre programmé et le taux de réalisation : au-delà de 10 bovins programmés, <b>&lt;95 % ressort en rouge</b>. Pour <b>10 bovins ou moins</b>, 1 bovin peut ne pas être dépisté sans bloquer la validation.</li><li>Les positifs, douteux, hémolysés et ininterprétables sont suivis séparément.</li><li>Traiter les non négatifs et leurs descendants, puis mettre à jour la qualification / situation de campagne.</li></ol></div><div class="card memo-card"><h2>4. Fin / suivi de campagne</h2><ol><li>Utiliser la page <b>Campagne</b> pour voir résultats manquants, dossiers à valider et actions restantes.</li><li>Vérifier les clôtures EXCME / EXCIN uniquement lorsqu’un nouvel élément le justifie.</li><li>Utiliser les exports 32 et 65 séparément pour AGDS et les bilans.</li><li>Faire régulièrement une <b>Sauvegarde JSON</b>.</li></ol><p class="help">Principe : AGDS reste le logiciel métier ; Paratu sert de tableau de bord, de rapprochement et de mémoire de travail pour éviter les doubles saisies.</p></div>`}
views.memo=function(){return memoViewHTML()}
function enhanceExtraViewUI(){enhanceProgrammingUI();enhanceExportsUI();if(state.view==='memo'&&$('#printMemo'))$('#printMemo').onclick=()=>window.print()}


/* ===== v1.2.59 : base cheptels BO2/SIGAL, non engagés, suivi contrats, mémo enrichi ===== */
function isEngagedHerd(h){
  const e=norm(h?.engagementStatus||'');
  if(e) return e==='engage';
  return norm(h?.mode||'').includes('garantie')||norm(h?.mode||'').includes('assain');
}
function engagedHerds(){return state.herds.filter(isEngagedHerd)}
function herdDirectoryIndex(){
  const m=new Map();
  for(const x of (window.PTB_HERD_DIRECTORY||[])) m.set(String(x.ede),{...x});
  for(const x of (state.meta.bo2Directory||[])){
    const k=String(x.ede||''); if(!k)continue;
    m.set(k,{...(m.get(k)||{}),...x});
  }
  return m;
}
function herdDirectoryRecord(ede){return herdDirectoryIndex().get(String(ede))||null}
const CONTRACT_STATUSES=['Non engagé','Intéressé','Contrat envoyé – attente retour','Contrat retourné – à engager','Refus / sans contrat','Engagé'];

async function applyV158DataUpdate(){
  if(state.meta.dataUpdateV158)return;
  const changed=[];
  for(const h of state.herds){
    if(!h.engagementStatus){
      changed.push({...h,engagementStatus:(norm(h.mode).includes('garantie')||norm(h.mode).includes('assain'))?'Engagé':'Non engagé'});
    }
  }
  if(changed.length) await db.bulkPut('herds',changed);
  const existing=new Set((await db.all('herds')).map(h=>String(h.ede)));
  let added=0;
  for(const h of (window.PTB_V158_NONENGAGED||[])){
    if(existing.has(String(h.ede)))continue;
    await db.put('herds',{...h,lastUpdatedAt:new Date().toISOString()}); existing.add(String(h.ede)); added++;
  }
  await setMeta('dataUpdateV158',{doneAt:new Date().toISOString(),historicalNonEngagedAdded:added,directoryCount:(window.PTB_HERD_DIRECTORY||[]).length,note:'Base cheptels BO2/SIGAL disponible en arrière-plan. Anciennes fiches hors listes engagées reprises comme non engagées.'});
  state.herds=await db.all('herds');
}

function departmentBalance(dept){
  const hs=engagedHerds().filter(h=>Number(h.dept)===Number(dept)),edeSet=new Set(hs.map(h=>String(h.ede))),ag=analysisAggregate(),cs=state.campaigns.filter(c=>c.campaign===state.campaign&&edeSet.has(String(c.ede)));
  let received=0,intermediate=0,animalsTested=0,toTreat=0;
  for(const c of cs){const a=ag.get(String(c.ede));if(a){received++;animalsTested+=num(a.tested);if(a.status!=='TRAITÉ')toTreat++;}else if(isIntermediateCampaign(c,herdByEde(c.ede)))intermediate++;else if(num(c.tested)>0||num(c.positive)>0||num(c.doubtful)>0){received++;animalsTested+=num(c.tested)}}
  const guarantee=hs.filter(h=>norm(h.mode).includes('garantie')).length,assainissement=hs.filter(h=>norm(h.mode).includes('assain')).length,nonNeg=nonNegDetectedStats(dept),knownMother=nonNeg.rows.filter(motherAlreadyKnownNonNegative).length;
  return{herds:hs.length,guarantee,assainissement,received,missing:Math.max(0,hs.length-intermediate-received),intermediate,animalsTested,toTreat,nonNegDetected:nonNeg.count,nonNegKnownMother:knownMother,nonNegKnownMotherPct:nonNeg.count?Math.round(knownMother/nonNeg.count*100):0};
}

function nextProgrammingRows(){return engagedHerds().map(nextProgrammingInfo).sort((a,b)=>Number(a.dept)-Number(b.dept)||a.category.localeCompare(b.category)||a.name.localeCompare(b.name))}
function filteredHerds(){
  const f=state.herdFilters||{},status=f.engagement||'';
  return state.herds.filter(h=>{
    const hay=norm([h.ede,h.name,h.commune,h.vet,h.mode,h.currentQualification,h.qualificationAgds,h.qualificationSigalCurrent,h.engagementStatus,h.contractStatus,h.prospectType,h.contractComment].join(' '));
    return(!f.q||hay.includes(norm(f.q)))&&(!f.dept||String(h.dept)===f.dept)&&(!f.mode||norm(h.mode).includes(norm(f.mode)))&&(!status||norm(h.engagementStatus||'Engagé')===norm(status));
  })
}
function engagementBadge(h){
  const s=h.engagementStatus||'Engagé';
  if(isEngagedHerd(h))return `<span class="badge garantie">Engagé</span>`;
  return `<span class="badge ass">${esc(s)}</span>`;
}
function herdTable(rows){
  if(!rows.length)return'<div class="empty">Aucun cheptel.</div>';
  return`<div class="table-wrap"><table><thead><tr><th>Dépt</th><th>EDE</th><th>Éleveur</th><th>Commune</th><th>Suivi</th><th>Mode</th><th>Qualification actuelle</th><th>Vétérinaire</th><th>Dernière MAJ</th><th></th></tr></thead><tbody>${rows.map(h=>{const c=currentCampaignRecord(h.ede)||{},q=sigalQualificationDisplay(h,c)||qualificationDisplay(h,c,'qualificationAgds')||h.currentQualification||h.qualification||'';return`<tr class="click-row" data-herd="${esc(h.ede)}"><td>${esc(h.dept)}</td><td><strong>${esc(h.ede)}</strong></td><td>${esc(h.name)}</td><td>${esc(h.commune||'')}</td><td>${engagementBadge(h)}${h.contractStatus&&h.contractStatus!==h.engagementStatus?`<br><small>${esc(h.contractStatus)}</small>`:''}</td><td>${badgeMode(h.mode)}</td><td>${esc(q)}</td><td>${esc(h.vet||'')}</td><td>${esc(herdLastUpdateLabel(h))}</td><td><button class="mini-btn contract-edit" data-ede="${esc(h.ede)}">Suivi</button></td></tr>`}).join('')}</tbody></table></div>`;
}
function contractWaitingHerds(){return state.herds.filter(h=>['interesse','contrat envoye – attente retour','contrat envoye - attente retour','contrat retourne – a engager','contrat retourne - a engager'].includes(norm(h.engagementStatus||h.contractStatus||'')))}
function contractWaitingHTML(){
  const rows=contractWaitingHerds();
  if(!rows.length)return'';
  return `<div class="card"><div class="page-head"><div><h2>Contrats / prospects à suivre</h2><p class="help">Éleveurs intéressés ou contrat envoyé en attente de retour.</p></div><strong>${rows.length}</strong></div><div class="table-wrap"><table><thead><tr><th>Dépt</th><th>EDE</th><th>Éleveur</th><th>Statut</th><th>Type de démarche</th><th>Date envoi contrat</th><th>Commentaire</th><th></th></tr></thead><tbody>${rows.map(h=>`<tr><td>${esc(h.dept)}</td><td>${esc(h.ede)}</td><td>${esc(h.name)}</td><td>${esc(h.engagementStatus||h.contractStatus||'')}</td><td>${esc(h.prospectType||((h.mode==='Garantie'||h.mode==='Assainissement')?h.mode:''))}</td><td>${fmtDate(h.contractSentDate)}</td><td>${esc(h.contractComment||'')}</td><td><button class="mini-btn contract-edit" data-ede="${esc(h.ede)}">Modifier</button></td></tr>`).join('')}</tbody></table></div></div>`;
}
views.herds=function(){
  const f=state.herdFilters||{},rows=filteredHerds();
  return pageHead('Éleveurs',`<span id="herdCount">${rows.length}</span> fiche(s)`, `<button class="primary" id="btnNewHerd">+ Créer une fiche éleveur</button>`)+contractWaitingHTML()+`<div class="toolbar"><input id="herdQ" type="search" autocomplete="off" placeholder="EDE complet, nom, commune, vétérinaire…" value="${esc(f.q||'')}"><select id="herdDept"><option value="">32 + 65</option><option ${f.dept==='32'?'selected':''}>32</option><option ${f.dept==='65'?'selected':''}>65</option></select><select id="herdMode"><option value="">Tous les modes</option><option ${f.mode==='Garantie'?'selected':''}>Garantie</option><option ${f.mode==='Assainissement'?'selected':''}>Assainissement</option><option ${f.mode==='Sans contrat'?'selected':''}>Sans contrat</option></select><select id="herdEngagement"><option value="">Tous les suivis</option>${CONTRACT_STATUSES.map(x=>`<option ${f.engagement===x?'selected':''}>${esc(x)}</option>`).join('')}</select></div><div id="herdTable">${herdTable(rows)}</div>`;
};

function openContractForm(ede){
  if(!ensureWrite())return; const h=herdByEde(ede);if(!h)return;
  openModal(`<h2>Suivi du cheptel — ${esc(h.ede)}</h2><p><b>${esc(h.name||'')}</b></p><div class="form-grid"><div class="field"><label>Statut de suivi</label><select id="ctStatus">${CONTRACT_STATUSES.map(x=>`<option ${norm(x)===norm(h.engagementStatus||'Engagé')?'selected':''}>${esc(x)}</option>`).join('')}</select></div><div class="field"><label>Type de démarche</label><select id="ctProspectType"><option value="">À préciser</option><option ${h.prospectType==='Garantie'?'selected':''}>Garantie</option><option ${h.prospectType==='Assainissement'?'selected':''}>Assainissement</option></select></div><div class="field"><label>Date envoi contrat</label><input id="ctDate" class="short-date" value="${esc(shortDateValue(h.contractSentDate||''))}" placeholder="JJMMAA"></div><div class="field"><label>Mode PTB si engagé</label><select id="ctMode"><option ${h.mode==='Garantie'?'selected':''}>Garantie</option><option ${h.mode==='Assainissement'?'selected':''}>Assainissement</option><option ${h.mode==='Sans contrat'?'selected':''}>Sans contrat</option></select></div><div class="field full"><label>Commentaire / relance</label><textarea id="ctComment">${esc(h.contractComment||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveContractTracking">Enregistrer</button></div>`);
  $('#saveContractTracking').onclick=async()=>{const d=readShortDate('#ctDate');if(d===null)return;const st=$('#ctStatus').value,eng=norm(st)==='engage';const obj={...h,engagementStatus:st,contractStatus:st,contractSentDate:d,prospectType:$('#ctProspectType').value,contractComment:$('#ctComment').value.trim(),mode:eng?$('#ctMode').value:(isEngagedHerd(h)?h.mode:($('#ctMode').value==='Sans contrat'?'Sans contrat':h.mode||'Sans contrat')),lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:'Suivi contrat / engagement mis à jour'};await db.put('herds',obj);state.herds=await db.all('herds');closeModal();render();toast('Suivi du cheptel enregistré')};
}
function openNewHerdForm(){
  if(!ensureWrite())return;
  openModal(`<h2>Créer une fiche éleveur</h2><p class="help">Saisir le n° de cheptel : Paratu recherche automatiquement le nom, la commune, le vétérinaire et les coordonnées dans la base BO2/SIGAL 32-65 embarquée.</p><div class="field"><label>N° cheptel / EDE</label><div class="actions"><input id="newHerdEde" inputmode="numeric" maxlength="8" placeholder="8 chiffres" style="max-width:220px"><button class="ghost" id="lookupNewHerd">Rechercher</button></div></div><div id="newHerdPreview" style="margin-top:14px"></div>`);
  const lookup=()=>{const ede=$('#newHerdEde').value.replace(/\D/g,'');if(ede.length!==8)return toast('Saisir les 8 chiffres du n° cheptel');const existing=herdByEde(ede);if(existing){$('#newHerdPreview').innerHTML=`<div class="notice"><b>Cette fiche existe déjà :</b> ${esc(existing.name||'')} — ${esc(existing.engagementStatus||'Engagé')}<div class="actions" style="margin-top:8px"><button class="primary" id="openExistingHerd">Ouvrir la fiche</button></div></div>`;$('#openExistingHerd').onclick=()=>{closeModal();openHerd(ede)};return}const d=herdDirectoryRecord(ede);if(!d){$('#newHerdPreview').innerHTML='<div class="error">Cheptel non retrouvé dans la base BO2/SIGAL embarquée. Vérifier le numéro.</div>';return}$('#newHerdPreview').innerHTML=`<div class="notice"><b>${esc(d.name)}</b><br>${esc(d.commune||'')} · département ${esc(d.dept)}<br>Vétérinaire : ${esc(d.vet||'Non renseigné')}<br><small>${esc(d.address||'')}</small></div><div class="form-grid" style="margin-top:12px"><div class="field"><label>Statut de départ</label><select id="newHerdStatus"><option>Non engagé</option><option>Intéressé</option><option>Contrat envoyé – attente retour</option><option>Contrat retourné – à engager</option><option>Engagé</option></select></div><div class="field"><label>Type de démarche</label><select id="newHerdProspectType"><option value="">À préciser</option><option>Garantie</option><option>Assainissement</option></select></div><div class="field"><label>Mode PTB</label><select id="newHerdMode"><option>Sans contrat</option><option>Garantie</option><option>Assainissement</option></select></div><div class="field"><label>Date envoi contrat</label><input id="newHerdContractDate" class="short-date" placeholder="JJMMAA"></div><div class="field full"><label>Commentaire</label><textarea id="newHerdComment"></textarea></div></div><div class="actions"><button class="primary" id="saveNewHerd">Créer la fiche</button></div>`;bindShortDateInputs($('#newHerdPreview'));$('#saveNewHerd').onclick=async()=>{const dt=readShortDate('#newHerdContractDate');if(dt===null)return;const st=$('#newHerdStatus').value,mode=$('#newHerdMode').value;if(norm(st)==='engage'&&mode==='Sans contrat')return toast('Choisir Garantie ou Assainissement pour un cheptel engagé');const obj={id:ede,ede,dept:d.dept,name:d.name,commune:d.commune||'',vet:d.vet||'',vetCabinet:d.vet||'',vetOrderNo:d.vetOrderNo||'',vetCommune:d.vetCommune||'',phone:d.phone||'',mobile:d.mobile||'',email:d.email||'',address:d.address||'',mode,protocol:'1 bis',engagementStatus:st,contractStatus:st,contractSentDate:dt,prospectType:$('#newHerdProspectType').value,contractComment:$('#newHerdComment').value.trim(),currentQualification:'',qualificationAgds:'',qualificationSigalCurrent:'',statusOverride:st==='Engagé'?'':'Non engagé',screeningPlanned:'',nextScreeningOverride:'',prophyAnniversaryDefault:d.anniversary||'',prophyLastDate:d.lastIntervention||'',prophyDateSource:'Base BO2/SIGAL',dataSource:'Base BO2/SIGAL — création fiche v1.2.59',lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:'Création fiche éleveur'};await db.put('herds',obj);state.herds=await db.all('herds');closeModal();openHerd(ede);toast('Fiche éleveur créée depuis la base BO2/SIGAL')};};
  $('#lookupNewHerd').onclick=lookup;$('#newHerdEde').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lookup()}};
}

function herdExportSelection(type){
  let rows=engagedHerds();
  if(type==='engages32'||type==='all32')rows=rows.filter(h=>Number(h.dept)===32);
  else if(type==='engages65'||type==='all65')rows=rows.filter(h=>Number(h.dept)===65);
  else if(type==='garantie32')rows=rows.filter(h=>Number(h.dept)===32&&norm(h.mode).includes('garantie'));
  else if(type==='garantie65')rows=rows.filter(h=>Number(h.dept)===65&&norm(h.mode).includes('garantie'));
  else if(type==='ass32')rows=rows.filter(h=>Number(h.dept)===32&&norm(h.mode).includes('assain'));
  else if(type==='ass65')rows=rows.filter(h=>Number(h.dept)===65&&norm(h.mode).includes('assain'));
  const seen=new Set();return rows.filter(h=>{const e=String(h.ede||'');if(!e||seen.has(e))return false;seen.add(e);return true});
}
function agdsHerdSelection(type){return herdExportSelection(type)}
function allTrackedAnimalRows(){
  const map=new Map(),put=(ede,id,kind,extra={})=>{id=String(id||'').trim();if(!id)return;const old=map.get(id)||{'N° bovin':id,EDEs:new Set(),Types:new Set()};if(ede)old.EDEs.add(String(ede));old.Types.add(kind);for(const [k,v] of Object.entries(extra))if(v&&!old[k])old[k]=v;map.set(id,old)};
  for(const a of state.animals)put(a.ede,a.animalId,'Base animaux',{'Présence':a.presence||'','Date sortie':fmtDate(a.exitDate),'Date naissance':fmtDate(a.birthDate)});
  for(const n of state.nonnegatives)put(n.ede,n.animalId,'Non négatif');
  for(const d of state.descendants)put(d.ede,d.animalId,'Descendant',{'N° mère':d.motherId||''});
  for(const i of state.introductions)put(i.ede,i.animalId,'Introduction',{'Date introduction':fmtDate(i.entryDate||i.introductionDate)});
  return [...map.values()].map(x=>({...x,EDE:[...x.EDEs].join(' / '),Types:[...x.Types].join(' + ')})).map(({EDEs,...x})=>x).sort((a,b)=>String(a.EDE).localeCompare(String(b.EDE))||String(a['N° bovin']).localeCompare(String(b['N° bovin'])));
}
function exportAllTrackedAnimalsExcel(){if(!window.XLSX)return toast('Bibliothèque Excel indisponible');const rows=allTrackedAnimalRows(),wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),'ANIMAUX_REPERTORIES');XLSX.writeFile(wb,`PTB_animaux_repertories_${today()}.xlsx`);toast(`${rows.length} bovin(s) exporté(s)`)}
function exportAllTrackedAnimalsCsv(){const rows=allTrackedAnimalRows().map(x=>({'N° bovin':x['N° bovin']}));download(`PTB_animaux_repertories_NUMEROS_${today()}.csv`,toCSV(rows,['N° bovin']),'text/csv;charset=utf-8');toast(`${rows.length} n° bovin exporté(s)`)}

views.exports=function(){return pageHead('Exports','Exports complets et fichiers AGDS minimalistes')+`<div class="card"><h2>Listes de cheptels engagés</h2><p class="help">Travail séparé 32 / 65. Excel complet = toutes les colonnes disponibles. CSV N° cheptel = une seule colonne pour AGDS.</p><div class="table-wrap"><table><thead><tr><th>Liste</th><th>Nombre</th><th>Excel complet</th><th>CSV AGDS</th></tr></thead><tbody>${herdExportRow('Tous les engagés 32','engages32')}${herdExportRow('Tous les engagés 65','engages65')}${herdExportRow('Garantie 32','garantie32')}${herdExportRow('Garantie 65','garantie65')}${herdExportRow('Assainissement 32','ass32')}${herdExportRow('Assainissement 65','ass65')}</tbody></table></div></div><div class="card"><h2>Bovins</h2><div class="actions"><button class="primary export-btn" data-export="animalsPresent">Bovins présents des engagés</button><button class="ghost export-btn" data-export="animalsAll">Tous bovins chargés</button><button class="ghost" id="exportTrackedAnimalsExcel">Tous animaux répertoriés — Excel complet</button><button class="ghost" id="exportTrackedAnimalsCsv">Tous animaux répertoriés — CSV n° bovin</button><button class="ghost export-btn" data-export="nonnegpresent">Non négatifs présents</button><button class="ghost export-btn" data-export="descendants">Descendants</button><button class="ghost export-btn" data-export="introducedAnimals">Bovins introduits</button></div><p class="help">« Tous animaux répertoriés » regroupe la base animaux + non négatifs + descendants + introductions. Utile en début de prophylaxie pour réinterroger AGDS et mettre à jour les sorties avant de repointer des bovins.</p></div><div class="card"><h2>Suivi campagne</h2><div class="actions"><button class="ghost export-btn" data-export="positifs">Cheptels positifs</button><button class="ghost export-btn" data-export="campaignFollowup">Suivi de tous les engagés</button><button class="ghost export-btn" data-export="introductions">Introductions</button></div></div><div class="card"><h2>Sauvegarde complète Excel</h2><button class="primary" id="exportFullExcel">Exporter toute la base en Excel</button></div>`;};

function memoViewHTML(){return pageHead('Mémo de travail','Comment utiliser Paratu avec AGDS au fil de la campagne',`<button class="ghost" id="printMemo">Imprimer</button>`)+`<div class="card memo-card"><h2>1. Au lancement de la campagne</h2><ol><li><b>Sortir depuis Paratu la liste des engagés</b> du département concerné (32 ou 65), puis dans AGDS <b>extraire la liste des bovins présents pour ces cheptels avec les mouvements et les événements EXCIN / EXCME</b>. Réimporter ensuite cet export animaux dans Paratu.</li><li><b>Mettre à jour la base cheptels :</b> dans <b>Imports</b>, importer la <b>BO2 32</b> puis la <b>BO2 65</b>. Paratu actualise la base utilisée pour créer les fiches et met à jour automatiquement les coordonnées / vétérinaires des fiches existantes, avec traçabilité des changements.</li><li>En début de prophylaxie, penser aussi à exporter depuis Paratu <b>tous les animaux répertoriés</b> puis à les réinterroger dans AGDS afin de récupérer les sorties récentes : cela fiabilise les fiches éleveur et évite de repointer des bovins déjà sortis.</li><li>Ouvrir <b>Programmation N+1</b> : vérifier la date anniversaire retenue et la catégorie prévue (&gt;24 mois ou 24-72 mois).</li><li>Contrôler les cheptels mis en évidence <b>&gt;40 bovins dans leur catégorie prévue</b>.</li><li>Si besoin, cliquer <b>Modifier</b> sur le cheptel pour corriger date, catégorie ou effectif estimé.</li><li>Exporter les listes <b>&gt;40 par cabinet</b>, séparément pour le 32 et le 65, pour organiser les prophylaxies.</li></ol></div><div class="card memo-card"><h2>2. Au quotidien — introductions et descendants</h2><ol><li>Depuis les alertes AGDS, exporter les introductions (EXCIN) et descendants de mère non négative (EXCME).</li><li>Importer ces listes dans Paratu : l’application rapproche les animaux et évite la double saisie.</li><li>Un animal déjà porteur d’un événement EXCIN/EXCME dans l’export AGDS est considéré <b>déjà traité</b>.</li><li>Dans <b>Contrôle AGDS</b>, regarder uniquement ce qui reste à vérifier ou ce qui devient clôturable.</li><li>Clôturer dans AGDS lorsqu’un animal est sorti ou lorsqu’un contrôle négatif permet de conclure.</li></ol></div><div class="card memo-card"><h2>3. Résultats de prophylaxie</h2><ol><li>Dans AGDS, réaliser l’export <b>« Contrôle prophylaxie PTB »</b> du département concerné. Dans Paratu : <b>Imports → Contrôle prophylaxie PTB 32/65</b>. C’est le <b>fichier principal</b> pour la campagne, les effectifs, le taux de réalisation et la qualification PTB.</li><li>L’export AGDS <b>« analyses exploitation »</b> est le <b>fichier allégé complémentaire</b> : l’importer dans <b>Imports → Analyses exploitation 32/65</b> seulement si tu veux compléter le détail des lots d’analyses.</li><li>Vérifier le nombre programmé et le taux de réalisation : au-delà de 10 bovins programmés, <b>&lt;95 % ressort en rouge</b>. Pour <b>10 bovins ou moins</b>, 1 bovin peut ne pas être dépisté sans bloquer la validation.</li><li>Les positifs, douteux, hémolysés et ininterprétables sont suivis séparément.</li><li>Traiter les non négatifs et leurs descendants, puis mettre à jour la qualification / situation de campagne.</li></ol></div><div class="card memo-card"><h2>4. Nouveaux éleveurs / contrats</h2><ol><li>Dans <b>Éleveurs</b>, cliquer <b>Créer une fiche éleveur</b> et saisir le n° cheptel : Paratu reprend automatiquement les informations depuis la base BO2 32/65 mise à jour dans <b>Imports</b>. Penser à réimporter les BO2 lorsque les coordonnées ou vétérinaires évoluent.</li><li>Pour un éleveur intéressé, utiliser le statut <b>Intéressé</b> ou <b>Contrat envoyé – attente retour</b> et renseigner le type de démarche (Garantie ou Assainissement), la date d’envoi et le commentaire de relance.</li><li>Quand un cheptel sort du suivi, utiliser <b>Archiver / SSCONTRAT</b> depuis sa fiche : aucune donnée n’est supprimée. La fiche passe dans <b>Fiches archivées</b> et sort des bilans des engagés.</li><li>Si ce même n° EDE revient plus tard, <b>Créer une fiche éleveur</b> détecte automatiquement l’archive et propose de <b>réactiver / engager la fiche existante</b> avec tout son historique.</li></ol></div><div class="card memo-card"><h2>5. Fin / suivi de campagne</h2><ol><li>Utiliser la page <b>Campagne</b> pour voir résultats manquants, dossiers à valider et actions restantes.</li><li>Vérifier les clôtures EXCME / EXCIN uniquement lorsqu’un nouvel élément le justifie.</li><li>Utiliser les exports 32 et 65 séparément pour AGDS et les bilans.</li><li>Faire régulièrement une <b>Sauvegarde JSON</b>.</li></ol><p class="help">Principe : AGDS reste le logiciel métier ; Paratu sert de tableau de bord, de rapprochement et de mémoire de travail pour éviter les doubles saisies.</p></div>`}
views.memo=function(){return memoViewHTML()}

const enhanceExtraViewUI_v157=enhanceExtraViewUI;
enhanceExtraViewUI=function(){
  try{enhanceExtraViewUI_v157()}catch(e){console.warn(e)}
  if(state.view==='herds'){
    if($('#btnNewHerd'))$('#btnNewHerd').onclick=openNewHerdForm;
    if($('#herdEngagement'))$('#herdEngagement').onchange=e=>{state.herdFilters.engagement=e.target.value;render()};
    $$('.contract-edit').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();openContractForm(b.dataset.ede)});
  }
  if(state.view==='exports'){
    if($('#exportTrackedAnimalsExcel'))$('#exportTrackedAnimalsExcel').onclick=exportAllTrackedAnimalsExcel;
    if($('#exportTrackedAnimalsCsv'))$('#exportTrackedAnimalsCsv').onclick=exportAllTrackedAnimalsCsv;
  }
}

/* ===== fin v1.2.59 ===== */


/* ===== v1.2.66 — assistant référentiel dynamique + catégorie N+1 ===== */
function screeningCategoryValue(v){
  const x=norm(v||'');
  if(x.includes('24-72')||x.includes('24 a 72')||x.includes('24 à 72'))return '24-72 mois';
  if(x.includes('intermediaire')||x.includes('aucun depistage'))return 'Année intermédiaire';
  if(x.includes('>24')||x.includes('≥24')||x.includes('>=24')||x.includes('tous bovins')&&x.includes('24 mois'))return '>24 mois';
  return 'À préciser';
}

function nextScreeningFromEndQualification(agds='',sigal='',status=''){
  const a=norm(agds),sg=norm(sigal),st=norm(status),entry=qualEntryByAgds(agds);
  const code=norm(entry?.agdsCode||agds).replace(/\s+/g,'');
  // Maintien Garantie : 0I / « inter » = la campagne suivante est intermédiaire ;
  // 0N / « année >1 » = la campagne suivante doit dépister les 24-72 mois.
  if(code==='0n'||a.startsWith('0n -')||sg.includes('annee >1'))return '24-72 mois';
  if(code==='0i'||a.startsWith('0i -')||sg.includes('intermediaire'))return 'Année intermédiaire';
  if(['pa','ds','1','po','s1'].includes(code))return '>24 mois';
  if(sg.includes('acquisition')||sg.includes('depistage systematique')||sg.includes('annee 1')||sg.includes('plan de maitr')||sg.includes('suspend'))return '>24 mois';
  if(st.includes('plan de maitr')||st.includes('suspendu')||st.includes('acquisition')||st.includes('depistage systematique'))return '>24 mois';
  return screeningCategoryValue(entry?.nextScreening||'');
}
function coherentNextScreeningForHerd(h,c={}){
  const end=campaignEndSituation(h,c),auto=nextScreeningFromEndQualification(end.agds,end.sigal,end.status);
  if(h?.nextScreeningManual===true&&h?.nextScreeningOverride)return screeningCategoryValue(h.nextScreeningOverride);
  return auto!=='À préciser'?auto:screeningCategoryValue(h?.nextScreeningOverride||c?.nextScreeningOverride||c?.prophyNext||nextScreeningFromHistory(h?.ede));
}
function referentialStageInfo(ede,yearOverride=null){
  const h=herdByEde(ede)||{},c=currentCampaignRecord(ede)||{},protocol=(c.protocol||h.protocol||'1 bis').trim(),pc=protocolCode(protocol),year=num(yearOverride)||protocolYearValue(c,h),maintenance=isFavorableA(h,c);
  let code='',label='';
  if(maintenance){code='1';label='Cas 1 — maintien du statut favorable A';}
  else if(pc==='1'||pc==='1bis'){
    if(year<=1){code='2a';label='Cas 2a — acquisition, année 1';}
    else if(pc==='1'&&year===2){code='2b';label='Cas 2b — référentiel 1, année 2';}
    else if(pc==='1bis'&&(year===2||year===3)){code='2c';label=`Cas 2c — référentiel 1 bis, année ${year}`;}
    else {code='2';label=`Cas 2 — acquisition, année ${year||'à préciser'}`;}
  }else if(pc==='2'||pc==='2bis'){code=year<=1?'3a':'3b';label=`Cas ${code} — référentiel ${pc==='2'?'2':'2 bis'}`;}
  else if(pc==='3'){code=year<=1?'4a':'4b';label=`Cas ${code} — référentiel 3`;}
  return{code,label,protocol:pc,year,maintenance};
}
function firstIntentionForHerd(ede,analysis=null,treatment={}){
  const a=analysis||effectiveAnalysisForHerd(ede),stage=referentialStageInfo(ede,treatment.referenceYear),facts=nnFacts(ede,treatment),tested=num(a?.tested),threshold=tested?thresholdFor(tested):0;
  const detected=Math.max(num(a?.positive)+num(a?.doubtful),facts.rows.length,num(treatment.nonNegativeCountOverride),num(treatment.infectedCount));
  if(treatment.context==='clinical')return{...stage,detected,threshold,isolated:null,text:'Clinique évocatrice : première intention = suspension et sérologie + PCR fèces.',caseValue:'CLINIQUE'};
  if(treatment.context==='intro_serology')return{...stage,detected,threshold,isolated:null,text:'Introduction avec sérologie non négative : première intention = Cas 5.',caseValue:'5'};
  if(treatment.context==='intro_pcr')return{...stage,detected,threshold,isolated:null,text:'Introduction avec PCR positive : première intention = Cas 6.',caseValue:'6'};
  if(treatment.context==='intro_post')return{...stage,detected,threshold,isolated:null,text:'Contrôle post-introduction non négatif : première intention = Cas 7.',caseValue:'7'};
  if(facts.doubtOnly||treatment.serologySituation==='doubt_only')return{...stage,detected,threshold,isolated:true,text:`${stage.label||'Référentiel'} · douteux uniquement : recontrôle sérologie + PCR sous 15 à 30 jours.`,caseValue:'DOUTEUX'};
  if(!detected)return{...stage,detected,threshold,isolated:null,text:`${stage.label||'Référentiel à préciser'} · aucun non négatif détecté dans la campagne.`,caseValue:''};
  const isolated=threshold?detected<=threshold:null;
  let caseValue=stage.code;
  if(stage.code==='1')caseValue=isolated?'1-1':'1-2';
  if(stage.code==='2a')caseValue=isolated?'2a-1':'2a-2';
  if(stage.code==='2b')caseValue=isolated?'2b-1':'2b-2';
  if(stage.code==='2c')caseValue=isolated?'2c-1':'2c-2';
  const isoText=isolated===null?'seuil non calculable':isolated?'NON NÉGATIF ISOLÉ':'NON NÉGATIF NON ISOLÉ';
  return{...stage,detected,threshold,isolated,caseValue,text:`${stage.label||'Cas à préciser'} · année ${stage.year||'à préciser'} · ${detected} non négatif(s) / ${tested||'—'} dépistés · seuil ${threshold||'—'} → ${isoText}.`};
}
function firstIntentionHTML(ede,analysis=null,treatment={}){
  const f=firstIntentionForHerd(ede,analysis,treatment),selected=treatment.firstIntentionCase||f.caseValue||'',cls=f.isolated===false?'medium':'good';
  return `<div class="decision ${cls}"><h3>Première intention</h3><div><b>${esc(f.text)}</b></div>${selected?`<div style="margin-top:6px"><b>Cas proposé / retenu :</b> ${esc(referenceCaseLabel(selected))}</div>`:''}${f.isolated!==null?`<small>Calcul automatique : ${f.detected} non négatif(s) ${f.isolated?'≤':'>'} seuil ${f.threshold} → <b>${f.isolated?'isolé':'non isolé'}</b>. La conclusion finale dépend ensuite des PCR / recontrôles / LR.</small>`:''}</div>`;
}
function treatmentDraft(ede,t){
  return{id:key(ede,state.campaign),ede:String(ede),campaign:state.campaign,context:$('#trContext')?.value||t.context||'surveillance',referenceYear:num($('#trReferenceYear')?.value||t.referenceYear||0)||'',firstIntentionCase:$('#trFirstIntention')?.value||t.firstIntentionCase||'',serologySituation:$('#trSerology')?.value||t.serologySituation||'',repeatSerology:$('#trRepeatSerology')?.value||t.repeatSerology||'',pcrOutcome:$('#trPcr')?.value||t.pcrOutcome||'',pcrCt:$('#trPcrCt')?.value||t.pcrCt||'',pcreOutcome:$('#trPcre')?.value||t.pcreOutcome||'',lrConclusion:$('#trLR')?.value||t.lrConclusion||'',idcRecent:($('#trIdc')?.value||String(!!t.idcRecent))==='true',infectedCount:$('#trInfectedCount')?.value||t.infectedCount||'',reformStatus:$('#trReform')?.value||t.reformStatus||'',descendantsReformed:$('#trDesc')?.value||t.descendantsReformed||'',treatmentDate:readShortDate('#trDate')||t.treatmentDate||today(),qualificationUpdated:($('#trQual')?.value||String(!!t.qualificationUpdated))==='true',positivesManaged:($('#trPos')?.value||String(!!t.positivesManaged))==='true',comment:$('#trCom')?.value??t.comment??'',updatedAt:new Date().toISOString()};
}
const openHerdEdit_v166=openHerdEdit;
openHerdEdit=function(ede){
  openHerdEdit_v166(ede);
  const old=$('#ehNext');if(!old)return;
  const current=screeningCategoryValue(old.value),sel=document.createElement('select');sel.id='ehNext';
  sel.innerHTML=['>24 mois','24-72 mois','Année intermédiaire','À préciser'].map(v=>`<option value="${esc(v)}" ${v===current?'selected':''}>${esc(v)}</option>`).join('');
  old.replaceWith(sel);
  const ag=$('#ehAgds');if(ag)ag.onchange=()=>{const a=ag.value,mSig=mappedSigalForAgds(a),mSt=mappedStatusForAgds(a),mNx=mappedNextForAgds(a);if(mSig&&$('#ehSigal'))$('#ehSigal').value=mSig;if(mSt&&$('#ehStatus'))$('#ehStatus').value=mSt;if(mNx)sel.value=screeningCategoryValue(mNx)};
};
const enhanceExtraViewUI_v166=enhanceExtraViewUI;
enhanceExtraViewUI=function(){
  enhanceExtraViewUI_v166();
  $$('.nn-reference-inline').forEach(sel=>{
    sel.onclick=e=>e.stopPropagation();
    sel.onchange=async e=>{e.stopPropagation();if(!ensureWrite()){render();return}const id=sel.dataset.nnRefId,n=state.nonnegatives.find(x=>String(x.id)===String(id));if(!n)return;const obj={...n,referenceCase:sel.value};await db.put('nonnegatives',obj);state.nonnegatives=await db.all('nonnegatives');await touchHerd(obj.ede,'Cas référentiel du non négatif mis à jour');toast('Cas référentiel enregistré');};
  });
};
/* ===== fin v1.2.66 ===== */



/* ===== v1.2.69 — archivage SSCONTRAT / réactivation ===== */
function isArchivedHerd(h){return !!(h?.archived||h?.archivedAt||norm(h?.engagementStatus||'')==='sscontrat')}
function archivedHerds(){return state.herds.filter(isArchivedHerd)}
const isEngagedHerd_v169=isEngagedHerd;
isEngagedHerd=function(h){if(isArchivedHerd(h))return false;return isEngagedHerd_v169(h)};
engagedHerds=function(){return state.herds.filter(isEngagedHerd)};

function archiveTraceHTML(h){
  const rows=Array.isArray(h?.archiveHistory)?h.archiveHistory:[];
  if(!rows.length)return'';
  return `<div class="card" style="margin-top:12px"><h3>Archivage / réactivation</h3><div class="timeline">${rows.slice().reverse().map(x=>`<div class="timeline-item"><div><b>${esc(x.action||'Mise à jour')}</b> · ${fmtDate(x.date||x.at)}</div><div>${esc(x.comment||x.reason||'')}</div>${x.previousMode||x.newMode?`<small>${esc(x.previousMode||'')} ${x.previousMode||x.newMode?'→':''} ${esc(x.newMode||'')}</small>`:''}</div>`).join('')}</div></div>`;
}

async function archiveHerd(ede){
  if(!ensureWrite())return; const h=herdByEde(ede); if(!h)return;
  openModal(`<h2>Archiver / passer en SSCONTRAT</h2><p><b>${esc(h.name||'')}</b> — EDE ${esc(h.ede)}</p><p class="help">La fiche n'est pas supprimée : tout l'historique, les analyses et les suivis animaux sont conservés. Elle sera rangée dans les fiches archivées et pourra être réactivée plus tard.</p><div class="field"><label>Date d'archivage</label><input id="archiveDate" class="short-date" value="${esc(shortDateValue(today()))}" placeholder="JJMMAA"></div><div class="field"><label>Motif</label><select id="archiveReason"><option>SSCONTRAT</option><option>Refus / sans contrat</option><option>Arrêt du suivi</option><option>Autre</option></select></div><div class="field"><label>Commentaire</label><textarea id="archiveComment" placeholder="Pourquoi la fiche est archivée, contexte…"></textarea></div><div class="actions"><button class="primary" id="confirmArchiveHerd">Archiver la fiche</button></div>`);
  bindShortDateInputs($('#modal'));
  $('#confirmArchiveHerd').onclick=async()=>{const d=readShortDate('#archiveDate');if(d===null)return;const reason=$('#archiveReason').value,comment=$('#archiveComment').value.trim(),hist=[...(h.archiveHistory||[]),{action:'Archivage / SSCONTRAT',date:d||today(),reason,comment,previousMode:h.mode||'',previousEngagementStatus:h.engagementStatus||'',newMode:'Sans contrat',at:new Date().toISOString()}];const obj={...h,archived:true,archivedAt:d||today(),archiveReason:reason,archiveComment:comment,archivePreviousMode:h.archivePreviousMode||h.mode||'',archivePreviousEngagementStatus:h.archivePreviousEngagementStatus||h.engagementStatus||'',engagementStatus:'SSCONTRAT',contractStatus:'SSCONTRAT',mode:'Sans contrat',statusOverride:'Non engagé',archiveHistory:hist,lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:'Fiche archivée / SSCONTRAT'};await db.put('herds',obj);state.herds=await db.all('herds');closeModal();state.view='herds';state.herdFilters.archive='active';render();toast('Fiche archivée : historique conservé')};
}

async function reactivateHerd(ede){
  if(!ensureWrite())return; const h=herdByEde(ede); if(!h)return;
  const suggested=h.archivePreviousMode&&h.archivePreviousMode!=='Sans contrat'?h.archivePreviousMode:(h.prospectType||'Garantie');
  openModal(`<h2>Réactiver la fiche existante</h2><p><b>${esc(h.name||'')}</b> — EDE ${esc(h.ede)}</p><div class="notice">Cette fiche est archivée. La réactivation conserve automatiquement tout l'ancien historique.</div><div class="form-grid"><div class="field"><label>Nouveau statut</label><select id="reactStatus"><option>Engagé</option><option>Intéressé</option><option>Contrat envoyé – attente retour</option><option>Contrat retourné – à engager</option><option>Non engagé</option></select></div><div class="field"><label>Mode / démarche</label><select id="reactMode"><option ${suggested==='Garantie'?'selected':''}>Garantie</option><option ${suggested==='Assainissement'?'selected':''}>Assainissement</option><option>Sans contrat</option></select></div><div class="field full"><label>Commentaire</label><textarea id="reactComment" placeholder="Réengagement, reprise de contact…"></textarea></div></div><div class="actions"><button class="primary" id="confirmReactivateHerd">Réactiver cette fiche</button></div>`);
  $('#confirmReactivateHerd').onclick=async()=>{const st=$('#reactStatus').value,mode=$('#reactMode').value;if(norm(st)==='engage'&&mode==='Sans contrat')return toast('Choisir Garantie ou Assainissement pour un cheptel engagé');const comment=$('#reactComment').value.trim(),hist=[...(h.archiveHistory||[]),{action:'Réactivation',date:today(),comment,previousMode:h.mode||'Sans contrat',newMode:mode,previousEngagementStatus:h.engagementStatus||'SSCONTRAT',newEngagementStatus:st,at:new Date().toISOString()}];const obj={...h,archived:false,archivedAt:'',archiveReason:'',engagementStatus:st,contractStatus:st,mode,prospectType:(mode==='Garantie'||mode==='Assainissement')?mode:(h.prospectType||''),statusOverride:st==='Engagé'?(h.statusOverride==='Non engagé'?'':h.statusOverride||''):'Non engagé',archiveHistory:hist,lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:'Fiche réactivée'};await db.put('herds',obj);state.herds=await db.all('herds');closeModal();openHerd(ede);toast('Fiche réactivée avec tout son historique')};
}

const filteredHerds_v169=filteredHerds;
filteredHerds=function(){
  const f=state.herdFilters||{},af=f.archive||'active';
  return filteredHerds_v169().filter(h=>af==='all'?true:af==='archived'?isArchivedHerd(h):!isArchivedHerd(h));
};
const engagementBadge_v169=engagementBadge;
engagementBadge=function(h){if(isArchivedHerd(h))return `<span class="badge ass">SSCONTRAT / archivé</span>`;return engagementBadge_v169(h)};
const contractWaitingHerds_v169=contractWaitingHerds;
contractWaitingHerds=function(){return contractWaitingHerds_v169().filter(h=>!isArchivedHerd(h))};

const herdTable_v169=herdTable;
herdTable=function(rows){
  if(!rows.length)return'<div class="empty">Aucun cheptel.</div>';
  return `<div class="table-wrap"><table><thead><tr><th>Dépt</th><th>EDE</th><th>Éleveur</th><th>Commune</th><th>Suivi</th><th>Mode</th><th>Qualification actuelle</th><th>Vétérinaire</th><th>Dernière MAJ</th><th></th></tr></thead><tbody>${rows.map(h=>{const c=currentCampaignRecord(h.ede)||{},q=sigalQualificationDisplay(h,c)||qualificationDisplay(h,c,'qualificationAgds')||h.currentQualification||h.qualification||'',arch=isArchivedHerd(h);return `<tr class="click-row ${arch?'animal-exited-row':''}" data-herd="${esc(h.ede)}"><td>${esc(h.dept)}</td><td><strong>${esc(h.ede)}</strong></td><td>${esc(h.name)}</td><td>${esc(h.commune||'')}</td><td>${engagementBadge(h)}${arch&&h.archivedAt?`<br><small>depuis ${fmtDate(h.archivedAt)}</small>`:''}</td><td>${badgeMode(h.mode)}</td><td>${esc(q)}</td><td>${esc(h.vet||'')}</td><td>${esc(herdLastUpdateLabel(h))}</td><td><button class="mini-btn ${arch?'reactivate-herd':'contract-edit'}" data-ede="${esc(h.ede)}">${arch?'Réactiver':'Suivi'}</button></td></tr>`}).join('')}</tbody></table></div>`;
};

views.herds=function(){
  const f=state.herdFilters||{},rows=filteredHerds(),archCount=archivedHerds().length;
  return pageHead('Éleveurs',`<span id="herdCount">${rows.length}</span> fiche(s)`, `<button class="primary" id="btnNewHerd">+ Créer une fiche éleveur</button>`)+contractWaitingHTML()+`<div class="toolbar"><input id="herdQ" type="search" autocomplete="off" placeholder="EDE complet, nom, commune, vétérinaire…" value="${esc(f.q||'')}"><select id="herdDept"><option value="">32 + 65</option><option ${f.dept==='32'?'selected':''}>32</option><option ${f.dept==='65'?'selected':''}>65</option></select><select id="herdMode"><option value="">Tous les modes</option><option ${f.mode==='Garantie'?'selected':''}>Garantie</option><option ${f.mode==='Assainissement'?'selected':''}>Assainissement</option><option ${f.mode==='Sans contrat'?'selected':''}>Sans contrat</option></select><select id="herdEngagement"><option value="">Tous les suivis</option>${CONTRACT_STATUSES.map(x=>`<option ${f.engagement===x?'selected':''}>${esc(x)}</option>`).join('')}<option ${f.engagement==='SSCONTRAT'?'selected':''}>SSCONTRAT</option></select><select id="herdArchive"><option value="active" ${(f.archive||'active')==='active'?'selected':''}>Fiches actives</option><option value="archived" ${f.archive==='archived'?'selected':''}>Fiches archivées (${archCount})</option><option value="all" ${f.archive==='all'?'selected':''}>Actives + archivées</option></select></div><div id="herdTable">${herdTable(rows)}</div>`;
};

const herdDetailHTML_v169=herdDetailHTML;
herdDetailHTML=function(ede){
  let html=herdDetailHTML_v169(ede),h=herdByEde(ede);if(!h)return html;
  const action=isArchivedHerd(h)?`<button class="primary" id="btnReactivateHerd">Réactiver cette fiche</button>`:`<button class="ghost" id="btnArchiveHerd">Archiver / SSCONTRAT</button>`;
  html=html.replace('<div class="section-nav">',`<div class="card archive-actions"><div class="page-head"><div><h3>${isArchivedHerd(h)?'Fiche archivée':'Gestion de la fiche'}</h3><p class="help">${isArchivedHerd(h)?`Archivée ${h.archivedAt?`le ${fmtDate(h.archivedAt)}`:''}. Tout l'historique est conservé.`:'Archiver permet de sortir le cheptel du suivi actif sans supprimer son historique.'}</p></div>${action}</div></div>${archiveTraceHTML(h)}<div class="section-nav">`);
  return html;
};

const openNewHerdForm_v169=openNewHerdForm;
openNewHerdForm=function(){
  if(!ensureWrite())return;
  openModal(`<h2>Créer / engager une fiche éleveur</h2><p class="help">Saisir le n° de cheptel. Si une fiche archivée existe déjà, Paratu te le signale et propose de la réactiver avec tout son historique.</p><div class="field"><label>N° cheptel / EDE</label><div class="actions"><input id="newHerdEde" inputmode="numeric" maxlength="8" placeholder="8 chiffres" style="max-width:220px"><button class="ghost" id="lookupNewHerd">Rechercher</button></div></div><div id="newHerdPreview" style="margin-top:14px"></div>`);
  const lookup=()=>{const ede=$('#newHerdEde').value.replace(/\D/g,'');if(ede.length!==8)return toast('Saisir les 8 chiffres du n° cheptel');const existing=herdByEde(ede);if(existing){if(isArchivedHerd(existing)){$('#newHerdPreview').innerHTML=`<div class="notice"><b>Une fiche archivée existe déjà.</b><br>${esc(existing.name||'')} — archivée ${existing.archivedAt?`le ${fmtDate(existing.archivedAt)}`:''}<br><small>Son historique complet sera conservé.</small><div class="actions" style="margin-top:8px"><button class="primary" id="reactivateExistingHerd">Réactiver / engager cette fiche</button><button class="ghost" id="openExistingHerd">Consulter l'archive</button></div></div>`;$('#reactivateExistingHerd').onclick=()=>{closeModal();reactivateHerd(ede)};$('#openExistingHerd').onclick=()=>{closeModal();openHerd(ede)};}else{$('#newHerdPreview').innerHTML=`<div class="notice"><b>Cette fiche existe déjà :</b> ${esc(existing.name||'')} — ${esc(existing.engagementStatus||'Engagé')}<div class="actions" style="margin-top:8px"><button class="primary" id="openExistingHerd">Ouvrir la fiche</button></div></div>`;$('#openExistingHerd').onclick=()=>{closeModal();openHerd(ede)}}return;}closeModal();openNewHerdForm_v169();setTimeout(()=>{const i=$('#newHerdEde');if(i){i.value=ede;$('#lookupNewHerd')?.click()}},0);};
  $('#lookupNewHerd').onclick=lookup;$('#newHerdEde').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lookup()}};
};

const enhanceExtraViewUI_v169=enhanceExtraViewUI;
enhanceExtraViewUI=function(){
  enhanceExtraViewUI_v169();
  if(state.view==='herds'){
    if($('#herdArchive'))$('#herdArchive').onchange=e=>{state.herdFilters.archive=e.target.value;render()};
    $$('.reactivate-herd').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();reactivateHerd(b.dataset.ede)});
  }
  if($('#btnArchiveHerd'))$('#btnArchiveHerd').onclick=()=>archiveHerd(state.selectedHerd);
  if($('#btnReactivateHerd'))$('#btnReactivateHerd').onclick=()=>reactivateHerd(state.selectedHerd);
};
/* ===== fin v1.2.69 ===== */

/* ===== v1.2.70 — cohérence mode / qualification + ouverture N+1 ===== */
function effectiveHerdMode(h,c=currentCampaignRecord(h?.ede)||{}){
  if(!h)return'';
  if(isArchivedHerd(h))return'Sans contrat';
  const agds=String(qualificationDisplay(h,c,'qualificationAgds')||h.qualificationAgds||h.currentQualification||'').trim();
  const sigal=String(sigalQualificationDisplay(h,c)||h.qualificationSigalCurrent||'').trim();
  const status=String(h.statusOverride||c?.status||c?.situation||'').trim();
  const joined=norm([agds,sigal,status].join(' '));
  const ae=qualEntryByAgds(agds);
  if(norm(ae?.agdsCode)==='po' || joined.includes('plan de maitr'))return'Assainissement';
  if(norm(agds)==='po' || norm(agds).startsWith('po -'))return'Assainissement';
  return String(h.mode||c?.mode||'').trim()||'Garantie';
}

async function repairHerdModeConsistency(){
  const changed=[];
  for(const h of state.herds||[]){
    if(isArchivedHerd(h))continue;
    const c=currentCampaignRecord(h.ede)||{};
    const expected=effectiveHerdMode(h,c);
    if(expected && expected!==h.mode && expected==='Assainissement'){
      changed.push({...h,mode:'Assainissement',lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:'Mode corrigé automatiquement depuis qualification PO / plan de maîtrise'});
    }
  }
  if(changed.length){await db.bulkPut('herds',changed);state.herds=await db.all('herds');}
  return changed.length;
}

const nextProgrammingInfo_v170=nextProgrammingInfo;
nextProgrammingInfo=function(h){const r=nextProgrammingInfo_v170(h);return {...r,mode:effectiveHerdMode(h,currentCampaignRecord(h?.ede)||{})}};

const programmingTableHTML_v170=programmingTableHTML;
programmingTableHTML=function(rows){
  if(!rows.length)return'<div class="empty">Aucun cheptel dans cette catégorie.</div>';
  return `<div class="table-wrap"><table class="programming-table"><thead><tr><th>Dépt</th><th>EDE</th><th>Éleveur</th><th>Cabinet vétérinaire</th><th>Mode</th><th>Catégorie prévue</th><th>Date anniversaire retenue</th><th>&gt;24 mois</th><th>24-72 mois</th><th>À dépister</th><th>&gt;40 ?</th><th>Source</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr class="${r.plannedCount>40?'programming-over40':''}" data-herd="${esc(r.ede)}"><td>${esc(r.dept)}</td><td><button type="button" class="link-button programming-open" data-ede="${esc(r.ede)}"><strong>${esc(r.ede)}</strong></button></td><td><button type="button" class="link-button programming-open" data-ede="${esc(r.ede)}">${esc(r.name)}</button></td><td>${esc(r.vetCabinet||'Non renseigné')}</td><td>${badgeMode(r.mode)}</td><td><strong>${esc(r.category)}</strong><br><small>${esc(r.programming)}</small></td><td data-sort-value="${esc(r.anniversaryDate)}"><strong>${fmtDate(r.anniversaryDate)}</strong><br><small>${esc(r.anniversarySource||'')}</small></td><td><strong>${r.gt24Count}</strong></td><td><strong>${r.r2472Count}</strong></td><td><strong>${r.plannedCount}</strong></td><td>${r.plannedCount>40?`<span class="over40-badge">Oui · ${r.plannedCount}</span>`:'Non'}</td><td>${esc(r.source)}</td><td><button class="mini-btn programming-edit" data-ede="${esc(r.ede)}">Modifier</button></td></tr>`).join('')}</tbody></table></div>`;
};

const enhanceProgrammingUI_v170=enhanceProgrammingUI;
enhanceProgrammingUI=function(){
  enhanceProgrammingUI_v170();
  if(state.view!=='programming')return;
  const table=$('#programmingTable');if(!table)return;
  $$('.programming-open',table).forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();openHerd(b.dataset.ede)});
  $$('tr[data-herd]',table).forEach(r=>{r.style.cursor='pointer';r.onclick=e=>{if(e.target.closest('button,select,input,a'))return;openHerd(r.dataset.herd)}});
};

const applyProgrammingFilters_v170=applyProgrammingFilters;
applyProgrammingFilters=function(){applyProgrammingFilters_v170();enhanceProgrammingUI()};

const openHerdEdit_v170=openHerdEdit;
openHerdEdit=function(ede){
  openHerdEdit_v170(ede);
  const ag=$('#ehAgds'),sg=$('#ehSigal'),mode=$('#ehMode');
  const syncMode=()=>{if(!mode)return;const a=ag?.value||'',s=sg?.value||'';if(norm(a)==='po'||norm(a).startsWith('po -')||norm(s).includes('plan maitr'))mode.value='Assainissement'};
  if(ag){const prev=ag.onchange;ag.onchange=e=>{if(prev)prev.call(ag,e);syncMode()}}
  if(sg){const prev=sg.onchange;sg.onchange=e=>{if(prev)prev.call(sg,e);syncMode()}}
  syncMode();
};
/* ===== fin v1.2.70 ===== */




/* ===== v1.2.72 — séparation début / fin de campagne ===== */
function campaignStartSituation(h,c={}){
  const agds=String(h?.campaignStartAgds||h?.qualificationAgds||h?.currentQualification||qualificationDisplay(h,c,'qualificationAgds')||'').trim();
  const sigal=String(h?.campaignStartSigal||h?.qualificationSigalCurrent||sigalQualificationDisplay(h,c)||'').trim();
  const status=String(h?.campaignStartStatus||mappedStatusForAgds(agds)||statusForQualification(agds,sigal)||'').trim();
  return{agds,sigal,status,campaign:String(h?.currentStatusCampaign||state.campaign||'')};
}
function campaignEndSituation(h,c={}){
  const agds=String(h?.campaignEndAgds||'').trim();
  const sigal=String(h?.campaignEndSigal||'').trim();
  const status=String(h?.campaignEndStatus||h?.statusOverride||'').trim();
  const campaign=String(h?.campaignEndCampaign||h?.currentStatusCampaign||state.campaign||'').trim();
  return{agds,sigal,status,campaign,validatedAt:h?.campaignEndValidatedAt||''};
}
function campaignFlowHTML(ede){
  const h=herdByEde(ede)||{},c=currentCampaignRecord(ede)||{},a=effectiveAnalysisForHerd(ede),t=state.analysisTreatments.find(x=>x.id===key(String(ede),state.campaign))||{},start=campaignStartSituation(h,c),end=campaignEndSituation(h,c),next=coherentNextScreeningForHerd(h,c);
  const result=a?`${num(a.tested)} dépisté(s) · ${num(a.positive)} positif(s) · ${num(a.doubtful)} douteux`:'Résultats non enregistrés';
  const treated=!!(t?.qualificationUpdated&&t?.updatedAt);
  return `<div class="campaign-flow-card">
    <div class="campaign-flow-title"><b>Où en est ce cheptel ?</b><span>La situation de fin de campagne devient la situation de départ de la campagne suivante.</span></div>
    <div class="campaign-flow-grid">
      <div class="campaign-flow-step"><span>1 · DÉBUT DE CAMPAGNE ${esc(start.campaign||state.campaign)}</span><strong>${esc(qualFull(start.agds,'agds')||start.agds||'Non renseignée')}</strong><small>SIGAL : ${esc(qualFull(start.sigal,'sigal')||start.sigal||'—')} · Statut au départ : ${esc(start.status||'—')}</small></div>
      <div class="campaign-flow-arrow">→</div>
      <div class="campaign-flow-step"><span>2 · RÉSULTATS / TRAITEMENT</span><strong>${esc(result)}</strong><small>${treated?`Traitement validé le ${fmtDate(t.treatmentDate||t.updatedAt)}`:'À traiter / valider si nécessaire'}</small></div>
      <div class="campaign-flow-arrow">→</div>
      <div class="campaign-flow-step campaign-flow-end"><span>3 · FIN DE CAMPAGNE / RETENU POUR N+1</span><strong>${esc(qualFull(end.agds,'agds')||end.agds||'À renseigner après traitement')}</strong><small>SIGAL : ${esc(qualFull(end.sigal,'sigal')||end.sigal||'—')} · Statut retenu : ${esc(end.status||'—')}</small></div>
      <div class="campaign-flow-arrow">→</div>
      <div class="campaign-flow-step"><span>4 · DÉPISTAGE N+1</span><strong>${esc(next)}</strong><small>Catégorie modifiable si besoin</small></div>
    </div>
  </div>`;
}

const herdDetailHTML_v172=herdDetailHTML;
herdDetailHTML=function(ede){
  let html=herdDetailHTML_v172(ede),h=herdByEde(ede),c=currentCampaignRecord(ede)||{}; if(!h)return html;
  const start=campaignStartSituation(h,c),end=campaignEndSituation(h,c),a=effectiveAnalysisForHerd(ede),p=managementProposal(ede,a),isGuarantee=norm(effectiveHerdMode(h,c)).includes('garantie');
  const situation=`<section id="situation" class="herd-section card"><div class="page-head"><div><h2>Situation de campagne</h2><p>Lecture volontairement séparée : début de campagne → résultats → fin de campagne / N+1.</p></div><button class="ghost" id="btnEditHerd">Modifier la fiche</button></div>
  ${campaignFlowHTML(ede)}
  <div class="card" style="margin-bottom:12px"><h3>N-1 · campagne précédente</h3><div class="form-grid"><div><b>Campagne</b><br>${esc(h.previousCampaign||'Non renseignée')}</div><div><b>Qualification AGDS</b><br>${esc(qualFull(h.previousAgds||'','agds')||'Non renseignée')}</div><div><b>Qualification SIGAL</b><br>${esc(qualFull(h.previousSigal||h.qualificationNational||'','sigal')||h.previousSigal||h.qualificationNational||'Non renseignée')}</div><div><b>Statut</b><br>${esc(h.previousStatus||'Non renseigné')}</div></div></div>
  <div class="card current-situation-card" style="margin-bottom:12px"><h3>Début de campagne N · ${esc(start.campaign||state.campaign)}</h3><p class="help"><b>C'est la situation avec laquelle le cheptel entre dans la campagne.</b> Elle ne doit pas être remplacée par la qualification obtenue après la prophylaxie.</p><div class="form-grid"><div><b>Qualification AGDS au début</b><br>${esc(qualFull(start.agds,'agds')||start.agds||'Non renseignée')}</div><div><b>Qualification SIGAL au début</b><br>${esc(qualFull(start.sigal,'sigal')||start.sigal||'Non renseignée')}</div><div><b>Statut au début</b><br>${esc(start.status||'Non renseigné')}</div></div></div>
  <div class="card end-situation-card" style="margin-bottom:12px"><h3>Fin de campagne N · suite au traitement des résultats</h3><p class="help"><b>C'est cette situation qui sera utilisée pour N+1.</b> Elle est renseignée après validation de la prophylaxie / du dossier.</p><div class="form-grid"><div><b>Qualification AGDS retenue</b><br>${esc(qualFull(end.agds,'agds')||end.agds||'À renseigner')}</div><div><b>Qualification SIGAL retenue</b><br>${esc(qualFull(end.sigal,'sigal')||end.sigal||'À renseigner')}</div><div><b>Statut retenu pour N+1</b><br><b>${esc(end.status||'À renseigner')}</b></div><div><b>Validation</b><br>${end.validatedAt?fmtDate(end.validatedAt):'Non datée'}</div></div></div>
  <div class="card"><h3>N+1 · campagne suivante</h3><div><b>Type de dépistage prévu</b><br>${esc(coherentNextScreeningForHerd(h,c))}</div><small class="help">La fin de campagne N devient le début de campagne N+1.</small></div>
  <div class="field full" style="margin-top:12px"><b>Pourquoi / commentaire</b><br>${esc(h.comment||h.currentSituation||'')}</div>${statusHistoryHTML(h)}${bo2TraceHTML(h)}${Number(h.dept)===32?`<div class="reimbursement-box"><h3>Remboursement analyses - Gers (32)</h3><div class="form-grid"><div><b>Facture reçue</b><br>${esc(h.invoiceReceived||'Non')}</div><div><b>Date réception</b><br>${fmtDate(h.invoiceReceivedDate)}</div><div><b>Année de remboursement</b><br>${esc(h.reimbursementYear||'Non renseignée')} / 4</div><div><b>Date réponse compta</b><br>${fmtDate(h.accountingReplyDate)}</div></div><button class="primary" id="btnEditReimbursement" data-ede="${esc(ede)}">Saisir / modifier</button></div>`:''}${isGuarantee?`<div class="actions" style="margin:12px 0"><button class="primary" id="btnHerdAssistant">Ouvrir l’assistant référentiel</button></div>${firstIntentionHTML(ede,a,state.analysisTreatments.find(x=>x.id===key(String(ede),state.campaign))||a?.treatment||{})}${decisionHTML(p)}`:''}</section>`;
  html=html.replace(/<section id="situation"[\s\S]*?<\/section><section id="analyses"/,situation+'<section id="analyses"');
  return html;
};

openHerdEdit=function(ede){
  if(!ensureWrite())return;const h=herdByEde(ede)||{ede},c=currentCampaignRecord(ede)||{},start=campaignStartSituation(h,c),end=campaignEndSituation(h,c);
  const cats=qualificationCatalog(),agdsOpts=(v)=>['<option value="">Non renseigné</option>',...cats.map(q=>`<option value="${esc(q.agdsCode)}" ${norm(q.agdsCode)===norm(v)?'selected':''}>${esc(q.agdsCode+' - '+q.agdsLabel)}</option>`)].join('');
  const sigals=sigalCatalog(),sigalOpts=(v)=>['<option value="">Non renseigné</option>',...sigals.map(q=>`<option value="${esc(q.code)}" ${norm(q.code)===norm(v)?'selected':''}>${esc(q.code+(q.label?' - '+q.label:''))}</option>`),v&&!sigals.some(q=>norm(q.code)===norm(v))?`<option selected value="${esc(v)}">${esc(v)}</option>`:''].join('');
  const statOpts=(v)=>['<option value="">Non renseigné</option>',...STATUS_OPTIONS.map(x=>`<option ${norm(x)===norm(v)?'selected':''}>${esc(x)}</option>`)].join('');
  const vets=veterinarianDirectory(),vetNames=[...vets.map(v=>v.name),String(h.vet||'').trim()].filter((v,i,a)=>v&&a.indexOf(v)===i),vetOptions=['<option value="">Non renseigné</option>',...vetNames.map(v=>`<option value="${esc(v)}" ${v===String(h.vet||'').trim()?'selected':''}>${esc(v)}</option>`)].join('');
  openModal(`<h2>Modifier la situation de campagne — ${esc(h.name||ede)}</h2><div class="notice"><b>Principe :</b> la qualification du début de campagne reste figée comme point de départ. Après traitement des résultats, renseigne la situation de fin de campagne : c'est elle qui servira pour N+1.</div>
  <div class="form-grid"><div class="field"><label>Nom</label><input id="ehName" value="${esc(h.name||'')}"></div><div class="field"><label>Vétérinaire</label><select id="ehVet">${vetOptions}</select></div><div class="field"><label>Mode</label><select id="ehMode"><option ${effectiveHerdMode(h,c)==='Garantie'?'selected':''}>Garantie</option><option ${effectiveHerdMode(h,c)==='Assainissement'?'selected':''}>Assainissement</option></select></div><div class="field"><label>Protocole</label><input id="ehProtocol" value="${esc(h.protocol||'1 bis')}"></div></div>
  <div class="card" style="margin-top:14px"><h3>N-1 · campagne précédente</h3><div class="form-grid"><div class="field"><label>Qualification AGDS N-1</label><select id="ehPrevAgds">${agdsOpts(h.previousAgds||'')}</select></div><div class="field"><label>Qualification SIGAL N-1</label><select id="ehPrevSigal">${sigalOpts(h.previousSigal||h.qualificationNational||'')}</select></div><div class="field"><label>Statut N-1</label><select id="ehPrevStatus">${statOpts(h.previousStatus||'')}</select></div><div class="field"><label>Campagne N-1</label><input id="ehPrevCampaign" value="${esc(h.previousCampaign||'')}"></div></div></div>
  <div class="card current-situation-card" style="margin-top:14px"><h3>Début de campagne N</h3><p class="help">Situation connue au 1er jour de la campagne. Ne pas la modifier pour enregistrer le résultat de la prophylaxie.</p><div class="form-grid"><div class="field"><label>Qualification AGDS début N</label><select id="ehAgds">${agdsOpts(start.agds)}</select></div><div class="field"><label>Qualification SIGAL début N</label><select id="ehSigal">${sigalOpts(start.sigal)}</select></div><div class="field"><label>Statut début N</label><select id="ehStartStatus">${statOpts(start.status)}</select></div><div class="field"><label>Campagne N</label><input id="ehCurrentCampaign" value="${esc(start.campaign||state.campaign)}"></div></div></div>
  <div class="card end-situation-card" style="margin-top:14px"><h3>Fin de campagne N · après traitement des résultats</h3><p class="help">Cette qualification / ce statut seront repris comme situation de départ de N+1.</p><div class="form-grid"><div class="field"><label>Qualification AGDS fin N</label><select id="ehEndAgds">${agdsOpts(end.agds)}</select></div><div class="field"><label>Qualification SIGAL fin N</label><select id="ehEndSigal">${sigalOpts(end.sigal)}</select></div><div class="field"><label>Statut fin N / retenu pour N+1</label><select id="ehEndStatus">${statOpts(end.status)}</select></div><div class="field"><label>Date de validation fin de campagne</label><input id="ehEndDate" class="short-date" value="${esc(shortDateValue(end.validatedAt||''))}" placeholder="JJMMAA"></div></div></div>
  <div class="card" style="margin-top:14px"><h3>N+1 · suite prévue</h3><div class="field"><label>Type de dépistage N+1</label><select id="ehNext">${['>24 mois','24-72 mois','Année intermédiaire','À préciser'].map(v=>`<option ${v===coherentNextScreeningForHerd(h,c)?'selected':''}>${esc(v)}</option>`).join('')}</select></div></div>
  <div class="field full" style="margin-top:14px"><label>Commentaire / pourquoi cette situation</label><textarea id="ehComment">${esc(h.comment||h.currentSituation||'')}</textarea></div><div class="actions"><button class="primary" id="saveHerdEdit">Enregistrer</button></div>`);
  bindShortDateInputs($('#modal'));
  const syncStart=()=>{const ag=$('#ehAgds').value,m=mappedSigalForAgds(ag),st=mappedStatusForAgds(ag);if(m)$('#ehSigal').value=m;if(st)$('#ehStartStatus').value=st};
  const syncEnd=()=>{const ag=$('#ehEndAgds').value,m=mappedSigalForAgds(ag),st=mappedStatusForAgds(ag),nx=mappedNextForAgds(ag);if(m)$('#ehEndSigal').value=m;if(st)$('#ehEndStatus').value=st;if(nx)$('#ehNext').value=screeningCategoryValue(nx);if(norm(ag)==='po'||norm(ag).startsWith('po -'))$('#ehMode').value='Assainissement'};
  $('#ehAgds').onchange=syncStart;$('#ehEndAgds').onchange=syncEnd;
  const syncNextFromEnd=()=>{const auto=nextScreeningFromEndQualification($('#ehEndAgds').value,$('#ehEndSigal').value,$('#ehEndStatus').value);if(auto&&auto!=='À préciser')$('#ehNext').value=auto;};
  ['#ehEndAgds','#ehEndSigal','#ehEndStatus'].forEach(sel=>{if($(sel))$(sel).addEventListener('change',syncNextFromEnd)});
  let nextTouched=false;if($('#ehNext'))$('#ehNext').addEventListener('change',()=>{nextTouched=true});
  $('#saveHerdEdit').onclick=async()=>{const endDate=readShortDate('#ehEndDate');if(endDate===null)return;const startAgds=$('#ehAgds').value.trim(),startSigal=$('#ehSigal').value.trim(),endAgds=$('#ehEndAgds').value.trim(),endSigal=$('#ehEndSigal').value.trim(),endStatus=$('#ehEndStatus').value.trim(),newComment=$('#ehComment').value.trim();const obj={...h,name:$('#ehName').value.trim(),vet:$('#ehVet').value,mode:$('#ehMode').value,protocol:$('#ehProtocol').value.trim(),previousAgds:$('#ehPrevAgds').value.trim(),previousSigal:$('#ehPrevSigal').value.trim(),previousStatus:$('#ehPrevStatus').value.trim(),previousCampaign:$('#ehPrevCampaign').value.trim(),campaignStartAgds:startAgds,campaignStartSigal:startSigal,campaignStartStatus:$('#ehStartStatus').value.trim(),currentQualification:startAgds,qualificationAgds:startAgds,qualificationSigalCurrent:startSigal,currentStatusCampaign:$('#ehCurrentCampaign').value.trim(),campaignEndAgds:endAgds,campaignEndSigal:endSigal,campaignEndStatus:endStatus,campaignEndCampaign:$('#ehCurrentCampaign').value.trim(),campaignEndValidatedAt:endDate||h.campaignEndValidatedAt||'',statusOverride:endStatus||h.statusOverride||'',nextScreeningOverride:$('#ehNext').value,nextScreeningManual:nextTouched&&$('#ehNext').value!==nextScreeningFromEndQualification(endAgds,endSigal,endStatus),comment:newComment,currentSituation:newComment,lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:'Début / fin de campagne modifiés'};await db.put('herds',obj);state.herds=await db.all('herds');closeModal();render();toast('Situation de campagne enregistrée')};
};

const openAnalysisValidation_v172=openAnalysisValidation;
openAnalysisValidation=function(ede){
  if(!ensureWrite())return;const a=effectiveAnalysisForHerd(ede);if(!a)return toast('Aucune prophylaxie à valider');const hasSpecial=num(a.positive)>0||num(a.doubtful)>0||num(a.hemolyzed)>0||num(a.uninterpretable)>0;if(hasSpecial)return openTreatment(ede);
  const h=herdByEde(ede)||{},end=campaignEndSituation(h,currentCampaignRecord(ede)||{}),t=state.analysisTreatments.find(x=>x.id===key(String(ede),state.campaign))||a?.treatment||{},cats=qualificationCatalog(),sigs=sigalCatalog();
  const agdsOpts=['<option value="">À renseigner</option>',...cats.map(q=>`<option value="${esc(q.agdsCode)}" ${norm(q.agdsCode)===norm(end.agds)?'selected':''}>${esc(q.agdsCode+' - '+q.agdsLabel)}</option>`)].join('');
  const sigalOpts=['<option value="">À renseigner</option>',...sigs.map(q=>`<option value="${esc(q.code)}" ${norm(q.code)===norm(end.sigal)?'selected':''}>${esc(q.code+(q.label?' - '+q.label:''))}</option>`)].join('');
  const statusOpts=['<option value="">À renseigner</option>',...STATUS_OPTIONS.map(x=>`<option ${norm(x)===norm(end.status)?'selected':''}>${esc(x)}</option>`)].join('');
  const planned=num(a.plannedCount),tested=num(a.tested),ok=coverageRequirementSatisfied(planned,tested),nextVal=coherentNextScreeningForHerd(h,currentCampaignRecord(ede)||{});
  openModal(`<h2>Valider la prophylaxie — ${esc(h.name||ede)}</h2><p><b>${tested}</b> bovin(s) dépisté(s) sur <b>${planned||'—'}</b> programmé(s) · ${planned?pct1(tested/planned*100):'taux non calculable'}</p>${planned&&!ok?`<div class="notice warning">${esc(coverageRequirementLabel(planned,tested))}</div>`:''}<div class="notice"><b>Étape importante :</b> renseigne ici la situation de <b>fin de campagne</b>. Elle sera utilisée comme situation de départ pour N+1.</div><div class="form-grid"><div class="field"><label>Date de validation</label><input id="qvDate" class="short-date" value="${esc(shortDateValue(t.treatmentDate||today()))}" placeholder="JJMMAA"></div><div class="field"><label>Qualification AGDS fin de campagne</label><select id="qvEndAgds">${agdsOpts}</select></div><div class="field"><label>Qualification SIGAL fin de campagne</label><select id="qvEndSigal">${sigalOpts}</select></div><div class="field"><label>Statut retenu pour N+1</label><select id="qvEndStatus">${statusOpts}</select></div><div class="field"><label>Dépistage prévu N+1</label><select id="qvNext">${['>24 mois','24-72 mois','Année intermédiaire','À préciser'].map(v=>`<option ${v===nextVal?'selected':''}>${esc(v)}</option>`).join('')}</select></div><div class="field full"><label>Commentaire</label><textarea id="qvComment">${esc(t.comment||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveQuickValidation">Valider / clôturer la prophylaxie</button></div>`);
  bindShortDateInputs($('#modal'));$('#qvEndAgds').onchange=()=>{const ag=$('#qvEndAgds').value,m=mappedSigalForAgds(ag),st=mappedStatusForAgds(ag),nx=mappedNextForAgds(ag);if(m)$('#qvEndSigal').value=m;if(st)$('#qvEndStatus').value=st;if(nx)$('#qvNext').value=screeningCategoryValue(nx)};
  const syncQuickNext=()=>{const auto=nextScreeningFromEndQualification($('#qvEndAgds').value,$('#qvEndSigal').value,$('#qvEndStatus').value);if(auto&&auto!=='À préciser')$('#qvNext').value=auto;};
  ['#qvEndAgds','#qvEndSigal','#qvEndStatus'].forEach(sel=>{if($(sel))$(sel).addEventListener('change',syncQuickNext)});
  let qvNextTouched=false;if($('#qvNext'))$('#qvNext').addEventListener('change',()=>{qvNextTouched=true});
  $('#saveQuickValidation').onclick=async()=>{const treatmentDate=readShortDate('#qvDate',{required:true,label:'Date de validation'});if(treatmentDate===null)return;const endAgds=$('#qvEndAgds').value.trim(),endSigal=$('#qvEndSigal').value.trim(),endStatus=$('#qvEndStatus').value.trim();if(!endAgds&&!endStatus)return toast('Renseigner au moins la qualification ou le statut de fin de campagne');const tr={...t,id:key(String(ede),state.campaign),ede:String(ede),campaign:state.campaign,treatmentDate,qualificationUpdated:true,positivesManaged:true,comment:$('#qvComment').value.trim(),updatedAt:new Date().toISOString()};await db.put('analysisTreatments',tr);state.analysisTreatments=await db.all('analysisTreatments');const mode=(norm(endAgds)==='po'||norm(endAgds).startsWith('po -')||norm(endSigal).includes('plan maitr'))?'Assainissement':h.mode;await db.put('herds',{...h,mode,campaignEndAgds:endAgds,campaignEndSigal:endSigal,campaignEndStatus:endStatus,campaignEndCampaign:state.campaign,campaignEndValidatedAt:treatmentDate,statusOverride:endStatus||h.statusOverride||'',nextScreeningOverride:$('#qvNext').value,nextScreeningManual:qvNextTouched&&$('#qvNext').value!==nextScreeningFromEndQualification(endAgds,endSigal,endStatus),lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:'Prophylaxie validée + fin de campagne renseignée'});state.herds=await db.all('herds');closeModal();render();toast('Prophylaxie validée et situation de fin de campagne enregistrée')};
};

const effectiveHerdMode_v172=effectiveHerdMode;
effectiveHerdMode=function(h,c=currentCampaignRecord(h?.ede)||{}){if(!h)return'';const end=campaignEndSituation(h,c),joined=norm([end.agds,end.sigal,end.status].join(' '));if(norm(end.agds)==='po'||norm(end.agds).startsWith('po -')||joined.includes('plan de maitr'))return'Assainissement';return effectiveHerdMode_v172(h,c)};
const nextProgrammingInfo_v172=nextProgrammingInfo;
nextProgrammingInfo=function(h){const c=currentCampaignRecord(h?.ede)||{},r=nextProgrammingInfo_v172(h),end=campaignEndSituation(h,c),coherent=coherentNextScreeningForHerd(h,c);return{...r,screening:coherent,programming:coherent,nextScreening:coherent,currentStatus:end.status||qualFull(end.agds,'agds')||r.currentStatus,mode:effectiveHerdMode(h,c)}};
/* ===== fin v1.2.72 ===== */

/* ===== v1.2.73 — migration 25/26 + bascule fiable de campagne ===== */
const campaignEndSituation_v173=campaignEndSituation;
campaignEndSituation=function(h,c={}){
  // À partir de v1.2.73, la fin de campagne n'est jamais déduite du statut courant.
  // Elle n'existe que lorsqu'elle a réellement été renseignée / validée.
  const agds=String(h?.campaignEndAgds||'').trim();
  const sigal=String(h?.campaignEndSigal||'').trim();
  const status=String(h?.campaignEndStatus||'').trim();
  const campaign=String(h?.campaignEndCampaign||h?.currentStatusCampaign||state.campaign||'').trim();
  return{agds,sigal,status,campaign,validatedAt:h?.campaignEndValidatedAt||''};
};
function campaignPair(c){const m=String(c||'').match(/^(\d{4})\/(\d{4})$/);return m?[Number(m[1]),Number(m[2])]:null}
function isNextCampaign(from,to){const a=campaignPair(from),b=campaignPair(to);return !!(a&&b&&b[0]===a[0]+1&&b[1]===a[1]+1)}
function upsertCampaignSituationHistory(h,snapshot){
  const arr=Array.isArray(h.campaignSituationHistory)?h.campaignSituationHistory.map(x=>({...x})):[];
  const i=arr.findIndex(x=>String(x.campaign)===String(snapshot.campaign));
  if(i>=0)arr[i]={...arr[i],...snapshot};else arr.push(snapshot);
  return arr;
}
async function applyV173Campaign2526Migration(){
  if(state.meta.v173Campaign2526Migration==='done')return;
  const seed=window.PTB_BUNDLED_HISTORY||null,byEde=new Map((seed?.herds||[]).map(x=>[String(x.ede),x]));
  const updates=[];
  for(const h of state.herds){
    const src=byEde.get(String(h.ede))||{};
    // Les valeurs qui étaient jusqu'ici affichées en "N" provenaient de la fin 25/26.
    const legacyEndAgds=String(h.campaignEndAgds||h.campaignStartAgds||h.qualificationAgds||h.currentQualification||src.qualificationAgds||src.currentQualification||'').trim();
    const legacyEndSigal=String(h.campaignEndSigal||h.campaignStartSigal||h.qualificationSigalCurrent||src.qualificationSigalCurrent||src.qualificationAfterCampaign||'').trim();
    const legacyEndStatus=String(h.campaignEndStatus||h.campaignStartStatus||h.statusOverride||src.statusOverride||'').trim();
    // Le début 25/26 correspond aux colonnes "qualification actuelle" avant traitement,
    // stockées historiquement dans previousAgds / previousSigal / previousStatus.
    const startAgds=String(src.previousAgds||h.previousAgds||'').trim();
    const startSigal=String(src.previousSigal||h.previousSigal||'').trim();
    const startStatus=String(src.previousStatus||h.previousStatus||mappedStatusForAgds(startAgds)||statusForQualification(startAgds,startSigal)||'').trim();
    const snap={campaign:'2025/2026',startAgds,startSigal,startStatus,endAgds:legacyEndAgds,endSigal:legacyEndSigal,endStatus:legacyEndStatus,endValidatedAt:h.campaignEndValidatedAt||'',nextScreening:h.nextScreeningOverride||''};
    const obj={...h,
      campaignStartAgds:startAgds,campaignStartSigal:startSigal,campaignStartStatus:startStatus,
      currentQualification:startAgds||h.currentQualification||'',qualificationAgds:startAgds||h.qualificationAgds||'',qualificationSigalCurrent:startSigal||h.qualificationSigalCurrent||'',
      currentStatusCampaign:'2025/2026',
      campaignEndAgds:legacyEndAgds,campaignEndSigal:legacyEndSigal,campaignEndStatus:legacyEndStatus,campaignEndCampaign:'2025/2026',
      statusOverride:legacyEndStatus||h.statusOverride||'',
      campaignSituationHistory:upsertCampaignSituationHistory(h,snap),
      lastUpdatedReason:h.lastUpdatedReason||'Migration début/fin campagne 2025/2026'
    };
    updates.push(obj);
  }
  if(updates.length)await db.bulkPut('herds',updates);
  await setMeta('v173Campaign2526Migration','done');
  if(updates.length)await loadState();
}
async function rollCampaignForward(from,to){
  if(!isNextCampaign(from,to))return;
  const herdUpdates=[],campaignUpdates=[];
  for(const h of state.herds){
    const c=currentCampaignRecord(h.ede,from)||{};
    const start=campaignStartSituation(h,c),end=campaignEndSituation(h,c);
    const endAgds=end.agds||start.agds,endSigal=end.sigal||start.sigal,endStatus=end.status||start.status;
    const explicitNext=String(c.prophyNext||c.nextScreeningOverride||'').trim(),autoNext=nextScreeningFromEndQualification(end.agds,end.sigal,end.status),nextPlanned=screeningCategoryValue(h.nextScreeningManual===true&&h.nextScreeningOverride?h.nextScreeningOverride:(explicitNext||autoNext||nextScreeningFromHistory(h.ede)));
    const snapshot={campaign:from,startAgds:start.agds,startSigal:start.sigal,startStatus:start.status,endAgds:end.agds,endSigal:end.sigal,endStatus:end.status,endValidatedAt:end.validatedAt||'',nextScreening:nextPlanned};
    let mode=h.mode;
    const joined=norm([endAgds,endSigal,endStatus].join(' '));
    if(norm(endAgds)==='po'||norm(endAgds).startsWith('po -')||joined.includes('plan de maitr'))mode='Assainissement';
    const obj={...h,mode,
      previousCampaign:from,previousAgds:endAgds,previousSigal:endSigal,previousStatus:endStatus,
      campaignStartAgds:endAgds,campaignStartSigal:endSigal,campaignStartStatus:endStatus,
      currentQualification:endAgds,qualificationAgds:endAgds,qualificationSigalCurrent:endSigal,statusOverride:endStatus,
      currentStatusCampaign:to,
      campaignEndAgds:'',campaignEndSigal:'',campaignEndStatus:'',campaignEndCampaign:to,campaignEndValidatedAt:'',
      currentCampaignScreening:nextPlanned,nextScreeningOverride:'',
      campaignSituationHistory:upsertCampaignSituationHistory(h,snapshot),
      lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:`Bascule campagne ${from} → ${to}`
    };
    herdUpdates.push(obj);
    let nc=currentCampaignRecord(h.ede,to);
    if(nc){campaignUpdates.push({...nc,screeningPlanned:nc.screeningPlanned||nextPlanned,mode:mode||nc.mode});}
    else campaignUpdates.push({id:key(to,h.ede),campaign:to,ede:String(h.ede),dept:h.dept,name:h.name,mode,screeningPlanned:nextPlanned,status:endStatus,protocol:h.protocol||'1 bis',comment:`Créé automatiquement lors de la bascule ${from} → ${to}`});
  }
  if(herdUpdates.length)await db.bulkPut('herds',herdUpdates);
  if(campaignUpdates.length)await db.bulkPut('campaigns',campaignUpdates);
  await setMeta('lastCampaignRollover',`${from}->${to}`);
  await loadState();
}
async function changeActiveCampaign(next){
  const v=String(next||'').trim();
  if(!/^\d{4}\/\d{4}$/.test(v)){toast('Format attendu : 2026/2027');return false}
  const old=state.campaign;
  if(v===old)return true;
  if(isNextCampaign(old,v))await rollCampaignForward(old,v);
  state.campaign=v;await setMeta('currentCampaign',v);await setMeta('campaignUserSet',true);
  populateCampaignSelector();render();
  toast(isNextCampaign(old,v)?`Campagne ${v} ouverte : la fin ${old} est devenue le début ${v}`:`Campagne ${v} affichée`);
  return true;
}
/* ===== fin v1.2.73 ===== */

async function migrateNextScreeningCoherenceV174(){
  const done=await getMeta('nextScreeningCoherenceV174');if(done)return;
  let changed=0;
  for(const h of state.herds){
    const c=currentCampaignRecord(h.ede)||{},end=campaignEndSituation(h,c),auto=nextScreeningFromEndQualification(end.agds,end.sigal,end.status);
    if(auto&&auto!=='À préciser'&&h.nextScreeningManual!==true&&screeningCategoryValue(h.nextScreeningOverride)!==auto){
      await db.put('herds',{...h,nextScreeningOverride:auto,nextScreeningManual:false,lastUpdatedAt:h.lastUpdatedAt||new Date().toISOString(),lastUpdatedReason:h.lastUpdatedReason||'Mise en cohérence N+1 avec fin de campagne'});changed++;
    }
  }
  if(changed)state.herds=await db.all('herds');
  await setMeta('nextScreeningCoherenceV174',{at:new Date().toISOString(),changed});
}



/* ===== v1.2.77 — cohérence fin N -> N+1 + affichage N en deux temps ===== */
// IMPORTANT métier : la qualification de FIN de campagne N est la qualification
// attribuée pour la campagne suivante. Le dépistage N+1 découle donc de cette valeur :
// 0I = campagne intermédiaire sans dépistage ; 0N = campagne de dépistage 24-72 mois.
nextScreeningFromEndQualification=function(agds='',sigal='',status=''){
  const a=norm(agds),sg=norm(sigal),st=norm(status),entry=qualEntryByAgds(agds);
  const code=norm(entry?.agdsCode||agds).replace(/\s+/g,'');
  if(code==='0i'||a.startsWith('0i -')||sg.includes('intermediaire'))return 'Année intermédiaire';
  if(code==='0n'||a.startsWith('0n -')||sg.includes('annee > 1')||sg.includes('annee>1'))return '24-72 mois';
  if(['pa','ds','1','po','s1'].includes(code))return '>24 mois';
  if(sg.includes('acquisition')||sg.includes('depistage systematique')||sg.includes('annee 1')||sg.includes('plan de maitr')||sg.includes('suspend'))return '>24 mois';
  if(st.includes('plan de maitr')||st.includes('suspendu')||st.includes('acquisition')||st.includes('depistage systematique'))return '>24 mois';
  return screeningCategoryValue(entry?.nextScreening||'');
};

async function migrateNextScreeningCoherenceV176(){
  const done=await getMeta('nextScreeningCoherenceV176');if(done)return;
  let changed=0;
  for(const h of state.herds){
    const c=currentCampaignRecord(h.ede)||{},end=campaignEndSituation(h,c),auto=nextScreeningFromEndQualification(end.agds,end.sigal,end.status);
    if(auto&&auto!=='À préciser'&&h.nextScreeningManual!==true&&screeningCategoryValue(h.nextScreeningOverride)!==auto){
      await db.put('herds',{...h,nextScreeningOverride:auto,nextScreeningManual:false,lastUpdatedAt:h.lastUpdatedAt||new Date().toISOString(),lastUpdatedReason:'N+1 remis en cohérence avec qualification fin N'});changed++;
    }
  }
  if(changed)state.herds=await db.all('herds');
  await setMeta('nextScreeningCoherenceV176',{at:new Date().toISOString(),changed});
}

const herdDetailHTML_v176=herdDetailHTML;
herdDetailHTML=function(ede){
  let html=herdDetailHTML_v176(ede);
  const h=herdByEde(ede),c=currentCampaignRecord(ede)||{}; if(!h)return html;
  const start=campaignStartSituation(h,c),end=campaignEndSituation(h,c),a=effectiveAnalysisForHerd(ede),p=managementProposal(ede,a),isGuarantee=norm(effectiveHerdMode(h,c)).includes('garantie');
  const next=coherentNextScreeningForHerd(h,c);
  const startStatus=start.status||'Non renseigné',endStatus=end.status||'À renseigner';
  const situation=`<section id="situation" class="herd-section card">
    <div class="page-head"><div><h2>Situation de campagne</h2><p>Lecture claire pour le suivi : N avant prophylaxie → N après résultats → N+1.</p></div><button class="ghost" id="btnEditHerd">Modifier la fiche</button></div>
    ${campaignFlowHTML(ede)}
    <div class="card" style="margin-bottom:12px"><h3>N-1 · situation précédente</h3><div class="form-grid"><div><b>Campagne</b><br>${esc(h.previousCampaign||'Non renseignée')}</div><div><b>Qualification AGDS</b><br>${esc(qualFull(h.previousAgds||'','agds')||'Non renseignée')}</div><div><b>Qualification SIGAL</b><br>${esc(qualFull(h.previousSigal||h.qualificationNational||'','sigal')||h.previousSigal||h.qualificationNational||'Non renseignée')}</div><div><b>Statut</b><br>${esc(h.previousStatus||'Non renseigné')}</div></div></div>
    <div class="campaign-current-split">
      <div class="card current-situation-card" style="margin-bottom:12px"><h3>N · avant prophylaxie</h3><p class="help">Situation connue au début de ${esc(start.campaign||state.campaign)}. Elle reste le point de départ de la campagne.</p><div class="form-grid"><div><b>Qualification AGDS</b><br>${esc(qualFull(start.agds,'agds')||start.agds||'Non renseignée')}</div><div><b>Qualification SIGAL</b><br>${esc(qualFull(start.sigal,'sigal')||start.sigal||'Non renseignée')}</div><div><b>Statut au début</b><br><b>${esc(startStatus)}</b></div><div><b>Campagne</b><br>${esc(start.campaign||state.campaign)}</div></div></div>
      <div class="card end-situation-card" style="margin-bottom:12px"><h3>N · suite aux résultats / fin de campagne</h3><p class="help">Situation attribuée après traitement des résultats. <b>C'est elle qui devient le début de N+1.</b></p><div class="form-grid"><div><b>Qualification AGDS fin N</b><br>${esc(qualFull(end.agds,'agds')||end.agds||'À renseigner')}</div><div><b>Qualification SIGAL fin N</b><br>${esc(qualFull(end.sigal,'sigal')||end.sigal||'À renseigner')}</div><div><b>Statut retenu pour N+1</b><br><b>${esc(endStatus)}</b></div><div><b>Validation fin N</b><br>${end.validatedAt?fmtDate(end.validatedAt):'Non datée'}</div></div></div>
    </div>
    <div class="card"><h3>N+1 · suite prévue</h3><div class="form-grid"><div><b>Qualification qui servira au début de N+1</b><br>${esc(qualFull(end.agds,'agds')||end.agds||'À renseigner en fin de N')}</div><div><b>Type de dépistage N+1</b><br><strong>${esc(next)}</strong></div></div><small class="help">Calcul automatique depuis la qualification de fin de campagne N ; reste modifiable manuellement si nécessaire.</small></div>
    <div class="field full" style="margin-top:12px"><b>Pourquoi / commentaire</b><br>${esc(h.comment||h.currentSituation||'')}</div>
    ${statusHistoryHTML(h)}${bo2TraceHTML(h)}
    ${Number(h.dept)===32?`<div class="reimbursement-box"><h3>Remboursement analyses - Gers (32)</h3><div class="form-grid"><div><b>Facture reçue</b><br>${esc(h.invoiceReceived||'Non')}</div><div><b>Date réception</b><br>${fmtDate(h.invoiceReceivedDate)}</div><div><b>Année de remboursement</b><br>${esc(h.reimbursementYear||'Non renseignée')} / 4</div><div><b>Date réponse compta</b><br>${fmtDate(h.accountingReplyDate)}</div></div><button class="primary" id="btnEditReimbursement" data-ede="${esc(ede)}">Saisir / modifier</button></div>`:''}
    ${isGuarantee?`<div class="actions" style="margin:12px 0"><button class="primary" id="btnHerdAssistant">Ouvrir l’assistant référentiel</button></div>${firstIntentionHTML(ede,a,state.analysisTreatments.find(x=>x.id===key(String(ede),state.campaign))||a?.treatment||{})}${decisionHTML(p)}`:''}
  </section>`;
  const i=html.indexOf('<section id="situation"');
  const j=i>=0?html.indexOf('<section id="analyses"',i):-1;
  if(i>=0&&j>i)html=html.slice(0,i)+situation+html.slice(j);
  return html;
};
/* ===== fin v1.2.77 ===== */


/* ===== v1.2.79 — registre unique des bovins non négatifs ===== */
function isHemolyzedNonNegative(n){
  const t=norm([n?.result,n?.serologyResult,n?.comment,n?.managementDecision].join(' '));
  return t.includes('hemol');
}
function isForcedNegativeNonNegative(n){
  const s=norm(n?.animalStatus||'');
  return n?.forcedNegative===true||s.includes('force negatif')||s.includes('force negative');
}
function isCountedNonNegative(n){
  return !isHemolyzedNonNegative(n)&&!isForcedNegativeNonNegative(n);
}
function nonNegativeStatusValue(n){
  if(isHemolyzedNonNegative(n))return'Hémolysé';
  if(isForcedNegativeNonNegative(n))return'Forcé négatif';
  return'Non négatif';
}
function nonNegativeOccurrence(n){
  return {
    campaign:String(n?.campaign||''),
    date:String(n?.date||''),
    result:String(n?.result||''),
    pcrResult:String(n?.pcrResult||''),
    repeatSerology:String(n?.repeatSerology||''),
    conclusion:String(n?.conclusion||''),
    referenceCase:String(n?.referenceCase||''),
    context:String(n?.resultContext||'Prophylaxie')
  };
}
function mergeNonNegativeHistory(base,extra=[]){
  const rows=[];
  const add=x=>{
    if(!x)return;
    const o={campaign:String(x.campaign||''),date:String(x.date||''),result:String(x.result||''),pcrResult:String(x.pcrResult||''),repeatSerology:String(x.repeatSerology||''),conclusion:String(x.conclusion||''),referenceCase:String(x.referenceCase||''),context:String(x.context||x.resultContext||'Prophylaxie')};
    if(!o.campaign&&!o.date&&!o.result&&!o.pcrResult)return;
    const k=[o.campaign,o.date,o.result,o.pcrResult,o.repeatSerology,o.conclusion,o.referenceCase,o.context].join('|');
    if(!rows.some(r=>r._k===k))rows.push({...o,_k:k});
  };
  (Array.isArray(base?.nonNegativeHistory)?base.nonNegativeHistory:[]).forEach(add);
  add(nonNegativeOccurrence(base||{}));
  (Array.isArray(extra)?extra:[extra]).forEach(add);
  return rows.map(({_k,...r})=>r).sort((a,b)=>String(a.date||a.campaign||'').localeCompare(String(b.date||b.campaign||'')));
}
function nonNegativeHistoryCampaigns(n){
  const set=new Set();
  (Array.isArray(n?.nonNegativeHistory)?n.nonNegativeHistory:[]).forEach(x=>{if(x?.campaign&&!norm(x?.result||'').includes('hemol'))set.add(String(x.campaign));});
  if(n?.campaign&&!isHemolyzedNonNegative(n))set.add(String(n.campaign));
  return [...set].sort();
}
function nonNegativeHistoryLabel(n){
  const years=nonNegativeHistoryCampaigns(n);
  return years.length?years.join(' · '):'—';
}
function latestNonNegativeRecord(rows){
  return rows.slice().sort((a,b)=>{
    const ap=effectiveAnimalData(a).presence==='Présent'?1:0,bp=effectiveAnimalData(b).presence==='Présent'?1:0;
    if(ap!==bp)return bp-ap;
    return String(b.date||b.campaign||'').localeCompare(String(a.date||a.campaign||''));
  })[0]||null;
}
async function migrateNonNegativeRegistryV179(){
  const done=await getMeta('nonNegativeRegistryV179');
  if(done)return;
  const groups=new Map();
  for(const n of state.nonnegatives){
    const k=`${String(n.ede||'')}|${String(n.animalId||'')}`;
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k).push(n);
  }
  let mergedGroups=0,deleted=0,updated=0;
  for(const rows of groups.values()){
    if(!rows.length)continue;
    const master=latestNonNegativeRecord(rows);
    if(!master)continue;
    const hist=[];
    for(const r of rows){
      (Array.isArray(r.nonNegativeHistory)?r.nonNegativeHistory:[]).forEach(x=>hist.push(x));
      hist.push(nonNegativeOccurrence(r));
    }
    const obj={...master,nonNegativeHistory:mergeNonNegativeHistory(master,hist),animalStatus:master.animalStatus||'Non négatif'};
    if(rows.length>1){
      obj.duplicateMergedAt=new Date().toISOString();
      obj.duplicateMergedCount=rows.length;
      mergedGroups++;
    }
    await db.put('nonnegatives',obj);updated++;
    for(const r of rows){
      if(String(r.id)!==String(master.id)){await db.delete('nonnegatives',r.id);deleted++;}
    }
  }
  state.nonnegatives=await db.all('nonnegatives');
  await setMeta('nonNegativeRegistryV179',{at:new Date().toISOString(),mergedGroups,deleted,updated});
}
currentNonNegatives=function(ede){
  return state.nonnegatives.filter(n=>String(n.ede)===String(ede)&&(!n.campaign||n.campaign===state.campaign)&&isCountedNonNegative(n));
};
nonNegativeOpen=function(rec){
  return isCountedNonNegative(rec)&&effectiveAnimalData(rec).presence==='Présent'&&!rec?.conclusion&&!norm(rec?.followupStatus).includes('conclusion');
};
lastNonNegativeEliminationDate=function(ede){
  const dates=state.nonnegatives.filter(n=>String(n.ede)===String(ede)&&isCountedNonNegative(n)).map(n=>dateISO(effectiveAnimalData(n).exitDate||n.exitDate||'')).filter(Boolean).sort();
  return dates.length?dates[dates.length-1]:'';
};
nonNegDetectedStats=function(dept=null){
  const rows=state.nonnegatives.filter(n=>{
    if(!isCountedNonNegative(n))return false;
    if(dept&&Number(n.dept)!==Number(dept))return false;
    if(n.date)return dateInCampaign(n.date);
    return String(n.campaign||'')===String(state.campaign);
  });
  const unique=new Set(rows.map(n=>`${n.ede||''}|${n.animalId||n.id||''}`));
  return{rows,count:unique.size};
};

nonNegTableForHerd=function(rows){
  if(!rows.length)return'<div class="empty">Aucun non négatif enregistré.</div>';
  const ai=animalIndex();
  return`<div class="table-tools"><span class="help">Une seule ligne par bovin. Les campagnes où il a déjà été non négatif restent dans l’historique.</span><button type="button" class="mini-btn herd-table-reset" data-table-reset="nonneg">Tout afficher</button></div><div class="table-wrap"><table class="sortable-table" data-table-kind="nonneg"><thead><tr><th>Animal</th><th>Campagnes non négatives</th><th>Statut animal</th><th>Dernière campagne</th><th>Contexte</th><th>Résultat</th><th>Date</th><th>Cas référentiel</th><th>Recontrôle / LR</th><th>PS2</th><th>PCR</th><th>Conclusion</th><th>Réforme</th><th>Présence</th><th>Sortie</th><th data-nosort="1"></th></tr></thead><tbody>${rows.map(n=>{const a=ai.get(String(n.animalId)),e=effectiveAnimalData(n),ctx=isOutOfProphy(n)?'Hors prophylaxie':(n.resultContext||'Prophylaxie'),res=n.result||(n.pcrResult?`PCR ${n.pcrResult}`:''),status=nonNegativeStatusValue(n),hist=nonNegativeHistoryCampaigns(n);return`<tr class="click-row nn-edit ${e.presence==='Présent'?'':'animal-exited-row'} ${isForcedNegativeNonNegative(n)?'animal-forced-negative-row':''}" data-nn-id="${esc(n.id)}" data-presence="${e.presence==='Présent'?'present':'sorti'}" data-open="${nonNegativeOpen(n)?'1':'0'}"><td><strong>${esc(n.animalId)}</strong><br><small>${esc(a?.name||n.name||'')} ${a?.workNo?`(${esc(a.workNo)})`:''}</small></td><td>${hist.length>1?`<span class="warning-badge" title="Bovin déjà connu non négatif">${esc(hist.join(' · '))}</span>`:esc(hist[0]||n.campaign||'')}</td><td><select class="nn-status-inline" data-nn-status-id="${esc(n.id)}" title="Statut du bovin"><option value="Non négatif" ${status==='Non négatif'?'selected':''}>Non négatif</option><option value="Forcé négatif" ${status==='Forcé négatif'?'selected':''}>Forcé négatif / clôturé</option>${status==='Hémolysé'?'<option value="Hémolysé" selected>Hémolysé — non comptabilisé</option>':''}</select></td><td>${esc(n.campaign||'')}</td><td>${esc(ctx)}</td><td>${esc(res)}</td><td data-sort-value="${esc(n.date||'')}">${fmtDate(n.date)}</td><td><select class="nn-reference-inline" data-nn-ref-id="${esc(n.id)}" title="Cas du référentiel">${referenceCaseOptions(n.referenceCase||firstIntentionForHerd(n.ede,effectiveAnalysisForHerd(n.ede),{}).caseValue||'')}</select></td><td><strong>${esc(nonNegFollowupLabel(n))}</strong></td><td>${esc(n.repeatSerology||'')}</td><td>${esc(n.pcrResult||'')}</td><td>${esc(n.conclusion||'')}</td><td>${esc(n.reformStatus||'')}</td><td data-sort-value="${e.presence==='Présent'?'0':'1'}">${esc(e.presence)}</td><td data-sort-value="${esc(e.exitDate||'')}">${fmtDate(e.exitDate)}</td><td><button class="mini-btn nn-edit" data-nn-id="${esc(n.id)}">Modifier</button></td></tr>`}).join('')}</tbody></table></div>`;
};

/* remplace le formulaire en conservant tous les champs historiques + statut animal + fusion des doublons */
openNNForm=function(defaultEde='',editId=''){if(!ensureWrite())return;const old=editId?state.nonnegatives.find(x=>String(x.id)===String(editId)):null,n=old||{ede:defaultEde,campaign:state.campaign,date:today(),resultContext:'Prophylaxie'};openModal(`<h2>${old?'Modifier':'Ajouter / suivre'} un non négatif</h2><div class="form-grid"><div class="field"><label>EDE</label><input id="nnEde" value="${esc(n.ede||defaultEde)}"></div><div class="field"><label>Animal</label><input id="nnAnimal" value="${esc(n.animalId||'')}"></div><div class="field"><label>Campagne</label><input id="nnCamp" value="${esc(n.campaign||state.campaign)}"></div><div class="field"><label>Contexte du résultat</label><select id="nnContext"><option value="Prophylaxie" ${!isOutOfProphy(n)&&!norm(n.resultContext).includes('introduction')&&!norm(n.resultContext).includes('clinique')?'selected':''}>Prophylaxie</option><option value="Hors prophylaxie" ${isOutOfProphy(n)?'selected':''}>Hors prophylaxie</option><option value="Introduction" ${norm(n.resultContext).includes('introduction')?'selected':''}>Introduction</option><option value="Clinique / diagnostic" ${norm(n.resultContext).includes('clinique')||norm(n.resultContext).includes('diagnostic')?'selected':''}>Clinique / diagnostic</option></select></div><div class="field"><label>Résultat sérologique</label><select id="nnRes"><option value="" ${!n.result?'selected':''}>Non réalisée / non concernée</option><option ${n.result==='Positif'?'selected':''}>Positif</option><option ${n.result==='Douteux'?'selected':''}>Douteux</option><option ${n.result==='Non négatif'?'selected':''}>Non négatif</option><option ${n.result==='Hémolysé'?'selected':''}>Hémolysé</option></select></div><div class="field"><label>Statut du bovin</label><select id="nnAnimalStatus"><option value="Non négatif" ${!isForcedNegativeNonNegative(n)?'selected':''}>Non négatif</option><option value="Forcé négatif" ${isForcedNegativeNonNegative(n)?'selected':''}>Forcé négatif / clôturé</option></select><small class="help">Forcé négatif : conserve l’historique mais sort le bovin des compteurs et du suivi ouvert.</small></div><div class="field"><label>Mère déjà connue non négative ?</label><select id="nnMotherKnown"><option value="">Inconnu / automatique</option><option value="Oui" ${(n.motherKnownNonNegative||n.motherKnownPositive)==='Oui'?'selected':''}>Oui</option><option value="Non" ${(n.motherKnownNonNegative||n.motherKnownPositive)==='Non'?'selected':''}>Non</option></select></div><div class="field"><label>PCR fèces</label><select id="nnPcr"><option value="" ${!n.pcrResult?'selected':''}>Non faite / inconnue</option><option ${n.pcrResult==='Négative'?'selected':''}>Négative</option><option ${n.pcrResult==='Positive'?'selected':''}>Positive</option></select></div><div class="field"><label>Sérologie PS2</label><select id="nnPS2"><option value="">Non faite / inconnue</option><option ${n.repeatSerology==='Négative'?'selected':''}>Négative</option><option ${n.repeatSerology==='Douteuse'?'selected':''}>Douteuse</option><option ${n.repeatSerology==='Positive'?'selected':''}>Positive</option></select></div><div class="field"><label>Recontrôle / LR</label><select id="nnFollowup"><option value="">Non renseigné</option><option value="Recontrôle non fait / absent" ${n.followupStatus==='Recontrôle non fait / absent'?'selected':''}>Recontrôle non fait / absent</option><option value="Recontrôle effectué" ${n.followupStatus==='Recontrôle effectué'?'selected':''}>Recontrôle effectué</option><option value="Dossier transmis au LR" ${n.followupStatus==='Dossier transmis au LR'?'selected':''}>Dossier transmis au LR</option><option value="Conclusion LR reçue" ${n.followupStatus==='Conclusion LR reçue'?'selected':''}>Conclusion LR reçue</option></select></div><div class="field"><label>Conclusion LR / finale</label><select id="nnConclusion"><option value="">À conclure</option><option ${n.conclusion==='Présumé non infecté'?'selected':''}>Présumé non infecté</option><option ${n.conclusion==='Suspect'?'selected':''}>Suspect</option><option ${n.conclusion==='Infecté'?'selected':''}>Infecté</option><option ${n.conclusion==='Discordant - analyses génétiques'?'selected':''}>Discordant - analyses génétiques</option></select></div><div class="field"><label>Réforme</label><select id="nnReform"><option value="">À suivre</option><option ${n.reformStatus==='Réformé'?'selected':''}>Réformé</option><option ${n.reformStatus==='Non réformé'?'selected':''}>Non réformé</option></select></div><div class="field"><label>Présence</label><input value="${esc(effectiveAnimalData(n).presence)}" readonly><small class="help">Automatique : sans date de sortie = présent.</small></div><div class="field"><label>Date sortie</label><input id="nnExitDate" class="short-date" value="${esc(shortDateValue(n.exitDate||''))}" placeholder="JJMMAA"></div><div class="field"><label>Cause sortie</label><select id="nnExitCause"><option value=""></option>${['Élevage','Boucherie','Mort','Héritage','Autoconsommation'].map(x=>`<option ${n.exitCause===x?'selected':''}>${x}</option>`).join('')}</select></div><div class="field"><label>Date résultat / notification</label><input id="nnDate" class="short-date" value="${esc(shortDateValue(n.date||today()))}" placeholder="JJMMAA"></div><div class="field"><label>Cas du référentiel</label><select id="nnReferenceCase">${referenceCaseOptions(n.referenceCase||firstIntentionForHerd(n.ede||defaultEde,effectiveAnalysisForHerd(n.ede||defaultEde),{}).caseValue||'')}</select><small class="help">Liste normalisée pour éviter les libellés différents.</small></div><div class="field full"><label>Cas de gestion / décision</label><textarea id="nnDecision">${esc(n.managementDecision||n.decision||'')}</textarea></div><div class="field"><label>Contrôle N+1 requis ?</label><select id="nnN1"><option value=""></option><option ${n.controlN1==='Oui'?'selected':''}>Oui</option><option ${n.controlN1==='Non'?'selected':''}>Non</option></select></div><div class="field full"><label>Commentaire</label><textarea id="nnCom">${esc(n.comment||'')}</textarea></div></div>${old&&nonNegativeHistoryCampaigns(n).length?`<div class="info-box"><b>Historique non négatif :</b> ${esc(nonNegativeHistoryCampaigns(n).join(' · '))}</div>`:''}<div class="actions"><button class="primary" id="saveNN">Enregistrer</button>${old?'<button class="danger" id="deleteNN">Supprimer</button>':''}</div>`);$('#saveNN').onclick=async()=>{const ede=$('#nnEde').value.trim(),animalId=digits($('#nnAnimal').value);if(!ede||!animalId)return toast('EDE et animal obligatoires');const context=$('#nnContext').value,pcr=$('#nnPcr').value,serology=$('#nnRes').value;if(!old&&!serology&&!pcr)return toast('Renseigner au moins une sérologie ou une PCR pour créer un nouveau non négatif');const exitDate=readShortDate('#nnExitDate'),resultDate=readShortDate('#nnDate');if(exitDate===null||resultDate===null)return;const duplicate=!old?state.nonnegatives.find(x=>String(x.ede)===String(ede)&&String(x.animalId)===String(animalId)):null;if(duplicate){const yrs=nonNegativeHistoryCampaigns(duplicate);if(!confirm(`Ce bovin est déjà connu non négatif${yrs.length?` en ${yrs.join(', ')}`:''}.\n\nLa nouvelle campagne sera ajoutée à sa fiche existante et aucune nouvelle ligne ne sera créée.`))return;}const base=old||duplicate||n;const occurrence={campaign:$('#nnCamp').value,date:resultDate||n.date||'',result:serology,pcrResult:pcr,repeatSerology:$('#nnPS2').value,conclusion:$('#nnConclusion').value,referenceCase:$('#nnReferenceCase').value,context};const animalStatus=$('#nnAnimalStatus').value;const obj={...base,id:base.id||key($('#nnCamp').value,ede,animalId,resultDate||today()),campaign:$('#nnCamp').value,ede,animalId,resultContext:context,result:serology,motherKnownNonNegative:$('#nnMotherKnown').value,pcrResult:pcr,repeatSerology:$('#nnPS2').value,followupStatus:$('#nnFollowup').value,conclusion:$('#nnConclusion').value,reformStatus:$('#nnReform').value,presence:exitDate?'Sorti':'Présent',exitDate,exitCause:$('#nnExitCause').value,date:resultDate||n.date||'',referenceCase:$('#nnReferenceCase').value,managementDecision:$('#nnDecision').value.trim(),controlN1:$('#nnN1').value,comment:$('#nnCom').value,animalStatus,forcedNegative:animalStatus==='Forcé négatif',forcedNegativeAt:animalStatus==='Forcé négatif'?(base.forcedNegativeAt||new Date().toISOString()):'',nonNegativeHistory:mergeNonNegativeHistory(base,[occurrence])};if(isOutOfProphy(obj)&&obj.pcrResult==='Positive'&&!obj.conclusion)obj.conclusion='Infecté';await db.put('nonnegatives',obj);state.nonnegatives=await db.all('nonnegatives');await touchHerd(ede,duplicate?'Bovin déjà non négatif : nouvelle campagne ajoutée':'Non négatif mis à jour');closeModal();render();toast(duplicate?'Bovin déjà connu : historique complété sans créer de doublon':(isOutOfProphy(obj)&&obj.pcrResult==='Positive'?'PCR positive hors prophylaxie enregistrée · statut suspendu':'Non négatif enregistré'))};if(old&&$('#deleteNN'))$('#deleteNN').onclick=async()=>{if(!confirm('Supprimer ce non négatif ?'))return;await db.delete('nonnegatives',old.id);state.nonnegatives=await db.all('nonnegatives');closeModal();render()}};

const enhanceExtraViewUI_v179=enhanceExtraViewUI;
enhanceExtraViewUI=function(){
  enhanceExtraViewUI_v179();
  $$('.nn-status-inline').forEach(sel=>{
    sel.onclick=e=>e.stopPropagation();
    sel.onchange=async e=>{
      e.stopPropagation();
      if(!ensureWrite()){render();return;}
      const id=sel.dataset.nnStatusId,n=state.nonnegatives.find(x=>String(x.id)===String(id));if(!n)return;
      const forced=sel.value==='Forcé négatif';
      const obj={...n,animalStatus:sel.value,forcedNegative:forced,forcedNegativeAt:forced?(n.forcedNegativeAt||new Date().toISOString()):''};
      await db.put('nonnegatives',obj);state.nonnegatives=await db.all('nonnegatives');
      await touchHerd(obj.ede,forced?'Bovin non négatif forcé négatif / clôturé':'Bovin remis en statut non négatif');
      render();toast(forced?'Bovin forcé négatif : retiré des compteurs et du suivi ouvert':'Bovin remis en statut non négatif');
    };
  });
};
/* ===== fin v1.2.79 ===== */



async function migrateNewIntroReviewStateV1101(){
  if(state.meta?.newIntroReviewStateV1101)return;
  const updates=[];
  for(const i of state.introductions){
    // Toute introduction du lot de travail actif doit être explicitement contrôlée par l'utilisateur.
    // Avant v1.2.101, un originStatus renseigné par l'import pouvait la faire passer automatiquement en « Vérifié ».
    if(i?.introWorkBaselineV187===false && i?.introReviewedV194===undefined){
      updates.push({...i,introReviewedV194:false});
    }
  }
  if(updates.length){await db.bulkPut('introductions',updates);state.introductions=await db.all('introductions');}
  await setMeta('newIntroReviewStateV1101',{date:new Date().toISOString(),updated:updates.length});
}

async function repairCurrentCampaignProgrammingV199(){
  if(state.meta.currentCampaignProgrammingRepairV199)return;
  const current=String(state.campaign||'');
  const pair=campaignPair(current);
  if(!pair){await setMeta('currentCampaignProgrammingRepairV199',{doneAt:new Date().toISOString(),changed:0});return;}
  const previous=`${pair[0]-1}/${pair[1]-1}`;
  const campaignUpdates=[],herdUpdates=[];
  for(const h of state.herds||[]){
    if(norm(h.mode||'').includes('assain'))continue;
    const c=currentCampaignRecord(h.ede,current)||{};
    if(!c.id)continue;
    const prev=currentCampaignRecord(h.ede,previous)||{};
    const start=campaignStartSituation(h,c);
    let desired='';
    // La programmation explicitement enregistrée en N-1 (prophyNext) est prioritaire.
    if(prev.prophyNext)desired=screeningCategoryValue(prev.prophyNext);
    if(!desired||desired==='À préciser')desired=nextScreeningFromEndQualification(start.agds,start.sigal,start.status);
    if(!desired||desired==='À préciser')continue;
    const actual=screeningCategoryValue(c.screeningPlanned||h.currentCampaignScreening||'');
    const autoCreated=norm(c.comment||'').includes('cree automatiquement lors de la bascule')||norm(c.comment||'').includes('créé automatiquement lors de la bascule');
    // On corrige les lignes créées automatiquement et les anciennes inversions 0N/0I.
    const inversion=(desired==='24-72 mois'&&actual==='Année intermédiaire')||(desired==='Année intermédiaire'&&actual==='24-72 mois');
    if(autoCreated||inversion){
      if(actual!==desired)campaignUpdates.push({...c,screeningPlanned:desired,intermediateYear:desired==='Année intermédiaire'?true:false});
      if(screeningCategoryValue(h.currentCampaignScreening||'')!==desired)herdUpdates.push({...h,currentCampaignScreening:desired,lastUpdatedAt:h.lastUpdatedAt||new Date().toISOString(),lastUpdatedReason:h.lastUpdatedReason||'Correction programmation campagne v1.2.99'});
    }
  }
  if(campaignUpdates.length)await db.bulkPut('campaigns',campaignUpdates);
  if(herdUpdates.length)await db.bulkPut('herds',herdUpdates);
  await setMeta('currentCampaignProgrammingRepairV199',{doneAt:new Date().toISOString(),changedCampaigns:campaignUpdates.length,changedHerds:herdUpdates.length});
  if(campaignUpdates.length||herdUpdates.length)await loadState();
}

async function init(){await db.open();await loadState();await restoreAuth();await repairLegacyHistoryCounts();if(!state.meta.campaignUserSet&&state.campaign!=='2025/2026'){state.campaign='2025/2026';await setMeta('currentCampaign',state.campaign)}if(state.herds.length<190||state.campaigns.length<1900){try{await restoreBundledHistory({silent:true});await loadState();await repairLegacyHistoryCounts()}catch(e){console.warn('Historique initial non chargé automatiquement',e)}}else if(state.meta.bundledHistoryLoaded!==APP_VERSION){await setMeta('bundledHistoryLoaded',APP_VERSION)}await applyV157DataUpdate();await applyV158DataUpdate();await initReferenceDirectories();await applyEnd2526QualificationFix();await applyV173Campaign2526Migration();await migrateNextScreeningCoherenceV174();await migrateNextScreeningCoherenceV176();await migrateNonNegativeRegistryV179();await migrateIntroFollowupV186();await migrateIntroWorkQueueV187();await migrateNewIntroReviewStateV1101();await migrateHistoricalSexV196();await repairHerdModeConsistency();await repairCurrentCampaignProgrammingV199();await markExistingTrackingHandledByDefault();await baselineExistingMotherDescendanceAlerts();await baselineExistingAgdsClosureAlerts();populateCampaignSelector();$('#globalCampaign').onchange=async e=>{await changeActiveCampaign(e.target.value)};$('#btnBackup').onclick=makeBackup;const installBtn=$('#btnInstall');if(installBtn){installBtn.onclick=installApp;if(isStandaloneMode()){installBtn.textContent='Appli installée';installBtn.disabled=true;}}$$('.nav-btn').forEach(b=>b.onclick=()=>{state.view=b.dataset.view;render()});if('serviceWorker'in navigator){navigator.serviceWorker.register('/paratub-gds-32-65/sw.js',{scope:'/paratub-gds-32-65/',updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});}render()}
init().catch(e=>{$('#app').innerHTML=`<div class="error">Erreur au démarrage : ${esc(e.message)}</div>`;console.error(e)});

/* v1.2.56 : branchements remboursement + exports + actions vues fiabilisés */

/* ===== v1.2.77 — qualification visible dans Programmation N+1 et exports ===== */
function programmingQualificationInfo(ede){
  const h=herdByEde(ede)||{};
  const c=currentCampaignRecord(ede)||{};
  const end=campaignEndSituation(h,c)||{};
  const agds=String(end.agds||'').trim();
  const sigal=String(end.sigal||'').trim();
  const status=String(end.status||'').trim();
  return{
    agds,
    sigal,
    status,
    agdsDisplay:agds?qualFull(agds,'agds'):'À renseigner',
    sigalDisplay:sigal?qualFull(sigal,'sigal'):'À renseigner'
  };
}

programmingDetailedRows=function(rows=filteredProgrammingRows()){
  return rows.map(r=>{
    const q=programmingQualificationInfo(r.ede);
    return{
      'Département':r.dept,
      'EDE':r.ede,
      'Éleveur':r.name,
      'Cabinet vétérinaire':r.vetCabinet,
      'Mode':r.mode,
      'Qualification AGDS fin N / début N+1':q.agdsDisplay,
      'Qualification SIGAL fin N / début N+1':q.sigalDisplay,
      'Statut retenu pour N+1':q.status||'',
      'Campagne préparée':nextCampaign(),
      'Catégorie prévue':r.category,
      'Date anniversaire retenue':fmtDate(r.anniversaryDate),
      'Source date':r.anniversarySource,
      'Dernière prophy / intervention':fmtDate(r.lastProphyDate),
      'Bovins >24 mois à la date':r.gt24Count,
      'Bovins 24-72 mois à la date':r.r2472Count,
      'Bovins estimés dans la catégorie prévue':r.plannedCount,
      '>40 dans la catégorie prévue':r.plannedCount>40?'Oui':'Non',
      'Source programmation':r.source
    };
  });
};

programmingTableHTML=function(rows){
  if(!rows.length)return'<div class="empty">Aucun cheptel dans cette catégorie.</div>';
  return `<div class="table-wrap"><table class="programming-table"><thead><tr><th>Dépt</th><th>EDE</th><th>Éleveur</th><th>Cabinet vétérinaire</th><th>Mode</th><th>Qualification retenue N+1</th><th>Catégorie prévue</th><th>Date anniversaire retenue</th><th>&gt;24 mois</th><th>24-72 mois</th><th>À dépister</th><th>&gt;40 ?</th><th>Source</th><th></th></tr></thead><tbody>${rows.map(r=>{const q=programmingQualificationInfo(r.ede);return `<tr class="${r.plannedCount>40?'programming-over40':''}" data-herd="${esc(r.ede)}"><td>${esc(r.dept)}</td><td><button type="button" class="link-button programming-open" data-ede="${esc(r.ede)}"><strong>${esc(r.ede)}</strong></button></td><td><button type="button" class="link-button programming-open" data-ede="${esc(r.ede)}">${esc(r.name)}</button></td><td>${esc(r.vetCabinet||'Non renseigné')}</td><td>${badgeMode(r.mode)}</td><td><strong>${esc(q.agdsDisplay)}</strong>${q.sigal?`<br><small>SIGAL : ${esc(q.sigalDisplay)}</small>`:''}${q.status?`<br><small>Statut : ${esc(q.status)}</small>`:''}</td><td><strong>${esc(r.category)}</strong><br><small>${esc(r.programming)}</small></td><td data-sort-value="${esc(r.anniversaryDate)}"><strong>${fmtDate(r.anniversaryDate)}</strong><br><small>${esc(r.anniversarySource||'')}</small></td><td><strong>${r.gt24Count}</strong></td><td><strong>${r.r2472Count}</strong></td><td><strong>${r.plannedCount}</strong></td><td>${r.plannedCount>40?`<span class="over40-badge">Oui · ${r.plannedCount}</span>`:'Non'}</td><td>${esc(r.source)}</td><td><button class="mini-btn programming-edit" data-ede="${esc(r.ede)}">Modifier</button></td></tr>`}).join('')}</tbody></table></div>`;
};

filteredProgrammingRows=function(){
  const dept=$('#progDept')?.value||'',cat=$('#progCat')?.value||'',mode=$('#progMode')?.value||'',vet=$('#progVet')?.value||'',qtxt=norm($('#progQ')?.value||'');
  return nextProgrammingRows().filter(r=>{
    const q=programmingQualificationInfo(r.ede);
    return (!dept||String(r.dept)===dept)&&(!cat||r.category===cat)&&(!mode||norm(r.mode).includes(norm(mode)))&&(!vet||r.vetCabinet===vet)&&(!qtxt||norm([r.ede,r.name,r.currentStatus,r.programming,r.vetCabinet,q.agdsDisplay,q.sigalDisplay,q.status].join(' ')).includes(qtxt));
  });
};
/* ===== fin v1.2.77 ===== */


/* ===== v1.2.79 — croisement SIGAL résultats sur intervention / AGDS analyses PTB ===== */
function sigalInterventionImportData(){
  const x=state.meta.sigalProphyInterventionsV178;
  return x&&typeof x==='object'?x:{campaign:'',importedAt:'',sourceFile:'',rows:[]};
}
function extractEdeFromSigalRow(r){
  for(const v of Object.values(r||{})){
    const s=String(v??'');
    let m=s.match(/(?:^|\b)EDE\s*[-: ]\s*(\d{8})(?:\b|$)/i);
    if(m)return m[1];
  }
  return '';
}
async function importSigalInterventions(file){
  const rows=await rowsFromAnyFile(file),clean=[],seen=new Set();
  for(const r of rows){
    const ede=extractEdeFromSigalRow(r);if(!ede)continue;
    const keyv=[ede,String(r.ACTT_CDN||''),String(r.FICR_NOM||'')].join('|');if(seen.has(keyv))continue;seen.add(keyv);
    clean.push({
      ede,
      site:String(r.RLAB_SITE_LBS||''),
      activityId:String(r.ACTT_CDN||''),
      sampler:String(r.LIBELLE_PRELEVEUR||''),
      samplerId:String(r.IDENTIFIANT_PRELEVEUR||''),
      lab:String(r.RLAB_EME_LBS||''),
      interpretation:String(r.INTERPRETATION_LABO||r.AVE_ECHT||''),
      sourceRef:String(r.FICR_NOM||'')
    });
  }
  if(!clean.length)throw new Error('Aucun n° EDE détecté dans le fichier SIGAL. Le n° doit être présent dans un champ sous la forme EDE-XXXXXXXX.');
  await setMeta('sigalProphyInterventionsV178',{campaign:state.campaign,importedAt:new Date().toISOString(),sourceFile:file.name,rows:clean});
  return clean;
}
function hasPtbAnalysisKnownForCampaign(ede,campaign=state.campaign){
  if(state.analysisLots.some(a=>String(a.ede)===String(ede)&&String(a.campaign)===String(campaign)))return true;
  const c=state.campaigns.find(x=>String(x.ede)===String(ede)&&String(x.campaign)===String(campaign));
  return !!(c&&(num(c.tested)>0||num(c.positive)>0||num(c.doubtful)>0||num(c.hemolyzed)>0||num(c.uninterpretable)>0));
}
function sigalInterventionForEde(ede){
  const d=sigalInterventionImportData();if(String(d.campaign)!==String(state.campaign))return [];
  return (d.rows||[]).filter(x=>String(x.ede)===String(ede));
}
function campaignEndSituationResolvedForSigalCheck(ede){
  const h=herdByEde(ede)||{},c=state.campaigns.find(x=>String(x.ede)===String(ede)&&String(x.campaign)===String(state.campaign))||{};
  try{
    if(typeof campaignEndSituation==='function'){
      const end=campaignEndSituation(h,c),start=typeof campaignStartSituation==='function'?campaignStartSituation(h,c):{};
      if(end?.validatedAt)return true;
      if(end?.agds&&start?.agds&&norm(end.agds)!==norm(start.agds))return true;
      if(end?.status&&start?.status&&norm(end.status)!==norm(start.status))return true;
    }
  }catch(e){}
  return false;
}
function sigalInterventionCrossChecks(){
  const d=sigalInterventionImportData();if(String(d.campaign)!==String(state.campaign)||!(d.rows||[]).length)return [];
  const eds=[...new Set((d.rows||[]).map(x=>String(x.ede)).filter(Boolean))],out=[];
  for(const ede of eds){
    const h=herdByEde(ede);if(!h||!isEngagedHerd(h))continue;
    if(hasPtbAnalysisKnownForCampaign(ede,state.campaign))continue;
    if(campaignEndSituationResolvedForSigalCheck(ede))continue;
    const c=state.campaigns.find(x=>String(x.ede)===ede&&String(x.campaign)===String(state.campaign))||{ede,campaign:state.campaign,mode:h.mode};
    const intermediate=isIntermediateCampaign(c,h),rr=sigalInterventionForEde(ede);
    out.push({ede,herd:h,campaign:state.campaign,intermediate,rows:rr,
      label:intermediate?'Prophylaxie réalisée · année intermédiaire à vérifier':'Prophylaxie réalisée · analyse PTB absente d’AGDS',
      detail:intermediate
        ?'SIGAL confirme que la prophylaxie générale a été réalisée. Aucun résultat PTB n’est attendu si l’année intermédiaire est correcte : vérifier le dossier puis renseigner la qualification de fin de campagne.'
        :'SIGAL confirme que la prophylaxie générale a été réalisée, mais aucune prophylaxie PTB n’est retrouvée dans l’import AGDS « Contrôle prophylaxie PTB ». Vérifier si la PTB n’a pas été faite volontairement, a été oubliée, ou si le résultat ne remonte pas dans AGDS.'
    });
  }
  return out;
}
function sigalCrossCheckForEde(ede){return sigalInterventionCrossChecks().find(x=>String(x.ede)===String(ede))||null}

const handleImport_v177_sigal=handleImport;
handleImport=async function(type,file){
  if(type!=='sigalInterventions')return handleImport_v177_sigal(type,file);
  if(!ensureWrite())return;
  try{toast(`Import SIGAL de ${file.name}…`);const rows=await importSigalInterventions(file);render();toast(`${rows.length} ligne(s) SIGAL importée(s) · croisement AGDS recalculé`)}catch(e){console.error(e);toast('Erreur import SIGAL : '+e.message)}
};

const importsView_v177_sigal=views.imports;
views.imports=function(){
  const base=importsView_v177_sigal();
  const d=sigalInterventionImportData(),info=(String(d.campaign)===String(state.campaign)&&d.rows?.length)?`<p class="help"><b>Dernier import :</b> ${esc(d.sourceFile||'')} · ${(d.rows||[]).length} ligne(s) · campagne ${esc(d.campaign)}.</p>`:'';
  return base+`<div class="card"><h3>SIGAL — résultats sur intervention de prophylaxie</h3><p class="help">Cet export sert de <b>preuve que la prophylaxie générale a été réalisée</b>. Paratu extrait automatiquement le n° EDE même lorsqu’il est au milieu du libellé (ex. « EDE-65337009-Production bovine »), puis croise ces cheptels avec l’import AGDS <b>Contrôle prophylaxie PTB</b>.</p>${importCard('sigalInterventions','SIGAL — résultats sur intervention','Permet de distinguer une année intermédiaire normale d’une prophylaxie réalisée pour laquelle la PTB attendue est absente ou ne remonte pas dans AGDS.','.xlsx,.xls,.csv')}${info}</div>`;
};

const campaignAction_v177_sigal=campaignAction;
campaignAction=function(c){
  const base=campaignAction_v177_sigal(c),x=sigalCrossCheckForEde(c?.ede);
  if(!x)return base;
  if(['positive','todo','inconsistent','tracking'].includes(base.key))return base;
  return {key:'todo',label:x.intermediate?'Prophy SIGAL faite · vérifier qualification':'Prophy SIGAL faite · PTB absente AGDS',detail:x.detail,cls:'action-warn'};
};

const priorityList_v177_sigal=priorityList;
priorityList=function(){
  const xs=sigalInterventionCrossChecks();
  const extra=xs.length?`<div class="priority-list">${xs.map(x=>`<div class="priority-item"><div class="priority-bar"></div><div class="priority-body"><div class="priority-title"><span>${esc(x.herd?.name||x.ede)}</span><span class="badge ${x.intermediate?'':'red'}">${esc(x.intermediate?'Prophy faite · année intermédiaire':'PTB absente AGDS')}</span></div><div class="priority-meta">EDE ${esc(x.ede)} · prophylaxie générale retrouvée dans SIGAL · aucun résultat PTB retrouvé dans AGDS pour ${esc(state.campaign)}</div><div class="mini">${esc(x.detail)}</div></div><div class="priority-action"><button class="primary" data-herd="${esc(x.ede)}">Ouvrir</button></div></div>`).join('')}</div>`:'';
  const base=priorityList_v177_sigal();
  if(xs.length&&base.includes('Aucun dossier nécessitant un traitement'))return extra;
  return extra+base;
};

views.todo=function(){
  const all=campaignEffectiveRows().map(c=>c.analysis).filter(Boolean),oopEdes=new Set(state.herds.filter(h=>activeOutOfProphyPositive(h.ede,state.campaign)).map(h=>String(h.ede))),importOpen=new Set(all.filter(x=>!x.isHistorical&&x.status!=='TRAITÉ').map(x=>String(x.ede))),sigalOpen=new Set(sigalInterventionCrossChecks().map(x=>String(x.ede))),pos=new Set([...all.filter(x=>!x.isHistorical&&x.positive>0&&x.status!=='TRAITÉ').map(x=>String(x.ede)),...oopEdes]).size,todo=new Set([...importOpen,...oopEdes,...sigalOpen]).size,treated=all.filter(x=>x.isHistorical||x.status==='TRAITÉ').length;const histOnly=all.filter(x=>x.isHistorical).length;
  return pageHead('À traiter',`Priorités - campagne ${esc(state.campaign)}`,`<button class="primary" data-go="imports">Importer des résultats</button>`)+`<div class="grid kpi-grid">${kpi('Résultats reçus',all.length,`${engagedHerds().length} engagés`)}${kpi('À traiter',todo,'dossiers ouverts')}${kpi('Positifs à traiter',pos,'résultats importés non clôturés')}${kpi('Traités / clôturés',treated,'validés ou repris de l’historique')}</div>${sigalOpen.size?`<div class="card"><div class="help"><b>Croisement SIGAL / AGDS :</b> ${sigalOpen.size} cheptel(s) ont une prophylaxie générale retrouvée dans SIGAL mais pas de prophylaxie PTB retrouvée dans le contrôle AGDS. Les années intermédiaires sont signalées comme simple vérification de qualification ; les autres nécessitent de vérifier pourquoi la PTB est absente ou ne remonte pas.</div></div>`:''}${histOnly&&state.analysisLots.filter(x=>x.campaign===state.campaign).length===0?`<div class="card"><div class="help"><b>Information :</b> ${histOnly} résultat(s) sont actuellement lus depuis l’historique de campagne. Ils sont considérés comme déjà clôturés et ne rouvrent pas la file de traitement.</div></div>`:''}${motherDescendanceAlertsHTML()}<div class="card"><h2>File de traitement</h2><p class="help">Les résultats PTB à valider et les contrôles issus du croisement SIGAL / AGDS apparaissent ici.</p>${priorityList()}</div>`;
};

const memoViewHTML_v177_sigal=memoViewHTML;
memoViewHTML=function(){
  let html=memoViewHTML_v177_sigal();
  html=html.replace('<div class="card memo-card"><h2>3. Résultats de prophylaxie</h2><ol><li>Dans AGDS, réaliser un export <b>« analyses exploitation »</b>, puis l\'importer dans Paratu. Saisir manuellement uniquement les analyses qui ne remontent pas dans cet export.</li>',`<div class="card memo-card"><h2>3. Résultats de prophylaxie</h2><ol><li>Depuis <b>SIGAL</b>, exporter les <b>« résultats sur intervention »</b> de prophylaxie et les importer dans Paratu : ce fichier permet de savoir quels cheptels ont réellement réalisé leur prophylaxie générale.</li><li>Dans <b>AGDS</b>, réaliser ensuite l’export <b>« Contrôle prophylaxie PTB »</b> et l’importer dans <b>Imports → Contrôle prophylaxie PTB 32/65</b>. C’est la source principale de campagne. L’export <b>« analyses exploitation »</b> reste un complément allégé.</li><li>Si SIGAL indique une prophylaxie réalisée mais qu’aucune PTB n’est retrouvée dans AGDS : <b>en année intermédiaire</b>, vérifier simplement le cheptel et mettre à jour la qualification de fin de campagne ; <b>si un dépistage PTB était prévu</b>, vérifier attentivement si la PTB n’a pas été faite, a été volontairement omise ou si le résultat ne remonte pas dans AGDS.</li><li>Saisir manuellement uniquement les analyses PTB qui ne remontent pas dans l’export AGDS.</li>`);
  return html;
};
/* ===== fin v1.2.79 ===== */


/* ===== v1.2.81 — programmation par campagne choisie + groupes d'édition ===== */
function selectedProgrammingCampaign(){
  return String(state.programmingCampaign||state.campaign||'').trim();
}
function programmingCampaignOptions(){
  const set=new Set();
  for(const c of state.campaigns||[])if(/^\d{4}\/\d{4}$/.test(String(c.campaign||'')))set.add(String(c.campaign));
  for(const h of state.herds||[])for(const x of (Array.isArray(h.campaignSituationHistory)?h.campaignSituationHistory:[]))if(/^\d{4}\/\d{4}$/.test(String(x.campaign||'')))set.add(String(x.campaign));
  if(state.campaign)set.add(String(state.campaign));
  const nx=nextCampaign(state.campaign);if(nx)set.add(nx);
  return [...set].sort((a,b)=>String(a).localeCompare(String(b)));
}
function programmingOverridesByCampaign(){
  const x=state.meta.programmingOverridesByCampaignV180;
  return x&&typeof x==='object'?x:{};
}
function legacyProgrammingCampaign(){
  const roll=String(state.meta.lastCampaignRollover||'');
  if(roll.endsWith('->'+String(state.campaign||'')))return String(state.campaign||'');
  return nextCampaign(state.campaign);
}
function programmingOverrideForCampaign(ede,campaign=selectedProgrammingCampaign()){
  const all=programmingOverridesByCampaign(),o=all?.[campaign]?.[String(ede)];
  if(o&&typeof o==='object')return o;
  if(campaign===legacyProgrammingCampaign())return programmingOverride(ede)||{};
  return {};
}
async function saveProgrammingOverrideForCampaign(ede,campaign,obj){
  const all={...programmingOverridesByCampaign()},by={...(all[campaign]||{})};by[String(ede)]=obj;all[campaign]=by;await setMeta('programmingOverridesByCampaignV180',all);
}
async function resetProgrammingOverrideForCampaign(ede,campaign){
  const all={...programmingOverridesByCampaign()},by={...(all[campaign]||{})};delete by[String(ede)];all[campaign]=by;await setMeta('programmingOverridesByCampaignV180',all);
}
function campaignYearsForProgramming(campaign){
  const m=String(campaign||'').match(/^(\d{4})\/(\d{4})$/);return m?[Number(m[1]),Number(m[2])]:campaignYears(campaign);
}
function anniversaryForProgrammingCampaign(month,day,campaign){
  const [y1,y2]=campaignYearsForProgramming(campaign),year=month>=7?y1:y2,d=new Date(year,month-1,day);return isNaN(d)?'':d.toISOString().slice(0,10);
}
function defaultProgrammingAnniversaryForCampaign(h,campaign){
  if(!h)return'';const last=dateISO(h.prophyLastDate||'');
  if(last){const d=new Date(last+'T00:00:00'),[y1,y2]=campaignYearsForProgramming(campaign),y=d.getMonth()+1>=7?y1:y2,out=new Date(y,d.getMonth(),d.getDate());if(!isNaN(out))return out.toISOString().slice(0,10)}
  const def=dateISO(h.prophyAnniversaryDefault||'');if(def){const d=new Date(def+'T00:00:00');return anniversaryForProgrammingCampaign(d.getMonth()+1,d.getDate(),campaign)}
  const ys=campaignYearsForProgramming(campaign);return `${ys[1]}-01-01`;
}
function campaignStartForProgramming(h,campaign){
  const hist=(Array.isArray(h?.campaignSituationHistory)?h.campaignSituationHistory:[]).find(x=>String(x.campaign)===String(campaign));
  if(hist)return{agds:String(hist.startAgds||''),sigal:String(hist.startSigal||''),status:String(hist.startStatus||''),source:'Historique campagne'};
  if(String(h?.currentStatusCampaign||state.campaign)===String(campaign))return{agds:String(h?.campaignStartAgds||h?.qualificationAgds||h?.currentQualification||''),sigal:String(h?.campaignStartSigal||h?.qualificationSigalCurrent||''),status:String(h?.campaignStartStatus||''),source:'Début de campagne'};
  const c=currentCampaignRecord(h?.ede,campaign)||{};
  return{agds:String(c.qualificationAgds||c.currentQualification||''),sigal:String(c.qualificationSigal||c.qualificationNational||''),status:String(c.status||''),source:c.id?'Fiche campagne':'Non renseigné'};
}
function programmingQualificationForCampaign(ede,campaign=selectedProgrammingCampaign()){
  const h=herdByEde(ede)||{};
  if(campaign===nextCampaign(state.campaign)){
    const end=campaignEndSituation(h,currentCampaignRecord(ede,state.campaign)||{});
    if(end.agds||end.sigal||end.status)return{agds:end.agds||'',sigal:end.sigal||'',status:end.status||'',source:`Fin ${state.campaign}`};
  }
  return campaignStartForProgramming(h,campaign);
}
function programmingCategoryForCampaign(h,campaign=selectedProgrammingCampaign()){
  const o=programmingOverrideForCampaign(h.ede,campaign);if(o.category)return{category:screeningCategoryValue(o.category),text:o.category,source:'Modification manuelle'};
  const c=currentCampaignRecord(h.ede,campaign)||{};
  let explicit='';
  if(campaign===String(state.campaign))explicit=h.currentCampaignScreening||c.screeningPlanned||c.populationPlanned||'';
  else if(campaign===nextCampaign(state.campaign))explicit=h.nextScreeningOverride||c.screeningPlanned||'';
  else explicit=c.screeningPlanned||c.populationPlanned||'';
  let cat=screeningCategoryValue(explicit);
  if(cat!=='À préciser')return{category:cat,text:explicit||cat,source:'Programmation enregistrée'};
  const q=programmingQualificationForCampaign(h.ede,campaign),auto=nextScreeningFromEndQualification(q.agds,q.sigal,q.status);
  if(auto&&auto!=='À préciser')return{category:auto,text:auto,source:`Calcul depuis qualification ${campaign}`};
  if(isAssainissement(h))return{category:'>24 mois',text:'>24 mois',source:'Règle Assainissement'};
  return{category:'À vérifier',text:'Programmation non renseignée',source:'À compléter'};
}
function programmingCountSetForCampaign(ede,refDate,campaign=selectedProgrammingCampaign()){
  const ref=dateISO(refDate)||defaultProgrammingAnniversaryForCampaign(herdByEde(ede)||{},campaign);let gt24=0,r2472=0,total=0;
  for(const a of state.animals.filter(x=>String(x.ede)===String(ede))){if(a.exitDate&&String(a.exitDate).slice(0,10)<ref)continue;const m=monthsOldAt(a.birthDate,ref);if(m==null)continue;total++;if(m>=24)gt24++;if(m>=24&&m<=72)r2472++;}
  const o=programmingOverrideForCampaign(ede,campaign);if(o.gt24Count!==undefined&&o.gt24Count!==''&&Number.isFinite(Number(o.gt24Count)))gt24=Number(o.gt24Count);if(o.r2472Count!==undefined&&o.r2472Count!==''&&Number.isFinite(Number(o.r2472Count)))r2472=Number(o.r2472Count);
  return{gt24,r2472,total};
}
function programmingInfoForCampaign(h,campaign=selectedProgrammingCampaign()){
  const o=programmingOverrideForCampaign(h.ede,campaign),pc=programmingCategoryForCampaign(h,campaign),ann=dateISO(o.anniversaryDate)||defaultProgrammingAnniversaryForCampaign(h,campaign),counts=programmingCountSetForCampaign(h.ede,ann,campaign),q=programmingQualificationForCampaign(h.ede,campaign);
  const planned=pc.category==='Année intermédiaire'?0:pc.category==='24-72 mois'?counts.r2472:pc.category==='>24 mois'?counts.gt24:0;
  const joined=norm([q.agds,q.sigal,q.status].join(' ')),mode=(norm(q.agds)==='po'||norm(q.agds).startsWith('po -')||joined.includes('plan de maitr'))?'Assainissement':(h.mode||'');
  return{ede:String(h.ede),dept:h.dept,name:h.name||'',mode,currentStatus:q.status||qualFull(q.agds,'agds')||'',qualificationAgds:q.agds||'',qualificationSigal:q.sigal||'',qualificationSource:q.source||'',category:pc.category,programming:pc.text||pc.category,source:o.category||o.anniversaryDate||o.gt24Count!==undefined||o.r2472Count!==undefined?'Modification manuelle':pc.source,anniversaryDate:ann,anniversarySource:o.anniversaryDate?'Date modifiée manuellement':(h.prophyDateSource||'Date anniversaire de prophylaxie'),lastProphyDate:h.prophyLastDate||'',gt24Count:counts.gt24,r2472Count:counts.r2472,plannedCount:planned,vetCabinet:h.vetCabinet||h.vet||'',campaign};
}
nextProgrammingRows=function(){const camp=selectedProgrammingCampaign();return engagedHerds().map(h=>programmingInfoForCampaign(h,camp)).sort((a,b)=>Number(a.dept)-Number(b.dept)||a.category.localeCompare(b.category)||a.name.localeCompare(b.name))};
function programmingGroupMatches(r,g){
  if(!g)return true;if(g==='gt24_over40')return r.category==='>24 mois'&&r.plannedCount>40;if(g==='gt24_under40')return r.category==='>24 mois'&&r.plannedCount<=40;if(g==='2472_over40')return r.category==='24-72 mois'&&r.plannedCount>40;if(g==='2472_under40')return r.category==='24-72 mois'&&r.plannedCount<=40;if(g==='intermediate')return r.category==='Année intermédiaire';if(g==='check')return r.category==='À vérifier';return true;
}
filteredProgrammingRows=function(){
  const dept=$('#progDept')?.value||'',group=$('#progGroup')?.value||'',mode=$('#progMode')?.value||'',vet=$('#progVet')?.value||'',qtxt=norm($('#progQ')?.value||'');
  return nextProgrammingRows().filter(r=>(!dept||String(r.dept)===dept)&&programmingGroupMatches(r,group)&&(!mode||norm(r.mode).includes(norm(mode)))&&(!vet||r.vetCabinet===vet)&&(!qtxt||norm([r.ede,r.name,r.currentStatus,r.programming,r.vetCabinet,r.qualificationAgds,r.qualificationSigal].join(' ')).includes(qtxt)));
};
programmingDetailedRows=function(rows=filteredProgrammingRows()){
  const camp=selectedProgrammingCampaign();return rows.map(r=>({'Département':r.dept,'EDE':r.ede,'Éleveur':r.name,'Cabinet vétérinaire':r.vetCabinet,'Mode':r.mode,'Campagne':camp,'Qualification AGDS':r.qualificationAgds?qualFull(r.qualificationAgds,'agds'):'À renseigner','Qualification SIGAL':r.qualificationSigal?qualFull(r.qualificationSigal,'sigal'):'À renseigner','Statut':r.currentStatus||'','Catégorie prévue':r.category,'Date anniversaire retenue':fmtDate(r.anniversaryDate),'Source date':r.anniversarySource,'Dernière prophy / intervention':fmtDate(r.lastProphyDate),'Bovins >24 mois à la date':r.gt24Count,'Bovins 24-72 mois à la date':r.r2472Count,'Bovins estimés dans la catégorie prévue':r.plannedCount,'>40 dans la catégorie prévue':r.plannedCount>40?'Oui':'Non','Source programmation':r.source}));
};
programmingTableHTML=function(rows){
  if(!rows.length)return'<div class="empty">Aucun cheptel dans cette sélection.</div>';
  return `<div class="table-wrap"><table class="programming-table"><thead><tr><th>Dépt</th><th>EDE</th><th>Éleveur</th><th>Cabinet vétérinaire</th><th>Mode</th><th>Qualification campagne</th><th>Catégorie prévue</th><th>Date anniversaire retenue</th><th>&gt;24 mois</th><th>24-72 mois</th><th>À dépister</th><th>&gt;40 ?</th><th>Source</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr class="${r.plannedCount>40?'programming-over40':''}" data-herd="${esc(r.ede)}"><td>${esc(r.dept)}</td><td><button type="button" class="link-button programming-open" data-ede="${esc(r.ede)}"><strong>${esc(r.ede)}</strong></button></td><td><button type="button" class="link-button programming-open" data-ede="${esc(r.ede)}">${esc(r.name)}</button></td><td>${esc(r.vetCabinet||'Non renseigné')}</td><td>${badgeMode(r.mode)}</td><td><strong>${esc(r.qualificationAgds?qualFull(r.qualificationAgds,'agds'):'À renseigner')}</strong>${r.qualificationSigal?`<br><small>SIGAL : ${esc(qualFull(r.qualificationSigal,'sigal'))}</small>`:''}${r.currentStatus?`<br><small>Statut : ${esc(r.currentStatus)}</small>`:''}</td><td><strong>${esc(r.category)}</strong><br><small>${esc(r.programming)}</small></td><td data-sort-value="${esc(r.anniversaryDate)}"><strong>${fmtDate(r.anniversaryDate)}</strong><br><small>${esc(r.anniversarySource||'')}</small></td><td><strong>${r.gt24Count}</strong></td><td><strong>${r.r2472Count}</strong></td><td><strong>${r.plannedCount}</strong></td><td>${r.plannedCount>40?`<span class="over40-badge">Oui · ${r.plannedCount}</span>`:'Non'}</td><td>${esc(r.source)}</td><td><button class="mini-btn programming-edit" data-ede="${esc(r.ede)}">Modifier</button></td></tr>`).join('')}</tbody></table></div>`;
};
programmingViewHTML=function(){
  const camp=selectedProgrammingCampaign(),opts=programmingCampaignOptions(),all=nextProgrammingRows(),rows=filteredProgrammingRows(),vets=[...new Set(all.map(r=>r.vetCabinet).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
  const counts={gt24o:all.filter(r=>r.category==='>24 mois'&&r.plannedCount>40).length,gt24u:all.filter(r=>r.category==='>24 mois'&&r.plannedCount<=40).length,r2472o:all.filter(r=>r.category==='24-72 mois'&&r.plannedCount>40).length,r2472u:all.filter(r=>r.category==='24-72 mois'&&r.plannedCount<=40).length,inter:all.filter(r=>r.category==='Année intermédiaire').length};
  return pageHead('Programmation',`Estimation pour la campagne ${esc(camp)} à la date anniversaire habituelle de prophylaxie`)+`<div class="card"><div class="form-grid"><div class="field"><label>Campagne à programmer / consulter</label><select id="progCampaign">${opts.map(c=>`<option value="${esc(c)}" ${c===camp?'selected':''}>${esc(c)}${c===state.campaign?' — campagne active':''}</option>`).join('')}</select><small class="help">Ce choix est indépendant de la campagne active de l’application.</small></div></div><div class="stat-line"><span class="stat-pill"><b>${counts.gt24o}</b> &gt;24 · &gt;40</span><span class="stat-pill"><b>${counts.gt24u}</b> &gt;24 · ≤40</span><span class="stat-pill"><b>${counts.r2472o}</b> 24-72 · &gt;40</span><span class="stat-pill"><b>${counts.r2472u}</b> 24-72 · ≤40</span><span class="stat-pill"><b>${counts.inter}</b> intermédiaires</span></div></div><div class="card"><div class="toolbar"><input id="progQ" type="search" placeholder="EDE, éleveur, cabinet, qualification…"><select id="progDept"><option value="">32 + 65</option><option value="32">32</option><option value="65">65</option></select><select id="progMode"><option value="">Garantie + Assainissement</option><option>Garantie</option><option>Assainissement</option></select><select id="progGroup"><option value="">Tous les groupes</option><option value="gt24_over40">&gt;24 mois — &gt;40 bovins</option><option value="gt24_under40">&gt;24 mois — ≤40 bovins</option><option value="2472_over40">24-72 mois — &gt;40 bovins</option><option value="2472_under40">24-72 mois — ≤40 bovins</option><option value="intermediate">Année intermédiaire</option><option value="check">À vérifier</option></select><select id="progVet"><option value="">Tous les cabinets</option>${vets.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select></div><p class="help">Choisis d’abord la campagne, puis le groupe d’édition. Les exports Excel/CSV complets reprennent exactement la sélection affichée ; le CSV N° cheptel reste à une seule colonne.</p><div id="programmingTable">${programmingTableHTML(rows)}</div></div>`;
};
openProgrammingEdit=function(ede){
  if(!ensureWrite())return;const camp=selectedProgrammingCampaign(),h=herdByEde(ede)||{},r=programmingInfoForCampaign(h,camp),o=programmingOverrideForCampaign(ede,camp);
  openModal(`<h2>Modifier la programmation ${esc(camp)} — ${esc(ede)}</h2><p class="help">${esc(h.name||'')} · ${esc(h.vetCabinet||h.vet||'Cabinet non renseigné')}</p><div class="form-grid"><div class="field"><label>Catégorie prévue</label><select id="peCategory"><option ${r.category==='>24 mois'?'selected':''}>&gt;24 mois</option><option ${r.category==='24-72 mois'?'selected':''}>24-72 mois</option><option ${r.category==='Année intermédiaire'?'selected':''}>Année intermédiaire</option><option ${r.category==='À vérifier'?'selected':''}>À vérifier</option></select></div><div class="field"><label>Date anniversaire retenue</label><input id="peDate" class="short-date" value="${esc(fmtDate(r.anniversaryDate))}"><small>${esc(r.anniversarySource||'')}</small></div><div class="field"><label>Effectif &gt;24 mois</label><input id="peGt24" type="number" min="0" value="${r.gt24Count}"></div><div class="field"><label>Effectif 24-72 mois</label><input id="pe2472" type="number" min="0" value="${r.r2472Count}"></div></div><div class="actions"><button class="ghost" id="peRecalc">Recalculer les effectifs à cette date</button><button class="primary" id="peSave">Enregistrer</button><button class="ghost" id="peReset">Revenir au calcul automatique</button></div>`);
  bindShortDateInputs($('#modalBody'));$('#peRecalc').onclick=()=>{const d=dateISO($('#peDate').value);if(!d)return toast('Date invalide');const c=(()=>{let gt24=0,r2472=0;for(const a of state.animals.filter(x=>String(x.ede)===String(ede))){if(a.exitDate&&String(a.exitDate).slice(0,10)<d)continue;const m=monthsOldAt(a.birthDate,d);if(m==null)continue;if(m>=24)gt24++;if(m>=24&&m<=72)r2472++;}return{gt24,r2472}})();$('#peGt24').value=c.gt24;$('#pe2472').value=c.r2472;};
  $('#peSave').onclick=async()=>{const d=readShortDate($('#peDate'),{required:true,label:'Date anniversaire'});if(d===null)return;await saveProgrammingOverrideForCampaign(ede,camp,{category:$('#peCategory').value,anniversaryDate:d,gt24Count:num($('#peGt24').value),r2472Count:num($('#pe2472').value),updatedAt:new Date().toISOString()});closeModal();render();toast(`Programmation ${camp} mise à jour`)};
  $('#peReset').onclick=async()=>{await resetProgrammingOverrideForCampaign(ede,camp);closeModal();render();toast(`Calcul automatique ${camp} rétabli`)};
};
exportProgrammingExcel=function(){const camp=selectedProgrammingCampaign(),rows=programmingDetailedRows();if(!window.XLSX)return toast('Bibliothèque Excel indisponible.');const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows.length?rows:[{Info:'Aucune ligne selon les filtres'}]);XLSX.utils.book_append_sheet(wb,ws,'PROGRAMMATION');XLSX.writeFile(wb,`PTB_Programmation_${camp.replace('/','-')}.xlsx`);toast('Excel complet de programmation créé')};
exportProgrammingCsvFull=function(){const camp=selectedProgrammingCampaign(),rows=programmingDetailedRows(),headers=Object.keys(rows[0]||{EDE:''});download(`PTB_Programmation_${camp.replace('/','-')}.csv`,toCSV(rows,headers),'text/csv;charset=utf-8');toast('CSV complet créé')};
exportProgrammingEdeCsv=function(){const camp=selectedProgrammingCampaign(),rows=filteredProgrammingRows().map(r=>({'N° cheptel':String(r.ede||'')}));download(`PTB_Programmation_EDE_${camp.replace('/','-')}.csv`,toCSV(rows,['N° cheptel']),'text/csv;charset=utf-8');toast('CSV N° cheptel créé')};
exportOver40ByVetExcel=function(dept){
  if(!window.XLSX)return toast('Bibliothèque Excel indisponible.');const camp=selectedProgrammingCampaign(),rows=nextProgrammingRows().filter(r=>Number(r.dept)===Number(dept)&&r.plannedCount>40).sort((a,b)=>String(a.vetCabinet).localeCompare(String(b.vetCabinet),'fr')||String(a.name).localeCompare(String(b.name),'fr')),data=programmingDetailedRows(rows),wb=XLSX.utils.book_new(),used=new Set();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data.length?data:[{Info:'Aucun cheptel >40'}]),safeSheetName('RECAP',used));const groups=new Map();for(const r of rows){const v=r.vetCabinet||'Sans cabinet';if(!groups.has(v))groups.set(v,[]);groups.get(v).push(r)}for(const [vet,rr] of groups)XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(programmingDetailedRows(rr)),safeSheetName(vet,used));XLSX.writeFile(wb,`PTB_${dept}_${camp.replace('/','-')}_cheptels_plus40_par_cabinet_${today()}.xlsx`);toast(`${rows.length} cheptel(s) >40 exporté(s) pour le ${dept}`);
};
enhanceProgrammingUI=function(){
  if(state.view!=='programming')return;const table=$('#programmingTable');if(!table)return;
  if($('#progCampaign'))$('#progCampaign').onchange=e=>{state.programmingCampaign=e.target.value;render()};
  ['#progDept','#progMode','#progGroup','#progVet'].forEach(sel=>{if($(sel))$(sel).onchange=applyProgrammingFilters});if($('#progQ'))$('#progQ').oninput=applyProgrammingFilters;
  let panel=$('#programmingExtraTools');if(!panel){panel=document.createElement('div');panel.id='programmingExtraTools';panel.className='card programming-extra-tools';table.parentElement?.insertBefore(panel,table)}
  panel.innerHTML=`<div class="page-head"><div><h2>Exports de programmation — ${esc(selectedProgrammingCampaign())}</h2><p class="help">Choisis le département et l’un des 5 groupes d’édition dans les filtres ci-dessus, puis exporte. Excel et CSV complets respectent exactement la sélection.</p></div></div><div class="actions"><button class="primary" id="progExcelFull">Excel complet (sélection)</button><button class="ghost" id="progCsvFull">CSV complet (sélection)</button><button class="ghost" id="progCsvEde">CSV N° cheptel (sélection)</button><button class="ghost" id="progVet32">Excel &gt;40 par cabinet — 32</button><button class="ghost" id="progVet65">Excel &gt;40 par cabinet — 65</button></div>`;
  $('#progExcelFull').onclick=exportProgrammingExcel;$('#progCsvFull').onclick=exportProgrammingCsvFull;$('#progCsvEde').onclick=exportProgrammingEdeCsv;$('#progVet32').onclick=()=>exportOver40ByVetExcel(32);$('#progVet65').onclick=()=>exportOver40ByVetExcel(65);
  $$('.programming-edit',table).forEach(b=>b.onclick=e=>{e.stopPropagation();openProgrammingEdit(b.dataset.ede)});$$('.programming-open',table).forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();openHerd(b.dataset.ede)});$$('tr[data-herd]',table).forEach(r=>{r.style.cursor='pointer';r.onclick=e=>{if(e.target.closest('button,select,input,a'))return;openHerd(r.dataset.herd)}});
};
applyProgrammingFilters=function(){const box=$('#programmingTable');if(!box)return;box.innerHTML=programmingTableHTML(filteredProgrammingRows());enhanceProgrammingUI()};

const memoViewHTML_v180=memoViewHTML;
memoViewHTML=function(){
  let html=memoViewHTML_v180();
  html=html.replaceAll('Programmation N+1','Programmation');
  html=html.replace('vérifier la date anniversaire retenue et la catégorie prévue (&gt;24 mois ou 24-72 mois).','choisir la <b>campagne à préparer ou consulter</b>, puis vérifier la date anniversaire retenue et la catégorie prévue (&gt;24 mois, 24-72 mois ou année intermédiaire).');
  html=html.replace('Exporter les listes <b>&gt;40 par cabinet</b>, séparément pour le 32 et le 65, pour organiser les prophylaxies.','Pour éditer les documents, filtrer puis exporter séparément : <b>&gt;24 mois &gt;40</b>, <b>&gt;24 mois ≤40</b>, <b>24-72 mois &gt;40</b>, <b>24-72 mois ≤40</b> et <b>année intermédiaire</b>. Les exports restent séparables pour le 32 et le 65.');
  return html;
};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.81 ===== */

/* ===== v1.2.81 — tolérance dépistage + analyses hors prophylaxie + assainissement simplifié ===== */
function coverageAllowedMissing(planned){
  planned=num(planned);
  if(planned<=0)return 0;
  if(planned<=10)return 0;
  if(planned<=20)return 1;
  return Math.floor(planned*0.05);
}
coverageRequirementSatisfied=function(planned,tested){
  planned=num(planned);tested=num(tested);if(planned<=0)return null;
  return tested>=Math.max(0,planned-coverageAllowedMissing(planned));
};
coverageRequirementLabel=function(planned,tested){
  planned=num(planned);tested=num(tested);if(planned<=0)return'';
  const missing=Math.max(0,planned-tested),allowed=coverageAllowedMissing(planned),ok=coverageRequirementSatisfied(planned,tested);
  if(planned<=10)return ok?'Aucune tolérance pour 10 bovins ou moins : tous les bovins programmés sont dépistés.':`Aucune tolérance pour 10 bovins ou moins : ${missing} bovin(s) manque(nt).`;
  if(planned<=20)return ok?'Tolérance respectée : au maximum 1 bovin peut manquer pour un effectif de 11 à 20.':`Tolérance dépassée : ${missing} bovin(s) manque(nt), maximum autorisé 1.`;
  return ok?`Tolérance de 5 % respectée : ${missing} bovin(s) manquant(s), maximum autorisé ${allowed}.`:`Tolérance de 5 % dépassée : ${missing} bovin(s) manquant(s), maximum autorisé ${allowed}.`;
};
analysisCoverageHTML=function(a){
  const planned=num(a?.plannedCount),tested=num(a?.tested),rate=analysisCompletionRate(a);if(!planned)return'<span class="help">Non renseigné</span>';
  const ok=coverageRequirementSatisfied(planned,tested),cls=ok?'coverage-ok':'coverage-low',neg=num(a?.negative),pos=num(a?.positive),doubt=num(a?.doubtful),hem=num(a?.hemolyzed),unint=num(a?.uninterpretable);
  return `<div class="coverage ${cls}"><strong>${pct1(rate)}</strong><small>${tested} / ${planned} prévus</small><small>${ok?'✓':'⚠'} ${esc(coverageRequirementLabel(planned,tested))}</small><small>− ${pct1(neg/planned*100)} · + ${pct1(pos/planned*100)} · ? ${pct1(doubt/planned*100)} · H ${pct1(hem/planned*100)} · I ${pct1(unint/planned*100)}</small></div>`;
};
analysisLotCoverageHTML=function(lot){
  const planned=num(lot?.plannedCount),tested=num(lot?.tested);if(!planned)return'—';
  const rate=tested/planned*100,ok=coverageRequirementSatisfied(planned,tested);
  return `<div class="coverage-box ${ok?'coverage-ok':'coverage-low'}"><b>${pct1(rate)}</b><br><small>${tested} / ${planned} prévus</small><br><small>${ok?'✓':'⚠'} ${esc(coverageRequirementLabel(planned,tested))}</small></div>`;
};

function isOutOfCampaignAnalysisLot(lot){
  return lot?.isProphylaxis===false||norm(lot?.analysisContext||lot?.analysisType||'').includes('hors prophylax');
}
analysisAggregate=function(campaign=state.campaign){
  const map=new Map();
  for(const lot of state.analysisLots.filter(x=>x.campaign===campaign&&!isOutOfCampaignAnalysisLot(x))){
    const k=String(lot.ede); if(!map.has(k))map.set(k,{ede:k,dept:lot.dept,campaign,lots:0,first:null,last:null,tested:0,positive:0,doubtful:0,hemolyzed:0,uninterpretable:0,negative:0,explicitNegative:false,plannedCount:0,plannedPopulation:'',lastUpdate:null,dossiers:[],manualIds:[],nonManualLots:0});
    const a=map.get(k);a.lots++;if(lot.manual)a.manualIds.push(lot.id);else a.nonManualLots++;const d=lot.sampleDate?new Date(lot.sampleDate):null;if(d&&!isNaN(d)){if(!a.first||d<a.first)a.first=d;if(!a.last||d>a.last)a.last=d}
    a.tested+=num(lot.tested);a.positive+=num(lot.positive);a.doubtful+=num(lot.doubtful);a.hemolyzed+=num(lot.hemolyzed);a.uninterpretable+=num(lot.uninterpretable);
    if(lot.negative!==undefined&&lot.negative!==null&&lot.negative!==''){a.negative+=num(lot.negative);a.explicitNegative=true}
    a.plannedCount=Math.max(a.plannedCount,num(lot.plannedCount));if(!a.plannedPopulation&&lot.plannedPopulation)a.plannedPopulation=lot.plannedPopulation;
    const u=lot.lastUpdate?new Date(lot.lastUpdate):null;if(u&&!isNaN(u)&&(!a.lastUpdate||u>a.lastUpdate))a.lastUpdate=u;if(lot.labFile)a.dossiers.push(lot.labFile);
  }
  for(const a of map.values()){
    if(!a.explicitNegative)a.negative=Math.max(0,a.tested-a.positive-a.doubtful-a.hemolyzed-a.uninterpretable);
    a.completionRate=a.plannedCount>0?(a.tested/a.plannedCount*100):null;
    const t=state.analysisTreatments.find(x=>x.id===key(a.ede,campaign));
    const validatedAt=t?.updatedAt?new Date(t.updatedAt):(t?.treatmentDate?new Date(t.treatmentDate):null);
    const current=validatedAt&&!isNaN(validatedAt)&&(!a.lastUpdate||validatedAt>=a.lastUpdate)&&t.qualificationUpdated&&(a.positive===0||t.positivesManaged);
    a.status=current?'TRAITÉ':a.positive>0?'POSITIF À TRAITER':'À TRAITER';a.treatment=t||null;
  }
  return map;
};
manualAnalysisRowsForHerd=function(ede,campaign=state.campaign){
  return state.analysisLots.filter(x=>x.manual&&!isOutOfCampaignAnalysisLot(x)&&String(x.ede)===String(ede)&&String(x.campaign)===String(campaign)).slice().sort((a,b)=>String(b.sampleDate||'').localeCompare(String(a.sampleDate||''))||String(b.id||'').localeCompare(String(a.id||'')));
};
function outOfCampaignAnalysisRowsForHerd(ede,campaign=state.campaign){
  return state.analysisLots.filter(x=>x.manual&&isOutOfCampaignAnalysisLot(x)&&String(x.ede)===String(ede)&&String(x.campaign)===String(campaign)).slice().sort((a,b)=>String(b.sampleDate||'').localeCompare(String(a.sampleDate||''))||String(b.id||'').localeCompare(String(a.id||'')));
}
function outOfCampaignAnalysisTableHTML(ede,campaign=state.campaign){
  const rows=outOfCampaignAnalysisRowsForHerd(ede,campaign);if(!rows.length)return'';
  return `<div class="subsection-block" style="margin-top:16px"><h3>Analyses hors prophylaxie</h3><p class="help">Analyses ponctuelles, contrôles individuels, recontrôles ou diagnostics. Elles ne sont pas intégrées au taux de réalisation de la prophylaxie et ne rouvrent pas la file de traitement du cheptel.</p><div class="table-wrap"><table><thead><tr><th>Date</th><th>Motif</th><th>Analysés</th><th>Négatifs</th><th>Positifs</th><th>Douteux</th><th>Hémolysés</th><th>Ininterprétables</th><th>Dossier labo</th><th>Commentaire</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td>${fmtDate(r.sampleDate)}</td><td>${esc(r.analysisReason||'Analyse ponctuelle')}</td><td>${num(r.tested)}</td><td>${num(r.negative)}</td><td><strong>${num(r.positive)}</strong></td><td>${num(r.doubtful)}</td><td>${num(r.hemolyzed)}</td><td>${num(r.uninterpretable)}</td><td>${esc(r.labFile||'')}</td><td>${esc(r.comment||'')}</td><td><button class="ghost analysis-edit" data-analysis-id="${esc(r.id)}">Modifier</button></td></tr>`).join('')}</tbody></table></div></div>`;
}
analysisDetailForHerdHTML=function(ede,campaign=state.campaign){
  const manual=manualAnalysisRowsForHerd(ede,campaign),outside=outOfCampaignAnalysisTableHTML(ede,campaign);let prophy='';
  if(manual.length){
    const agg=effectiveAnalysisForHerd(ede,campaign);prophy=`<div class="table-wrap"><table><thead><tr><th>Population prévue</th><th>Programmés</th><th>Dépistés</th><th>Réalisation</th><th>Négatifs</th><th>Positifs</th><th>Douteux</th><th>Hémolysés</th><th>Ininterprétables</th><th>Prélèvement</th><th>Dossier labo</th><th></th></tr></thead><tbody>${manual.map(r=>`<tr><td>${esc(r.plannedPopulation||analysisPopulationForHerd(ede,campaign)||'À préciser')}</td><td>${num(r.plannedCount)||'—'}</td><td>${num(r.tested)}</td><td>${analysisLotCoverageHTML(r)}</td><td>${num(r.negative)}</td><td><strong>${num(r.positive)}</strong></td><td>${num(r.doubtful)}</td><td>${num(r.hemolyzed)}</td><td>${num(r.uninterpretable)}</td><td>${fmtDate(r.sampleDate)}</td><td>${esc(r.labFile||'')}</td><td><button class="ghost analysis-edit" data-analysis-id="${esc(r.id)}">Modifier</button></td></tr>`).join('')}</tbody></table></div><div class="actions" style="margin-top:12px"><button class="primary analysis-treat" data-ede="${esc(ede)}">${agg?.status==='TRAITÉ'?'Prophylaxie validée ✓':(num(agg?.positive)>0||num(agg?.doubtful)>0||num(agg?.hemolyzed)>0||num(agg?.uninterpretable)>0?'Traiter la prophylaxie':'Valider la prophylaxie')}</button></div>`;
  }else{
    const a=effectiveAnalysisForHerd(ede,campaign);prophy=a?analysisTable([a]):'<div class="empty">Aucun résultat de prophylaxie enregistré pour cette campagne.</div>';
  }
  return prophy+outside;
};

openAnalysisValidation=function(ede){
  if(!ensureWrite())return;const a=effectiveAnalysisForHerd(ede);if(!a)return toast('Aucune prophylaxie à valider');const hasSpecial=num(a.positive)>0||num(a.doubtful)>0||num(a.hemolyzed)>0||num(a.uninterpretable)>0;if(hasSpecial)return openTreatment(ede);
  const t=state.analysisTreatments.find(x=>x.id===key(String(ede),state.campaign))||a?.treatment||{},planned=num(a.plannedCount),tested=num(a.tested),ok=coverageRequirementSatisfied(planned,tested);
  openModal(`<h2>Valider la prophylaxie — ${esc(herdByEde(ede)?.name||ede)}</h2><p><b>${tested}</b> bovin(s) dépisté(s) sur <b>${planned||'—'}</b> programmé(s) · ${planned?pct1(tested/planned*100):'taux non calculable'}</p>${planned?`<div class="notice ${ok?'':'warning'}">${esc(coverageRequirementLabel(planned,tested))}</div>`:''}${planned&&!ok?`<div class="notice warning">Tu peux enregistrer la vérification, mais la campagne restera signalée comme incomplète dans l’aide à la décision.</div>`:''}<div class="form-grid"><div class="field"><label>Date de validation</label><input id="qvDate" class="short-date" value="${esc(shortDateValue(t.treatmentDate||today()))}" placeholder="JJMMAA"></div><div class="field"><label>Situation / qualification vérifiée et mise à jour ?</label><select id="qvQual"><option value="true" ${t.qualificationUpdated===false?'':'selected'}>Oui</option><option value="false" ${t.qualificationUpdated===false?'selected':''}>Non</option></select></div><div class="field full"><label>Commentaire</label><textarea id="qvComment">${esc(t.comment||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveQuickValidation">Valider / clôturer la prophylaxie</button></div>`);
  bindShortDateInputs($('#modalBody'));
  $('#saveQuickValidation').onclick=async()=>{const treatmentDate=readShortDate('#qvDate',{required:true,label:'Date de validation'});if(treatmentDate===null)return;const qualificationUpdated=$('#qvQual').value==='true';if(!qualificationUpdated)return toast('Pour sortir la prophylaxie de « à traiter », confirme que la situation / qualification a été vérifiée et mise à jour.');const obj={...t,id:key(String(ede),state.campaign),ede:String(ede),campaign:state.campaign,treatmentDate,qualificationUpdated:true,positivesManaged:true,comment:$('#qvComment').value.trim(),updatedAt:new Date().toISOString()};await db.put('analysisTreatments',obj);state.analysisTreatments=await db.all('analysisTreatments');await touchHerd(ede,'Prophylaxie validée');closeModal();render();toast('Prophylaxie validée : elle ne doit plus apparaître à traiter')};
};

openAnalysisForm=function(defaultEde='',editId=''){
  if(!ensureWrite())return;const old=editId?state.analysisLots.find(x=>String(x.id)===String(editId)&&x.manual):null,ede0=old?.ede||defaultEde,camp0=old?.campaign||state.campaign,h=herdByEde(ede0)||{},c=currentCampaignRecord(ede0,camp0)||{},outside=old?isOutOfCampaignAnalysisLot(old):false,pop=old?.plannedPopulation||analysisPopulationForHerd(ede0,camp0);
  openModal(`<h2>${old?'Modifier':'Saisir'} une analyse manuellement</h2><p class="help">Choisis s’il s’agit de la prophylaxie de cheptel ou d’une analyse ponctuelle hors prophylaxie. Les analyses hors prophylaxie restent dans la fiche mais ne comptent ni dans le taux de réalisation ni dans la file de traitement de la prophylaxie.</p><div class="form-grid"><div class="field"><label>Type d’analyse</label><select id="maContext"><option value="Prophylaxie de cheptel" ${outside?'':'selected'}>Prophylaxie de cheptel</option><option value="Hors prophylaxie" ${outside?'selected':''}>Hors prophylaxie</option></select></div><div class="field" id="maReasonField"><label>Motif hors prophylaxie</label><select id="maReason"><option ${old?.analysisReason==='Contrôle individuel'?'selected':''}>Contrôle individuel</option><option ${old?.analysisReason==='Recontrôle'?'selected':''}>Recontrôle</option><option ${old?.analysisReason==='Introduction'?'selected':''}>Introduction</option><option ${old?.analysisReason==='Diagnostic / clinique'?'selected':''}>Diagnostic / clinique</option><option ${old?.analysisReason==='Autre'?'selected':''}>Autre</option></select></div><div class="field"><label>EDE</label><input id="maEde" value="${esc(ede0)}"></div><div class="field"><label>Campagne de classement</label><input id="maCamp" value="${esc(camp0)}"><small class="help">Même une analyse hors prophylaxie est classée dans la campagne correspondant à sa date.</small></div><div class="field ma-prophy-field"><label>Population prévue</label><select id="maPopulation"><option ${pop==='>24 mois'?'selected':''}>&gt;24 mois</option><option ${pop==='24-72 mois'?'selected':''}>24-72 mois</option><option ${!['>24 mois','24-72 mois'].includes(pop)?'selected':''}>À préciser</option></select></div><div class="field ma-prophy-field"><label>Nb bovins programmés</label><input id="maPlanned" type="number" min="0" value="${esc(old?.plannedCount??c.plannedCount??'')}"></div><div class="field"><label>Date prélèvement</label><input id="maDate" class="short-date" value="${esc(shortDateValue(old?.sampleDate||today()))}" placeholder="JJMMAA"></div><div class="field"><label>Nb analysés / dépistés</label><input id="maTested" type="number" min="0" value="${esc(old?.tested??'')}"></div><div class="field"><label>Nb positifs</label><input id="maPos" type="number" min="0" value="${esc(old?.positive??0)}"></div><div class="field"><label>Nb douteux</label><input id="maDoubt" type="number" min="0" value="${esc(old?.doubtful??0)}"></div><div class="field"><label>Nb hémolysés</label><input id="maHemolyzed" type="number" min="0" value="${esc(old?.hemolyzed??0)}"></div><div class="field"><label>Nb ininterprétables</label><input id="maUninterpretable" type="number" min="0" value="${esc(old?.uninterpretable??0)}"></div><div class="field"><label>Nb négatifs (calculé)</label><input id="maNeg" readonly value="${esc(old?.negative??0)}"></div><div class="field ma-prophy-field"><label>Taux de réalisation</label><div id="maCoverage" class="coverage-preview">—</div></div><div class="field"><label>Dossier laboratoire</label><input id="maLab" value="${esc(old?.labFile||'')}"></div><div class="field full"><label>Commentaire</label><textarea id="maComment">${esc(old?.comment||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveManualAnalysis">${old?'Enregistrer les modifications':'Enregistrer'}</button>${old?'<button class="danger" id="deleteManualAnalysis">Supprimer cette analyse</button>':''}</div>`);
  bindShortDateInputs($('#modalBody'));
  const refresh=()=>{const tested=num($('#maTested').value),pos=num($('#maPos').value),doubt=num($('#maDoubt').value),hem=num($('#maHemolyzed').value),unint=num($('#maUninterpretable').value),planned=num($('#maPlanned').value),neg=Math.max(0,tested-pos-doubt-hem-unint);$('#maNeg').value=neg;const isOutside=$('#maContext').value==='Hors prophylaxie';$$('.ma-prophy-field',$('#modalBody')).forEach(el=>el.style.display=isOutside?'none':'');$('#maReasonField').style.display=isOutside?'':'none';if(!isOutside){const rate=planned>0?tested/planned*100:null,ok=coverageRequirementSatisfied(planned,tested);$('#maCoverage').innerHTML=rate===null?'—':`<span class="${ok?'coverage-ok-text':'coverage-low-text'}"><b>${pct1(rate)}</b> · ${tested}/${planned}</span><small> ${ok?'✓':'⚠'} ${esc(coverageRequirementLabel(planned,tested))}</small>`}};
  ['#maTested','#maPos','#maDoubt','#maHemolyzed','#maUninterpretable','#maPlanned'].forEach(s=>$(s).oninput=refresh);$('#maContext').onchange=refresh;refresh();
  $('#saveManualAnalysis').onclick=async()=>{const ede=digits($('#maEde').value),sampleDate=readShortDate('#maDate',{required:true,label:'Date prélèvement'}),tested=num($('#maTested').value),positive=num($('#maPos').value),doubtful=num($('#maDoubt').value),hemolyzed=num($('#maHemolyzed').value),uninterpretable=num($('#maUninterpretable').value),outside=$('#maContext').value==='Hors prophylaxie',plannedCount=outside?0:num($('#maPlanned').value),plannedPopulation=outside?'':$('#maPopulation').value;if(sampleDate===null)return;const campaign=$('#maCamp').value.trim()||campaignFromDate(sampleDate);if(!ede||!campaign||!sampleDate)return toast('EDE, campagne et date obligatoires');if(positive+doubtful+hemolyzed+uninterpretable>tested)return toast('La somme positifs + douteux + hémolysés + ininterprétables ne peut pas dépasser le nombre analysé');const negative=Math.max(0,tested-positive-doubtful-hemolyzed-uninterpretable),hh=herdByEde(ede)||h,obj={...(old||{}),id:old?.id||key('manual',ede,campaign,sampleDate,Date.now()),dept:Number(hh.dept||ede.slice(0,2)),ede,campaign,sampleDate,tested,positive,doubtful,hemolyzed,uninterpretable,negative,plannedCount,plannedPopulation,animalsConcerned:tested,lastUpdate:new Date().toISOString(),labFile:$('#maLab').value.trim(),manual:true,analysisContext:outside?'Hors prophylaxie':'Prophylaxie de cheptel',analysisReason:outside?$('#maReason').value:'',isProphylaxis:!outside,comment:$('#maComment').value.trim()};await db.put('analysisLots',obj);state.analysisLots=await db.all('analysisLots');await touchHerd(ede,old?'Analyse manuelle modifiée':(outside?'Analyse hors prophylaxie saisie':'Analyse manuelle de prophylaxie saisie'));closeModal();render();toast(outside?(old?'Analyse hors prophylaxie modifiée':'Analyse hors prophylaxie enregistrée'):(plannedCount>0&&!coverageRequirementSatisfied(plannedCount,tested)?(old?'Analyse modifiée · attention : tolérance de réalisation dépassée':'Analyse enregistrée · attention : tolérance de réalisation dépassée'):(old?'Analyse modifiée':'Analyse manuelle enregistrée')))};
  if(old&&$('#deleteManualAnalysis'))$('#deleteManualAnalysis').onclick=async()=>{if(!confirm('Supprimer cette analyse ?'))return;await db.delete('analysisLots',old.id);state.analysisLots=await db.all('analysisLots');await touchHerd(old.ede,'Analyse manuelle supprimée');closeModal();render();toast('Analyse supprimée')};
};

const nonNegTableForHerd_v181_base=nonNegTableForHerd;
nonNegTableForHerd=function(rows){
  const ede=String(rows?.[0]?.ede||state.selectedHerd||''),h=herdByEde(ede)||{};if(!isAssainissement(h))return nonNegTableForHerd_v181_base(rows);
  if(!rows.length)return'<div class="empty">Aucun non négatif enregistré.</div>';const ai=animalIndex();
  return `<div class="table-tools"><span class="help">Assainissement : suivi opérationnel des bovins. Les champs propres au référentiel Garantie (cas référentiel, LR, recontrôle réglementaire) sont masqués.</span><button type="button" class="mini-btn herd-table-reset" data-table-reset="nonneg">Tout afficher</button></div><div class="table-wrap"><table class="sortable-table" data-table-kind="nonneg"><thead><tr><th>Animal</th><th>Campagnes non négatives</th><th>Statut animal</th><th>Dernière campagne</th><th>Contexte</th><th>Résultat</th><th>Date</th><th>PCR</th><th>Réforme</th><th>Présence</th><th>Sortie</th><th>Commentaire</th><th></th></tr></thead><tbody>${rows.map(n=>{const a=ai.get(String(n.animalId)),e=effectiveAnimalData(n),ctx=isOutOfProphy(n)?'Hors prophylaxie':(n.resultContext||'Prophylaxie'),res=n.result||(n.pcrResult?`PCR ${n.pcrResult}`:''),status=nonNegativeStatusValue(n),hist=nonNegativeHistoryCampaigns(n);return `<tr class="click-row nn-edit ${e.presence==='Présent'?'':'animal-exited-row'} ${isForcedNegativeNonNegative(n)?'animal-forced-negative-row':''}" data-nn-id="${esc(n.id)}" data-presence="${e.presence==='Présent'?'present':'sorti'}" data-open="${nonNegativeOpen(n)?'1':'0'}"><td><strong>${esc(n.animalId)}</strong><br><small>${esc(a?.name||n.name||'')} ${a?.workNo?`(${esc(a.workNo)})`:''}</small></td><td>${hist.length>1?`<span class="warning-badge">${esc(hist.join(' · '))}</span>`:esc(hist[0]||n.campaign||'')}</td><td><select class="nn-status-inline" data-nn-status-id="${esc(n.id)}"><option value="Non négatif" ${status==='Non négatif'?'selected':''}>Non négatif</option><option value="Forcé négatif" ${status==='Forcé négatif'?'selected':''}>Forcé négatif / clôturé</option>${status==='Hémolysé'?'<option value="Hémolysé" selected>Hémolysé — non comptabilisé</option>':''}</select></td><td>${esc(n.campaign||'')}</td><td>${esc(ctx)}</td><td>${esc(res)}</td><td>${fmtDate(n.date)}</td><td>${esc(n.pcrResult||'')}</td><td>${esc(n.reformStatus||'')}</td><td>${esc(e.presence)}</td><td>${fmtDate(e.exitDate)}</td><td>${esc(n.comment||'')}</td><td><button class="mini-btn nn-edit" data-nn-id="${esc(n.id)}">Modifier</button></td></tr>`}).join('')}</tbody></table></div>`;
};

const openNNForm_v181_base=openNNForm;
openNNForm=function(defaultEde='',editId=''){
  openNNForm_v181_base(defaultEde,editId);
  const old=editId?state.nonnegatives.find(x=>String(x.id)===String(editId)):null,ede=old?.ede||defaultEde,h=herdByEde(ede)||{};if(!isAssainissement(h))return;
  ['#nnPS2','#nnFollowup','#nnConclusion','#nnReferenceCase','#nnDecision','#nnN1'].forEach(sel=>{const el=$(sel);if(el?.closest('.field'))el.closest('.field').style.display='none'});
  const grid=$('#modalBody .form-grid');if(grid){const note=document.createElement('div');note.className='notice';note.style.gridColumn='1 / -1';note.innerHTML='<b>Cheptel en Assainissement :</b> les champs liés au référentiel Garantie (cas référentiel, recontrôle/LR et contrôle N+1 réglementaire) sont masqués. Les anciennes valeurs restent conservées en historique.';grid.prepend(note)}
};

const memoViewHTML_v181_base=memoViewHTML;
memoViewHTML=function(){
  return memoViewHTML_v181_base()+`<div class="card"><h2>Règles de réalisation et analyses ponctuelles</h2><ol><li><b>Taux de réalisation :</b> aucune tolérance si l’effectif prévu est ≤10 ; tolérance de 1 bovin entre 11 et 20 ; au-delà de 20, tolérance de 5 % de l’effectif prévu (arrondie au nombre inférieur).</li><li><b>Analyse hors prophylaxie :</b> dans la fiche éleveur → Analyses → Saisir une analyse → choisir « Hors prophylaxie ». Elle reste tracée dans la campagne mais ne compte pas dans la réalisation de la prophylaxie et ne crée pas de dossier « à traiter » de prophylaxie.</li><li><b>Assainissement :</b> le suivi animal est simplifié ; les champs propres au référentiel Garantie sont masqués.</li></ol></div>`;
};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.81 ===== */

/* ===== v1.2.82 — exports bovins séparés 32 / 65 pour AGDS ===== */
function engagedAnimalRowsForDept(dept,{presentOnly=true}={}){
  dept=Number(dept);
  const herds=engagedHerds().filter(h=>Number(h.dept)===dept),edes=new Set(herds.map(h=>String(h.ede))),seen=new Set();
  return state.animals
    .filter(a=>edes.has(String(a.ede))&&(!presentOnly||effectiveAnimalData(a).presence==='Présent'))
    .filter(a=>{const id=String(a.animalId||'').trim();if(!id||seen.has(id))return false;seen.add(id);return true})
    .map(a=>{const e=effectiveAnimalData(a),h=herdByEde(a.ede)||{};return{
      'Département':dept,
      'EDE':String(a.ede||''),
      'Éleveur':h.name||'',
      'N° bovin':String(a.animalId||''),
      'N° travail':a.workNo||'',
      'Nom':a.name||'',
      'Sexe':a.sex||'',
      'Date naissance':fmtDate(a.birthDate),
      'Présence':e.presence||a.presence||'',
      'Date sortie':fmtDate(e.exitDate||a.exitDate),
      'Cause sortie':a.exitCause||'',
      'N° mère':a.motherId||''
    }});
}
function trackedAnimalRowsForDept(dept){
  dept=Number(dept);
  const edes=new Set(engagedHerds().filter(h=>Number(h.dept)===dept).map(h=>String(h.ede)));
  return allTrackedAnimalRows().filter(r=>String(r.EDE||'').split('/').map(x=>x.trim()).some(e=>edes.has(e)));
}
function exportEngagedAnimalsExcel(dept){
  const rows=engagedAnimalRowsForDept(dept,{presentOnly:true});
  if(!window.XLSX)return toast('Bibliothèque Excel indisponible');
  const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows.length?rows:[{Info:'Aucun bovin présent pour les engagés de ce département'}]);
  XLSX.utils.book_append_sheet(wb,ws,`BOVINS_ENGAGES_${dept}`);
  XLSX.writeFile(wb,`PTB_bovins_presents_engages_${dept}_${today()}.xlsx`);
  toast(`${rows.length} bovin(s) du ${dept} exporté(s)`);
}
function exportEngagedAnimalNumbersCsv(dept){
  const rows=engagedAnimalRowsForDept(dept,{presentOnly:true}).map(r=>({'N° bovin':r['N° bovin']}));
  download(`PTB_bovins_presents_engages_${dept}_NUMEROS_${today()}.csv`,toCSV(rows,['N° bovin']),'text/csv;charset=utf-8');
  toast(`${rows.length} n° bovin du ${dept} exporté(s)`);
}
function exportTrackedAnimalsDeptExcel(dept){
  const rows=trackedAnimalRowsForDept(dept);
  if(!window.XLSX)return toast('Bibliothèque Excel indisponible');
  const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows.length?rows:[{Info:'Aucun animal répertorié pour les engagés de ce département'}]);
  XLSX.utils.book_append_sheet(wb,ws,`ANIMAUX_REPERTORIES_${dept}`);
  XLSX.writeFile(wb,`PTB_animaux_repertories_engages_${dept}_${today()}.xlsx`);
  toast(`${rows.length} animal(aux) répertorié(s) du ${dept} exporté(s)`);
}
function exportTrackedAnimalNumbersDeptCsv(dept){
  const rows=trackedAnimalRowsForDept(dept).map(r=>({'N° bovin':r['N° bovin']}));
  download(`PTB_animaux_repertories_engages_${dept}_NUMEROS_${today()}.csv`,toCSV(rows,['N° bovin']),'text/csv;charset=utf-8');
  toast(`${rows.length} n° bovin répertorié(s) du ${dept} exporté(s)`);
}
function animalDeptExportRow(label,dept,kind='present'){
  const n=kind==='tracked'?trackedAnimalRowsForDept(dept).length:engagedAnimalRowsForDept(dept,{presentOnly:true}).length;
  return `<tr><td><strong>${esc(label)}</strong></td><td>${n}</td><td><button class="ghost animal-dept-excel" data-dept="${dept}" data-kind="${kind}">Excel complet</button></td><td><button class="ghost animal-dept-csv" data-dept="${dept}" data-kind="${kind}">CSV N° bovin</button></td></tr>`;
}
views.exports=function(){return pageHead('Exports','Exports toujours séparés par département pour AGDS')+
`<div class="card"><h2>Listes de cheptels engagés</h2><p class="help">Travail séparé 32 / 65. Excel complet = toutes les colonnes disponibles. CSV N° cheptel = une seule colonne pour AGDS.</p><div class="table-wrap"><table><thead><tr><th>Liste</th><th>Nombre</th><th>Excel complet</th><th>CSV AGDS</th></tr></thead><tbody>${herdExportRow('Tous les engagés 32','engages32')}${herdExportRow('Tous les engagés 65','engages65')}${herdExportRow('Garantie 32','garantie32')}${herdExportRow('Garantie 65','garantie65')}${herdExportRow('Assainissement 32','ass32')}${herdExportRow('Assainissement 65','ass65')}</tbody></table></div></div>`+
`<div class="card"><h2>Bovins des cheptels engagés — AGDS</h2><p class="help">Les bovins sont volontairement séparés par département. Le CSV AGDS contient <b>une seule colonne : N° bovin</b>.</p><div class="table-wrap"><table><thead><tr><th>Liste</th><th>Nombre</th><th>Excel complet</th><th>CSV AGDS</th></tr></thead><tbody>${animalDeptExportRow('Bovins présents des engagés 32',32,'present')}${animalDeptExportRow('Bovins présents des engagés 65',65,'present')}${animalDeptExportRow('Tous animaux répertoriés des engagés 32',32,'tracked')}${animalDeptExportRow('Tous animaux répertoriés des engagés 65',65,'tracked')}</tbody></table></div><p class="help">« Tous animaux répertoriés » regroupe la base animaux, les non négatifs, descendants et introductions connus. Utile pour réinterroger AGDS et récupérer les sorties récentes.</p></div>`+
`<div class="card"><h2>Autres exports de suivi</h2><div class="actions"><button class="ghost export-btn" data-export="nonnegpresent">Non négatifs présents</button><button class="ghost export-btn" data-export="descendants">Descendants</button><button class="ghost export-btn" data-export="introducedAnimals">Bovins introduits</button></div></div>`+
`<div class="card"><h2>Suivi campagne</h2><div class="actions"><button class="ghost export-btn" data-export="positifs">Cheptels positifs</button><button class="ghost export-btn" data-export="campaignFollowup">Suivi de tous les engagés</button><button class="ghost export-btn" data-export="introductions">Introductions</button></div></div>`+
`<div class="card"><h2>Sauvegarde complète Excel</h2><button class="primary" id="exportFullExcel">Exporter toute la base en Excel</button></div>`;};

const bindView_v182_base=bindView;
bindView=function(){
  bindView_v182_base();
  if(state.view==='exports'){
    $$('.animal-dept-excel').forEach(b=>b.onclick=()=>{const dept=Number(b.dataset.dept),kind=b.dataset.kind;kind==='tracked'?exportTrackedAnimalsDeptExcel(dept):exportEngagedAnimalsExcel(dept)});
    $$('.animal-dept-csv').forEach(b=>b.onclick=()=>{const dept=Number(b.dataset.dept),kind=b.dataset.kind;kind==='tracked'?exportTrackedAnimalNumbersDeptCsv(dept):exportEngagedAnimalNumbersCsv(dept)});
  }
};

const memoViewHTML_v182_base=memoViewHTML;
memoViewHTML=function(){
  return memoViewHTML_v182_base()+`<div class="card"><h2>Exports bovins vers AGDS</h2><ol><li>Dans <b>Exports</b>, toujours travailler département par département : <b>Bovins des engagés 32</b> ou <b>Bovins des engagés 65</b>.</li><li>Pour remettre directement une liste de bovins dans AGDS, utiliser <b>CSV N° bovin</b> : le fichier contient une seule colonne avec les identifiants bovins.</li><li>L’Excel complet est conservé pour le contrôle de travail ; « Tous animaux répertoriés » permet notamment de réinterroger AGDS sur les animaux déjà connus de Paratu et de mettre à jour les sorties.</li></ol></div>`;
};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.82 ===== */


/* ===== v1.2.84 — optimisation performances gros volumes bovins ===== */
// Les anciennes fonctions reconstruisaient des index complets à chaque appel.
// Avec plusieurs milliers de bovins, cela pouvait transformer un simple rendu en milliers de parcours de la base.
let _ptbAnimalIndexRef=null,_ptbAnimalIndexCache=null;
animalIndex=function(){
  if(_ptbAnimalIndexRef===state.animals&&_ptbAnimalIndexCache)return _ptbAnimalIndexCache;
  const m=new Map();for(const a of state.animals)m.set(String(a.animalId),a);
  _ptbAnimalIndexRef=state.animals;_ptbAnimalIndexCache=m;return m;
};
let _ptbHerdIndexRef=null,_ptbHerdIndexCache=null;
herdByEde=function(ede){
  if(_ptbHerdIndexRef!==state.herds||!_ptbHerdIndexCache){
    _ptbHerdIndexCache=new Map();for(const h of state.herds)_ptbHerdIndexCache.set(String(h.ede),h);
    _ptbHerdIndexRef=state.herds;
  }
  return _ptbHerdIndexCache.get(String(ede));
};

// Cache uniquement les gros exports. Il est invalidé automatiquement dès qu'une des listes source est remplacée après import/modification.
let _ptbTrackedCache={animals:null,nonnegatives:null,descendants:null,introductions:null,rows:null};
const allTrackedAnimalRows_v183_base=allTrackedAnimalRows;
allTrackedAnimalRows=function(){
  const c=_ptbTrackedCache;
  if(c.rows&&c.animals===state.animals&&c.nonnegatives===state.nonnegatives&&c.descendants===state.descendants&&c.introductions===state.introductions)return c.rows;
  const rows=allTrackedAnimalRows_v183_base();
  _ptbTrackedCache={animals:state.animals,nonnegatives:state.nonnegatives,descendants:state.descendants,introductions:state.introductions,rows};
  return rows;
};

let _ptbDeptExportCache=new Map();
function _ptbDeptExportCacheKey(dept,kind){return `${dept}|${kind}`}
function _ptbGetDeptExportRows(dept,kind){
  const k=_ptbDeptExportCacheKey(dept,kind),old=_ptbDeptExportCache.get(k);
  const refs=[state.herds,state.animals,state.nonnegatives,state.descendants,state.introductions];
  if(old&&old.refs.every((r,i)=>r===refs[i]))return old.rows;
  const rows=kind==='tracked'?trackedAnimalRowsForDept(dept):engagedAnimalRowsForDept(dept,{presentOnly:true});
  _ptbDeptExportCache.set(k,{refs,rows});return rows;
}
exportEngagedAnimalsExcel=function(dept){
  const rows=_ptbGetDeptExportRows(Number(dept),'present');
  if(!window.XLSX)return toast('Bibliothèque Excel indisponible');
  const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows.length?rows:[{Info:'Aucun bovin présent pour les engagés de ce département'}]);
  XLSX.utils.book_append_sheet(wb,ws,`BOVINS_ENGAGES_${dept}`);XLSX.writeFile(wb,`PTB_bovins_presents_engages_${dept}_${today()}.xlsx`);toast(`${rows.length} bovin(s) du ${dept} exporté(s)`);
};
exportEngagedAnimalNumbersCsv=function(dept){
  const rows=_ptbGetDeptExportRows(Number(dept),'present').map(r=>({'N° bovin':r['N° bovin']}));
  download(`PTB_bovins_presents_engages_${dept}_NUMEROS_${today()}.csv`,toCSV(rows,['N° bovin']),'text/csv;charset=utf-8');toast(`${rows.length} n° bovin du ${dept} exporté(s)`);
};
exportTrackedAnimalsDeptExcel=function(dept){
  const rows=_ptbGetDeptExportRows(Number(dept),'tracked');
  if(!window.XLSX)return toast('Bibliothèque Excel indisponible');
  const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows.length?rows:[{Info:'Aucun animal répertorié pour les engagés de ce département'}]);
  XLSX.utils.book_append_sheet(wb,ws,`ANIMAUX_REPERTORIES_${dept}`);XLSX.writeFile(wb,`PTB_animaux_repertories_engages_${dept}_${today()}.xlsx`);toast(`${rows.length} animal(aux) répertorié(s) du ${dept} exporté(s)`);
};
exportTrackedAnimalNumbersDeptCsv=function(dept){
  const rows=_ptbGetDeptExportRows(Number(dept),'tracked').map(r=>({'N° bovin':r['N° bovin']}));
  download(`PTB_animaux_repertories_engages_${dept}_NUMEROS_${today()}.csv`,toCSV(rows,['N° bovin']),'text/csv;charset=utf-8');toast(`${rows.length} n° bovin répertorié(s) du ${dept} exporté(s)`);
};
// Ne plus construire les quatre grosses listes juste pour afficher un compteur sur la page Exports.
animalDeptExportRow=function(label,dept,kind='present'){
  return `<tr><td><strong>${esc(label)}</strong></td><td><span class="help">calculé à l’export</span></td><td><button class="ghost animal-dept-excel" data-dept="${dept}" data-kind="${kind}">Excel complet</button></td><td><button class="ghost animal-dept-csv" data-dept="${dept}" data-kind="${kind}">CSV N° bovin</button></td></tr>`;
};
views.exports=function(){return pageHead('Exports','Exports toujours séparés par département pour AGDS')+
`<div class="card"><h2>Listes de cheptels engagés</h2><p class="help">Travail séparé 32 / 65. Excel complet = toutes les colonnes disponibles. CSV N° cheptel = une seule colonne pour AGDS.</p><div class="table-wrap"><table><thead><tr><th>Liste</th><th>Nombre</th><th>Excel complet</th><th>CSV AGDS</th></tr></thead><tbody>${herdExportRow('Tous les engagés 32','engages32')}${herdExportRow('Tous les engagés 65','engages65')}${herdExportRow('Garantie 32','garantie32')}${herdExportRow('Garantie 65','garantie65')}${herdExportRow('Assainissement 32','ass32')}${herdExportRow('Assainissement 65','ass65')}</tbody></table></div></div>`+
`<div class="card"><h2>Bovins des cheptels engagés — AGDS</h2><p class="help">Les grosses listes bovins ne sont plus recalculées à chaque affichage : elles sont préparées uniquement quand tu cliques sur un export. CSV AGDS = une seule colonne N° bovin.</p><div class="table-wrap"><table><thead><tr><th>Liste</th><th>Effectif</th><th>Excel complet</th><th>CSV AGDS</th></tr></thead><tbody>${animalDeptExportRow('Bovins présents des engagés 32',32,'present')}${animalDeptExportRow('Bovins présents des engagés 65',65,'present')}${animalDeptExportRow('Tous animaux répertoriés des engagés 32',32,'tracked')}${animalDeptExportRow('Tous animaux répertoriés des engagés 65',65,'tracked')}</tbody></table></div></div>`+
`<div class="card"><h2>Autres exports de suivi</h2><div class="actions"><button class="ghost export-btn" data-export="nonnegpresent">Non négatifs présents</button><button class="ghost export-btn" data-export="descendants">Descendants</button><button class="ghost export-btn" data-export="introducedAnimals">Bovins introduits</button></div></div>`+
`<div class="card"><h2>Suivi campagne</h2><div class="actions"><button class="ghost export-btn" data-export="positifs">Cheptels positifs</button><button class="ghost export-btn" data-export="campaignFollowup">Suivi de tous les engagés</button><button class="ghost export-btn" data-export="introductions">Introductions</button></div></div>`+
`<div class="card"><h2>Sauvegarde complète Excel</h2><button class="primary" id="exportFullExcel">Exporter toute la base en Excel</button></div>`;};
/* ===== fin v1.2.84 ===== */

/* ===== v1.2.84 — suivi non négatifs simplifié + référentiels sept. 2026 ===== */
function nnPcrDisplay_v184(n){
  const result=String(n?.pcrResult||'').trim(),ct=String(n?.pcrCt||'').trim(),date=n?.pcrDate||'';
  const parts=[];
  if(result)parts.push(result);
  if(ct)parts.push(`Ct ${ct}`);
  if(date)parts.push(fmtDate(date));
  return parts.join(' · ');
}
function nnLrYes_v184(n){
  if(String(n?.lrRecontrol||'').toLowerCase()==='oui')return true;
  const f=norm(n?.followupStatus||'');
  return f.includes('lr')||f.includes('laboratoire de reference')||!!n?.lrRecontrolDate||!!n?.lrPs1KitAResult||!!n?.lrPs1KitBResult||!!n?.lrPs2KitAResult||!!n?.lrPs2KitBResult;
}
function nnLrResultOptions_v184(v){
  const value=String(v||'');
  return `<option value=""></option><option value="Négatif" ${value==='Négatif'?'selected':''}>Négatif</option><option value="Douteux" ${value==='Douteux'?'selected':''}>Douteux</option><option value="Positif" ${value==='Positif'?'selected':''}>Positif</option>`;
}
function nnDoValue_v184(v){return String(v??'').trim();}
function nnRepeatFromLr_v184(a,b,fallback=''){
  const vals=[a,b].map(x=>norm(x));
  if(vals.some(x=>x.includes('posit')))return'Positive';
  if(vals.some(x=>x.includes('doute')||x.includes('non negatif')))return'Douteuse';
  if(vals.length&&vals.every(x=>!x||x.includes('negat'))&&vals.some(Boolean))return'Négative';
  return fallback||'';
}

nonNegTableForHerd=function(rows){
  if(!rows.length)return'<div class="empty">Aucun non négatif enregistré.</div>';
  const ede=String(rows?.[0]?.ede||state.selectedHerd||''),h=herdByEde(ede)||{},ass=isAssainissement(h),ai=animalIndex();
  if(ass){
    return `<div class="table-tools"><span class="help">Assainissement : suivi opérationnel. Le PCR de recontrôle reste visible ; les champs propres au référentiel Garantie et au LR sont masqués.</span><button type="button" class="mini-btn herd-table-reset" data-table-reset="nonneg">Tout afficher</button></div><div class="table-wrap"><table class="sortable-table" data-table-kind="nonneg"><thead><tr><th>Animal</th><th>Campagnes non négatives</th><th>Statut animal</th><th>Dernière campagne</th><th>Contexte</th><th>Résultat</th><th>Date</th><th>PCR recontrôle</th><th>Conclusion</th><th>Réforme</th><th>Présence</th><th>Sortie</th><th>Commentaire</th><th></th></tr></thead><tbody>${rows.map(n=>{const a=ai.get(String(n.animalId)),e=effectiveAnimalData(n),ctx=isOutOfProphy(n)?'Hors prophylaxie':(n.resultContext||'Prophylaxie'),res=n.result||(n.pcrResult?`PCR ${n.pcrResult}`:''),status=nonNegativeStatusValue(n),hist=nonNegativeHistoryCampaigns(n);return `<tr class="click-row nn-edit ${e.presence==='Présent'?'':'animal-exited-row'} ${isForcedNegativeNonNegative(n)?'animal-forced-negative-row':''}" data-nn-id="${esc(n.id)}" data-presence="${e.presence==='Présent'?'present':'sorti'}" data-open="${nonNegativeOpen(n)?'1':'0'}"><td><strong>${esc(n.animalId)}</strong><br><small>${esc(a?.name||n.name||'')} ${a?.workNo?`(${esc(a.workNo)})`:''}</small></td><td>${hist.length>1?`<span class="warning-badge">${esc(hist.join(' · '))}</span>`:esc(hist[0]||n.campaign||'')}</td><td><select class="nn-status-inline" data-nn-status-id="${esc(n.id)}"><option value="Non négatif" ${status==='Non négatif'?'selected':''}>Non négatif</option><option value="Forcé négatif" ${status==='Forcé négatif'?'selected':''}>Forcé négatif / clôturé</option>${status==='Hémolysé'?'<option value="Hémolysé" selected>Hémolysé — non comptabilisé</option>':''}</select></td><td>${esc(n.campaign||'')}</td><td>${esc(ctx)}</td><td>${esc(res)}</td><td>${fmtDate(n.date)}</td><td>${esc(nnPcrDisplay_v184(n))}</td><td>${esc(n.conclusion||'')}</td><td>${esc(n.reformStatus||'')}</td><td>${esc(e.presence)}</td><td>${fmtDate(e.exitDate)}</td><td>${esc(n.comment||'')}</td><td><button class="mini-btn nn-edit" data-nn-id="${esc(n.id)}">Modifier</button></td></tr>`}).join('')}</tbody></table></div>`;
  }
  return `<div class="table-tools"><span class="help">Garantie : le détail LR n’apparaît dans la fiche animal que si « Recontrôle LR = Oui ».</span><button type="button" class="mini-btn herd-table-reset" data-table-reset="nonneg">Tout afficher</button></div><div class="table-wrap"><table class="sortable-table" data-table-kind="nonneg"><thead><tr><th>Animal</th><th>Campagnes non négatives</th><th>Statut animal</th><th>Dernière campagne</th><th>Contexte</th><th>Résultat</th><th>Date</th><th>Cas référentiel</th><th>PCR recontrôle</th><th>Recontrôle LR</th><th>Conclusion</th><th>Réforme</th><th>Présence</th><th>Sortie</th><th></th></tr></thead><tbody>${rows.map(n=>{const a=ai.get(String(n.animalId)),e=effectiveAnimalData(n),ctx=isOutOfProphy(n)?'Hors prophylaxie':(n.resultContext||'Prophylaxie'),res=n.result||(n.pcrResult?`PCR ${n.pcrResult}`:''),status=nonNegativeStatusValue(n),hist=nonNegativeHistoryCampaigns(n),lr=nnLrYes_v184(n);return `<tr class="click-row nn-edit ${e.presence==='Présent'?'':'animal-exited-row'} ${isForcedNegativeNonNegative(n)?'animal-forced-negative-row':''}" data-nn-id="${esc(n.id)}" data-presence="${e.presence==='Présent'?'present':'sorti'}" data-open="${nonNegativeOpen(n)?'1':'0'}"><td><strong>${esc(n.animalId)}</strong><br><small>${esc(a?.name||n.name||'')} ${a?.workNo?`(${esc(a.workNo)})`:''}</small></td><td>${hist.length>1?`<span class="warning-badge" title="Bovin déjà connu non négatif">${esc(hist.join(' · '))}</span>`:esc(hist[0]||n.campaign||'')}</td><td><select class="nn-status-inline" data-nn-status-id="${esc(n.id)}"><option value="Non négatif" ${status==='Non négatif'?'selected':''}>Non négatif</option><option value="Forcé négatif" ${status==='Forcé négatif'?'selected':''}>Forcé négatif / clôturé</option>${status==='Hémolysé'?'<option value="Hémolysé" selected>Hémolysé — non comptabilisé</option>':''}</select></td><td>${esc(n.campaign||'')}</td><td>${esc(ctx)}</td><td>${esc(res)}</td><td>${fmtDate(n.date)}</td><td><select class="nn-reference-inline" data-nn-ref-id="${esc(n.id)}" title="Cas du référentiel">${referenceCaseOptions(n.referenceCase||firstIntentionForHerd(n.ede,effectiveAnalysisForHerd(n.ede),{}).caseValue||'')}</select></td><td>${esc(nnPcrDisplay_v184(n))}</td><td>${lr?`Oui${n.lrRecontrolDate?` · ${fmtDate(n.lrRecontrolDate)}`:''}`:'Non'}</td><td>${esc(n.conclusion||'')}</td><td>${esc(n.reformStatus||'')}</td><td>${esc(e.presence)}</td><td>${fmtDate(e.exitDate)}</td><td><button class="mini-btn nn-edit" data-nn-id="${esc(n.id)}">Modifier</button></td></tr>`}).join('')}</tbody></table></div>`;
};

openNNForm=function(defaultEde='',editId=''){
  if(!ensureWrite())return;
  const old=editId?state.nonnegatives.find(x=>String(x.id)===String(editId)):null;
  const n=old||{ede:defaultEde,campaign:state.campaign,date:today(),resultContext:'Prophylaxie'};
  const initialEde=n.ede||defaultEde,h=herdByEde(initialEde)||{},ass=isAssainissement(h),lrYes=!ass&&nnLrYes_v184(n);
  const guaranteeOnly=ass?'style="display:none"':'';
  const lrSectionStyle=lrYes?'':'style="display:none"';
  openModal(`<h2>${old?'Modifier':'Ajouter / suivre'} un non négatif</h2>
  <div class="form-grid">
    ${ass?'<div class="notice" style="grid-column:1 / -1"><b>Cheptel en Assainissement :</b> suivi simplifié. Le PCR de recontrôle est conservé ; cas référentiel, LR et contrôle N+1 sont masqués.</div>':''}
    <div class="field"><label>EDE</label><input id="nnEde" value="${esc(initialEde)}"></div>
    <div class="field"><label>Animal</label><input id="nnAnimal" value="${esc(n.animalId||'')}"></div>
    <div class="field"><label>Campagne</label><input id="nnCamp" value="${esc(n.campaign||state.campaign)}"></div>
    <div class="field"><label>Contexte du résultat</label><select id="nnContext"><option value="Prophylaxie" ${!isOutOfProphy(n)&&!norm(n.resultContext).includes('introduction')&&!norm(n.resultContext).includes('clinique')?'selected':''}>Prophylaxie</option><option value="Hors prophylaxie" ${isOutOfProphy(n)?'selected':''}>Hors prophylaxie</option><option value="Introduction" ${norm(n.resultContext).includes('introduction')?'selected':''}>Introduction</option><option value="Clinique / diagnostic" ${norm(n.resultContext).includes('clinique')||norm(n.resultContext).includes('diagnostic')?'selected':''}>Clinique / diagnostic</option></select></div>
    <div class="field"><label>Résultat sérologique</label><select id="nnRes"><option value="" ${!n.result?'selected':''}>Non réalisée / non concernée</option><option ${n.result==='Positif'?'selected':''}>Positif</option><option ${n.result==='Douteux'?'selected':''}>Douteux</option><option ${n.result==='Non négatif'?'selected':''}>Non négatif</option><option ${n.result==='Hémolysé'?'selected':''}>Hémolysé</option></select></div>
    <div class="field"><label>Statut du bovin</label><select id="nnAnimalStatus"><option value="Non négatif" ${!isForcedNegativeNonNegative(n)?'selected':''}>Non négatif</option><option value="Forcé négatif" ${isForcedNegativeNonNegative(n)?'selected':''}>Forcé négatif / clôturé</option></select><small class="help">Forcé négatif : conserve l’historique mais sort le bovin des compteurs et du suivi ouvert.</small></div>
    <div class="field"><label>Mère déjà connue non négative ?</label><select id="nnMotherKnown"><option value="">Inconnu / automatique</option><option value="Oui" ${(n.motherKnownNonNegative||n.motherKnownPositive)==='Oui'?'selected':''}>Oui</option><option value="Non" ${(n.motherKnownNonNegative||n.motherKnownPositive)==='Non'?'selected':''}>Non</option></select></div>

    <div class="field full"><div class="info-box"><b>Recontrôle PCR</b> — affiché pour tous les cheptels. Si un Ct est saisi, la PCR est automatiquement considérée <b>positive</b>.</div></div>
    <div class="field"><label>Date PCR de recontrôle</label><input id="nnPcrDate" class="short-date" value="${esc(shortDateValue(n.pcrDate||''))}" placeholder="JJMMAA"></div>
    <div class="field"><label>Résultat PCR fèces</label><select id="nnPcr"><option value="" ${!n.pcrResult?'selected':''}>Non faite / inconnue</option><option ${n.pcrResult==='Négative'?'selected':''}>Négative</option><option ${n.pcrResult==='Positive'?'selected':''}>Positive</option></select></div>
    <div class="field"><label>Ct PCR</label><input id="nnPcrCt" inputmode="decimal" value="${esc(n.pcrCt||'')}" placeholder="ex. 31,8"><small class="help">Ct renseigné = PCR positive.</small></div>

    <div class="field guarantee-only-v184" ${guaranteeOnly}><label>Recontrôle LR ?</label><select id="nnLrRecontrol"><option value="Non" ${!lrYes?'selected':''}>Non</option><option value="Oui" ${lrYes?'selected':''}>Oui</option></select><small class="help">Les champs PS1 / PS2 ne s’affichent que si Oui.</small></div>
    <div id="nnLrDetails" class="field full guarantee-only-v184" ${ass?'style="display:none"':lrSectionStyle}><div class="subsection-block"><h3>Recontrôle laboratoire de référence (LR)</h3><p class="help">Le LR analyse PS1 et PS2 avec deux kits. Les DO peuvent être saisies librement en %DOc.</p><div class="form-grid">
      <div class="field"><label>Date de recontrôle / PS2</label><input id="nnLrDate" class="short-date" value="${esc(shortDateValue(n.lrRecontrolDate||''))}" placeholder="JJMMAA"></div>
      <div class="field"><label>PS1 · Kit A résultat</label><select id="nnPs1KitAResult">${nnLrResultOptions_v184(n.lrPs1KitAResult)}</select></div>
      <div class="field"><label>PS1 · Kit A DO (%DOc)</label><input id="nnPs1KitADo" inputmode="decimal" value="${esc(nnDoValue_v184(n.lrPs1KitADo))}" placeholder="ex. 12,4"></div>
      <div class="field"><label>PS1 · Kit B résultat</label><select id="nnPs1KitBResult">${nnLrResultOptions_v184(n.lrPs1KitBResult)}</select></div>
      <div class="field"><label>PS1 · Kit B DO (%DOc)</label><input id="nnPs1KitBDo" inputmode="decimal" value="${esc(nnDoValue_v184(n.lrPs1KitBDo))}" placeholder="ex. 8,7"></div>
      <div class="field"><label>PS2 · Kit A résultat</label><select id="nnPs2KitAResult">${nnLrResultOptions_v184(n.lrPs2KitAResult)}</select></div>
      <div class="field"><label>PS2 · Kit A DO (%DOc)</label><input id="nnPs2KitADo" inputmode="decimal" value="${esc(nnDoValue_v184(n.lrPs2KitADo))}" placeholder="ex. 4,1"></div>
      <div class="field"><label>PS2 · Kit B résultat</label><select id="nnPs2KitBResult">${nnLrResultOptions_v184(n.lrPs2KitBResult)}</select></div>
      <div class="field"><label>PS2 · Kit B DO (%DOc)</label><input id="nnPs2KitBDo" inputmode="decimal" value="${esc(nnDoValue_v184(n.lrPs2KitBDo))}" placeholder="ex. 3,5"></div>
    </div></div></div>

    <div class="field"><label>Conclusion finale</label><select id="nnConclusion"><option value="">À conclure</option><option ${n.conclusion==='Présumé non infecté'?'selected':''}>Présumé non infecté</option><option ${n.conclusion==='Suspect'?'selected':''}>Suspect</option><option ${n.conclusion==='Infecté'?'selected':''}>Infecté</option><option ${n.conclusion==='Discordant - analyses génétiques'?'selected':''}>Discordant - analyses génétiques</option></select></div>
    <div class="field"><label>Réforme</label><select id="nnReform"><option value="">À suivre</option><option ${n.reformStatus==='Réformé'?'selected':''}>Réformé</option><option ${n.reformStatus==='Non réformé'?'selected':''}>Non réformé</option></select></div>
    <div class="field"><label>Présence</label><input value="${esc(effectiveAnimalData(n).presence)}" readonly><small class="help">Automatique : sans date de sortie = présent.</small></div>
    <div class="field"><label>Date sortie</label><input id="nnExitDate" class="short-date" value="${esc(shortDateValue(n.exitDate||''))}" placeholder="JJMMAA"></div>
    <div class="field"><label>Cause sortie</label><select id="nnExitCause"><option value=""></option>${['Élevage','Boucherie','Mort','Héritage','Autoconsommation'].map(x=>`<option ${n.exitCause===x?'selected':''}>${x}</option>`).join('')}</select></div>
    <div class="field"><label>Date résultat / notification</label><input id="nnDate" class="short-date" value="${esc(shortDateValue(n.date||today()))}" placeholder="JJMMAA"></div>
    <div class="field guarantee-only-v184" ${guaranteeOnly}><label>Cas du référentiel</label><select id="nnReferenceCase">${referenceCaseOptions(n.referenceCase||firstIntentionForHerd(n.ede||defaultEde,effectiveAnalysisForHerd(n.ede||defaultEde),{}).caseValue||'')}</select><small class="help">Liste normalisée pour les cheptels Garantie.</small></div>
    <div class="field full guarantee-only-v184" ${guaranteeOnly}><label>Cas de gestion / décision</label><textarea id="nnDecision">${esc(n.managementDecision||n.decision||'')}</textarea></div>
    <div class="field guarantee-only-v184" ${guaranteeOnly}><label>Contrôle N+1 requis ?</label><select id="nnN1"><option value=""></option><option ${n.controlN1==='Oui'?'selected':''}>Oui</option><option ${n.controlN1==='Non'?'selected':''}>Non</option></select></div>
    <div class="field full"><label>Commentaire</label><textarea id="nnCom">${esc(n.comment||'')}</textarea></div>
  </div>
  ${old&&nonNegativeHistoryCampaigns(n).length?`<div class="info-box"><b>Historique non négatif :</b> ${esc(nonNegativeHistoryCampaigns(n).join(' · '))}</div>`:''}
  <div class="actions"><button class="primary" id="saveNN">Enregistrer</button>${old?'<button class="danger" id="deleteNN">Supprimer</button>':''}</div>`);

  bindShortDateInputs($('#modalBody'));
  const pcrCt=$('#nnPcrCt'),pcrResult=$('#nnPcr');
  if(pcrCt&&pcrResult)pcrCt.oninput=()=>{if(String(pcrCt.value||'').trim())pcrResult.value='Positive'};
  const lrSelect=$('#nnLrRecontrol'),lrDetails=$('#nnLrDetails');
  if(lrSelect&&lrDetails)lrSelect.onchange=()=>{lrDetails.style.display=lrSelect.value==='Oui'?'':'none'};

  $('#saveNN').onclick=async()=>{
    const ede=$('#nnEde').value.trim(),animalId=digits($('#nnAnimal').value);if(!ede||!animalId)return toast('EDE et animal obligatoires');
    const context=$('#nnContext').value,serology=$('#nnRes').value;
    const ct=String($('#nnPcrCt')?.value||'').trim().replace(',','.');
    const pcr=ct?'Positive':($('#nnPcr')?.value||'');
    if(!old&&!serology&&!pcr)return toast('Renseigner au moins une sérologie ou une PCR pour créer un nouveau non négatif');
    const exitDate=readShortDate('#nnExitDate'),resultDate=readShortDate('#nnDate'),pcrDate=readShortDate('#nnPcrDate');if(exitDate===null||resultDate===null||pcrDate===null)return;
    const currentH=herdByEde(ede)||{},isAss=isAssainissement(currentH),lrRecontrol=!isAss&&$('#nnLrRecontrol')?.value==='Oui';
    let lrDate='';if(lrRecontrol){lrDate=readShortDate('#nnLrDate');if(lrDate===null)return;}
    const duplicate=!old?state.nonnegatives.find(x=>String(x.ede)===String(ede)&&String(x.animalId)===String(animalId)):null;
    if(duplicate){const yrs=nonNegativeHistoryCampaigns(duplicate);if(!confirm(`Ce bovin est déjà connu non négatif${yrs.length?` en ${yrs.join(', ')}`:''}.\n\nLa nouvelle campagne sera ajoutée à sa fiche existante et aucune nouvelle ligne ne sera créée.`))return;}
    const base=old||duplicate||n;
    const ps1A=lrRecontrol?$('#nnPs1KitAResult').value:(base.lrPs1KitAResult||''),ps1B=lrRecontrol?$('#nnPs1KitBResult').value:(base.lrPs1KitBResult||''),ps2A=lrRecontrol?$('#nnPs2KitAResult').value:(base.lrPs2KitAResult||''),ps2B=lrRecontrol?$('#nnPs2KitBResult').value:(base.lrPs2KitBResult||'');
    const repeatSerology=lrRecontrol?nnRepeatFromLr_v184(ps2A,ps2B,base.repeatSerology||''):(base.repeatSerology||'');
    const referenceCase=isAss?(base.referenceCase||''):($('#nnReferenceCase')?.value||'');
    const occurrence={campaign:$('#nnCamp').value,date:resultDate||n.date||'',result:serology,pcrResult:pcr,pcrCt:ct,pcrDate,repeatSerology,conclusion:$('#nnConclusion').value,referenceCase,context};
    const animalStatus=$('#nnAnimalStatus').value;
    const obj={...base,id:base.id||key($('#nnCamp').value,ede,animalId,resultDate||today()),campaign:$('#nnCamp').value,ede,animalId,resultContext:context,result:serology,motherKnownNonNegative:$('#nnMotherKnown').value,pcrResult:pcr,pcrDate,pcrCt:ct,repeatSerology,
      lrRecontrol:isAss?'Non':(lrRecontrol?'Oui':'Non'),lrRecontrolDate:lrRecontrol?lrDate:(base.lrRecontrolDate||''),
      lrPs1KitAResult:ps1A,lrPs1KitADo:lrRecontrol?String($('#nnPs1KitADo').value||'').trim():(base.lrPs1KitADo||''),lrPs1KitBResult:ps1B,lrPs1KitBDo:lrRecontrol?String($('#nnPs1KitBDo').value||'').trim():(base.lrPs1KitBDo||''),
      lrPs2KitAResult:ps2A,lrPs2KitADo:lrRecontrol?String($('#nnPs2KitADo').value||'').trim():(base.lrPs2KitADo||''),lrPs2KitBResult:ps2B,lrPs2KitBDo:lrRecontrol?String($('#nnPs2KitBDo').value||'').trim():(base.lrPs2KitBDo||''),
      followupStatus:isAss?(base.followupStatus||''):(lrRecontrol?($('#nnConclusion').value?'Conclusion LR reçue':'Dossier transmis au LR'):(pcr||pcrDate?'Recontrôle effectué':'Recontrôle non fait / absent')),
      conclusion:$('#nnConclusion').value,reformStatus:$('#nnReform').value,presence:exitDate?'Sorti':'Présent',exitDate,exitCause:$('#nnExitCause').value,date:resultDate||n.date||'',referenceCase,
      managementDecision:isAss?(base.managementDecision||base.decision||''):($('#nnDecision')?.value.trim()||''),controlN1:isAss?(base.controlN1||''):($('#nnN1')?.value||''),comment:$('#nnCom').value,animalStatus,forcedNegative:animalStatus==='Forcé négatif',forcedNegativeAt:animalStatus==='Forcé négatif'?(base.forcedNegativeAt||new Date().toISOString()):'',nonNegativeHistory:mergeNonNegativeHistory(base,[occurrence])};
    if(isOutOfProphy(obj)&&obj.pcrResult==='Positive'&&!obj.conclusion)obj.conclusion='Infecté';
    await db.put('nonnegatives',obj);state.nonnegatives=await db.all('nonnegatives');await touchHerd(ede,duplicate?'Bovin déjà non négatif : nouvelle campagne ajoutée':'Non négatif mis à jour');closeModal();render();toast(duplicate?'Bovin déjà connu : historique complété sans créer de doublon':(ct?'PCR enregistrée positive automatiquement car Ct renseigné':'Non négatif enregistré'));
  };
  if(old&&$('#deleteNN'))$('#deleteNN').onclick=async()=>{if(!confirm('Supprimer ce non négatif ?'))return;await db.delete('nonnegatives',old.id);state.nonnegatives=await db.all('nonnegatives');closeModal();render()};
};

referenceLibraryHTML=function(){
  return pageHead('Référentiels','Documents nationaux intégrés à l’application',``)+
  `<div class="grid ref-grid"><div class="card"><h2>Référentiel statut favorable</h2><p class="help">Version 4 · septembre 2026. Acquisition, maintien et règles de dépistage. La modalité de maintien par mélanges est documentée mais n’est pas utilisée automatiquement par l’application tant que vous restez sur votre organisation actuelle.</p><div class="actions"><a class="primary ref-button" target="_blank" href="/paratub-gds-32-65/referentiel_statut_favorable.pdf">Ouvrir le document complet</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/referentiel_statut_favorable.pdf#page=5">Acquisition / maintien</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/referentiel_statut_favorable.pdf#page=6">Tolérances / cas particuliers</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/referentiel_statut_favorable.pdf#page=10">Mélanges · PARAMEL</a></div></div><div class="card"><h2>Gestion des résultats non négatifs</h2><p class="help">Version 3 · septembre 2026. PCR, procédure LR PS1/PS2, gestion des infectés et mouvements.</p><div class="actions"><a class="primary ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf">Ouvrir le document complet</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf#page=5">Résultats isolés / recontrôle</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf#page=6">Douteux</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf#page=15">Procédure LR</a><a class="ghost ref-button" target="_blank" href="/paratub-gds-32-65/gestion_non_negatifs.pdf#page=16">Tableau PS1 / PS2</a></div></div></div><div class="card"><h2>Version intégrée</h2><p>Les deux PDF nationaux ont été remplacés par les versions de septembre 2026. Les évolutions sur les mélanges restent informatives pour l’instant et ne changent pas automatiquement vos programmations actuelles.</p></div>`;
};

const memoViewHTML_v184_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v184_base()+`<div class="card"><h2>Recontrôles non négatifs — saisie simplifiée</h2><ol><li><b>PCR de recontrôle :</b> disponible sur toutes les fiches non négatives avec date, résultat et Ct. Dès qu’un Ct est renseigné, l’application classe automatiquement la PCR comme positive.</li><li><b>Garantie :</b> choisir simplement « Recontrôle LR : Oui / Non ». Si Oui, les champs PS1 et PS2 s’ouvrent pour les résultats Kit A / Kit B et les DO (%DOc).</li><li><b>Assainissement :</b> le PCR de recontrôle reste disponible, mais les éléments propres au cahier des charges Garantie (cas référentiel, LR, contrôle N+1) restent masqués.</li><li><b>Référentiels :</b> versions nationales septembre 2026 intégrées dans l’application.</li></ol></div>`};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.84 ===== */


/* ===== v1.2.85 — contrôles sérologiques post-introduction ===== */
function dateObj_v185(v){const iso=dateISO(v);if(!iso)return null;const d=new Date(iso+'T12:00:00');return isNaN(d)?null:d}
function ageMonthsAt_v185(birth,when){const b=dateObj_v185(birth),d=dateObj_v185(when);if(!b||!d)return null;let m=(d.getFullYear()-b.getFullYear())*12+(d.getMonth()-b.getMonth());if(d.getDate()<b.getDate())m--;return m}
function originGuaranteeState_v185(i){
  const raw=norm(i?.originStatus||i?.originQualification||'');
  if(raw){
    if(raw.includes('non garantie')||raw.includes('sans statut')||raw.includes('non favorable')||raw.includes('assain')||raw.includes('inconnu'))return false;
    if(raw.includes('garantie')||raw.includes('favorable a')||raw.includes('favorable b'))return true;
  }
  const originEde=digits(i?.origin||i?.originEde||'');
  if(originEde){const h=herdByEde(originEde);if(h){const txt=norm(`${h.mode||''} ${h.currentQualification||''} ${h.statusOverride||''}`);if(txt.includes('garantie')||txt.includes('favorable a')||txt.includes('favorable b'))return true;if(txt.includes('assain')||txt.includes('plan de maitrise')||txt.includes('sscontrat'))return false;}}
  return null;
}
function introFollowupInfo_v185(i){
  const a=animalIndex().get(String(i?.animalId||''))||{}, birth=i?.birthDate||a.birthDate||'', entry=i?.entryDate||i?.introductionDate||'';
  const date18m=addMonths(birth,18), ageMonths=ageMonthsAt_v185(birth,entry);
  const ageClass=ageMonths==null?'Âge inconnu':(ageMonths>=18?'≥18 mois':'<18 mois');
  const atIntroTestable=ageMonths==null?'À vérifier':(ageMonths>=18?'Oui':'Non');
  let ps1Due='';if(entry&&date18m){ps1Due=String(entry)>=String(date18m)?entry:date18m}else ps1Due=entry||date18m||'';
  const ps1Date=i?.ps1Date||i?.serologyDate||'', ps1Result=i?.ps1Result||i?.serology||i?.serologyResult||'';
  const originGuarantee=originGuaranteeState_v185(i), originLabel=originGuarantee===true?'Garantie / favorable':originGuarantee===false?'Non Garantie / sans statut':'À vérifier';
  const ps2Required=originGuarantee===false, ps2RequiredLabel=originGuarantee===null?'À vérifier':(ps2Required?'Oui':'Non');
  const ps2Due=ps2Required&&ps1Date?addMonths(ps1Date,9):'';
  const ps2Date=i?.ps2Date||'', ps2Result=i?.ps2Result||'';
  const exit=effectiveAnimalData(i||{}).exitDate||i?.exitDate||'', now=today();
  let controlLabel='', actionable=false;
  if(originGuarantee===null){controlLabel='Origine à qualifier pour savoir si PS2 est requise';actionable=true;}
  if(!ps1Date&&!ps1Result){
    if(ps1Due&&exit&&String(exit)<String(ps1Due)) controlLabel=controlLabel||'Sorti avant l’échéance PS1';
    else if(ps1Due&&String(now)>=String(ps1Due)){controlLabel=`PS1 à faire${ageMonths!=null&&ageMonths<18?' dès 18 mois':''}`;actionable=true;}
    else if(ps1Due) controlLabel=controlLabel||`PS1 à partir du ${fmtDate(ps1Due)}`;
    else {controlLabel=controlLabel||'Date naissance à renseigner pour calculer PS1';actionable=true;}
  }else if(!ps1Date&&ps1Result){controlLabel='PS1 connue · date à renseigner';actionable=true;}
  else if(ps2Required&&!ps2Date&&!ps2Result){
    if(ps2Due&&String(now)>=String(ps2Due)){controlLabel='PS2 à faire (≥9 mois après PS1)';actionable=true;}
    else if(ps2Due) controlLabel=`PS2 à partir du ${fmtDate(ps2Due)}`;
    else {controlLabel='PS2 requise · date PS1 nécessaire pour calculer l’échéance';actionable=true;}
  }else if(ps2Required&&!ps2Date&&ps2Result){controlLabel='PS2 connue · date à renseigner';actionable=true;}
  else if(ps2Required) controlLabel='PS1 + PS2 renseignées';
  else if(originGuarantee===true) controlLabel=ps1Date||ps1Result?'PS1 renseignée · pas de PS2 requise':'PS1 à suivre';
  return{birth,entry,date18m,ageMonths,ageClass,atIntroTestable,ps1Due,ps1Date,ps1Result,originGuarantee,originLabel,ps2Required,ps2RequiredLabel,ps2Due,ps2Date,ps2Result,controlLabel,actionable};
}
function introOriginOptions_v185(v){const n=norm(v||'');return `<option value="" ${!v?'selected':''}>À vérifier</option><option value="Garantie / favorable" ${n.includes('garantie')||n.includes('favorable')?'selected':''}>Garantie / favorable</option><option value="Non Garantie / sans statut" ${n.includes('non garantie')||n.includes('sans statut')||n.includes('assain')?'selected':''}>Non Garantie / sans statut</option>`}

introductionTable=function(rows){if(!rows.length)return'<div class="empty">Aucune introduction enregistrée.</div>';return`<div class="table-tools"><span class="help">Les contrôles sérologiques sont suivis dès 18 mois. PS2 = au moins 9 mois après PS1 si provenance non Garantie.</span><button type="button" class="mini-btn herd-table-reset" data-table-reset="intro">Tout afficher</button></div><div class="table-wrap"><table class="sortable-table" data-table-kind="intro"><thead><tr><th>Animal</th><th>Date introduction</th><th>Âge intro</th><th>18 mois le</th><th>Provenance</th><th>Suivi sérologique</th><th>Présence</th><th>Sortie</th><th>EXCIN AGDS</th><th>Suivi EXCIN</th><th data-nosort="1"></th></tr></thead><tbody>${rows.map(i=>{const e=effectiveAnimalData(i),tc=trackingToClose(i),f=introFollowupInfo_v185(i);return`<tr class="click-row intro-edit ${e.presence==='Présent'?'':'animal-exited-row'}" data-intro-id="${esc(i.id)}" data-presence="${e.presence==='Présent'?'present':'sorti'}" data-open="${trackingOpen(i)?'1':'0'}"><td><strong>${esc(i.animalId||'')}</strong></td><td data-sort-value="${esc(i.entryDate||i.introductionDate||'')}">${fmtDate(i.entryDate||i.introductionDate)}</td><td data-sort-value="${f.ageMonths??999}"><span class="tracking-status ${f.ageMonths!=null&&f.ageMonths>=18?'warn':''}">${esc(f.ageClass)}</span></td><td data-sort-value="${esc(f.date18m||'')}">${fmtDate(f.date18m)}</td><td>${esc(i.origin||'')}<div class="help">${esc(f.originLabel)}</div></td><td><span class="tracking-status ${f.actionable?'warn':''}">${esc(f.controlLabel)}</span>${f.ps1Date?`<div class="help">PS1 ${fmtDate(f.ps1Date)}${f.ps1Result?` · ${esc(f.ps1Result)}`:''}</div>`:''}${f.ps2Date?`<div class="help">PS2 ${fmtDate(f.ps2Date)}${f.ps2Result?` · ${esc(f.ps2Result)}`:''}</div>`:''}</td><td data-sort-value="${e.presence==='Présent'?'0':'1'}">${esc(e.presence)}</td><td data-sort-value="${esc(e.exitDate||'')}">${fmtDate(e.exitDate)}</td><td data-sort-value="${i.excinAgds?'0':'1'}"><label class="inline-check"><input type="checkbox" class="tracking-inline" data-store="introductions" data-id="${esc(i.id)}" data-field="excinAgds" ${i.excinAgds?'checked':''}> ${i.excinAgds?'Oui':'Non'}</label></td><td data-sort-value="${i.excinClosed?'2':tc?'1':'0'}"><label class="inline-check"><input type="checkbox" class="tracking-inline" data-store="introductions" data-id="${esc(i.id)}" data-field="excinClosed" ${i.excinClosed?'checked':''}> ${i.excinClosed?'Déjà clôturé':tc?'À vérifier / clôturer AGDS':'Non clôturé'}</label></td><td><button class="mini-btn intro-edit" data-intro-id="${esc(i.id)}">Modifier</button></td></tr>`}).join('')}</tbody></table></div>`}

openIntroForm=function(defaultEde='',editId=''){if(!ensureWrite())return;const h=herdByEde(defaultEde);if(h&&!norm(h.mode).includes('garantie'))return toast('Les introductions sont suivies uniquement pour les cheptels Garantie');const old=editId?state.introductions.find(x=>String(x.id)===String(editId)):null,i=old||{ede:defaultEde},e=effectiveAnimalData(i),f=introFollowupInfo_v185(i);openModal(`<h2>${old?'Modifier':'Ajouter'} une introduction</h2><div class="form-grid"><div class="field"><label>EDE</label><input id="iEde" value="${esc(i.ede||defaultEde)}"></div><div class="field"><label>N° bovin</label><input id="iAnimal" value="${esc(i.animalId||'')}"></div><div class="field"><label>Date introduction</label><input id="iDate" class="short-date" value="${esc(shortDateValue(i.entryDate||i.introductionDate||''))}" placeholder="JJMMAA"></div><div class="field"><label>Date sortie de cet épisode</label><input id="iExitDate" class="short-date" value="${esc(shortDateValue(i.episodeExitDate||i.exitDate||''))}" placeholder="JJMMAA"><small class="help">Laisser vide si le bovin est toujours présent pour cette introduction.</small></div><div class="field"><label>Date naissance</label><input id="iBirth" class="short-date" value="${esc(shortDateValue(e.birthDate||''))}" placeholder="JJMMAA"></div><div class="field"><label>18 mois le</label><input id="i18" value="${esc(fmtDate(addMonths(e.birthDate,18)))}" readonly></div><div class="field"><label>Âge à l’introduction</label><input id="iAgeIntro" value="${esc(f.ageClass)}" readonly></div><div class="field"><label>Cheptel de provenance</label><input id="iOrigin" value="${esc(i.origin||'')}"></div><div class="field"><label>Statut provenance</label><select id="iOriginStatus">${introOriginOptions_v185(i.originStatus||'')}</select><small class="help">PS2 requise si provenance non Garantie / sans statut.</small></div><div class="field"><label>Date PS1</label><input id="iPs1Date" class="short-date" value="${esc(shortDateValue(i.ps1Date||''))}" placeholder="JJMMAA"></div><div class="field"><label>Résultat PS1</label><input id="iPs1Result" value="${esc(i.ps1Result||i.serology||i.serologyResult||'')}"></div><div class="field"><label>Date PS2</label><input id="iPs2Date" class="short-date" value="${esc(shortDateValue(i.ps2Date||''))}" placeholder="JJMMAA"></div><div class="field"><label>Résultat PS2</label><input id="iPs2Result" value="${esc(i.ps2Result||'')}"></div><div class="field"><label>PCR introduction</label><input id="iPcr" value="${esc(i.pcr||i.pcrResult||'')}"></div><div class="field"><label>Résultat / contrôle libre</label><input id="iResult" value="${esc(i.result||i.control||'')}"></div><div class="field full"><div id="introFollowupPreview" class="info-box">${esc(f.controlLabel)}</div></div><div class="field"><label><input id="iExcinAgds" type="checkbox" ${i.excinAgds?'checked':''}> EXCIN AGDS</label></div><div class="field"><label><input id="iExcinClosed" type="checkbox" ${i.excinClosed?'checked':''}> EXCIN clôturée</label></div><div class="field full"><label>Commentaire</label><textarea id="iComment">${esc(i.comment||'')}</textarea></div></div><div class="actions"><button class="primary" id="saveIntro">Enregistrer</button>${old?'<button class="danger" id="deleteIntro">Supprimer</button>':''}</div>`);bindShortDateInputs($('#modalBody'));const preview=()=>{const tmp={...i,animalId:digits($('#iAnimal').value),entryDate:dateISO($('#iDate').value)||'',episodeExitDate:dateISO($('#iExitDate').value)||'',exitDate:dateISO($('#iExitDate').value)||'',birthDate:dateISO($('#iBirth').value)||'',origin:$('#iOrigin').value.trim(),originStatus:$('#iOriginStatus').value,ps1Date:dateISO($('#iPs1Date').value)||'',ps1Result:$('#iPs1Result').value.trim(),ps2Date:dateISO($('#iPs2Date').value)||'',ps2Result:$('#iPs2Result').value.trim()};const ff=introFollowupInfo_v185(tmp);$('#i18').value=fmtDate(ff.date18m);$('#iAgeIntro').value=ff.ageClass;$('#introFollowupPreview').textContent=ff.controlLabel};const fill=()=>{const a=animalIndex().get(String(digits($('#iAnimal').value)));if(a&&!$('#iBirth').value)$('#iBirth').value=shortDateValue(a.birthDate||'');preview()};['#iAnimal','#iBirth','#iDate','#iExitDate','#iOrigin','#iOriginStatus','#iPs1Date','#iPs1Result','#iPs2Date','#iPs2Result'].forEach(sel=>{const el=$(sel);if(el){el.onchange=fill;el.oninput=preview}});$('#saveIntro').onclick=async()=>{fill();const ede=$('#iEde').value.trim(),animalId=digits($('#iAnimal').value),entryDate=readShortDate('#iDate'),episodeExitDate=readShortDate('#iExitDate'),birthDate=readShortDate('#iBirth'),ps1Date=readShortDate('#iPs1Date'),ps2Date=readShortDate('#iPs2Date');if(entryDate===null||episodeExitDate===null||birthDate===null||ps1Date===null||ps2Date===null)return;if(!ede||!animalId)return toast('EDE et bovin obligatoires');const hh=herdByEde(ede);if(hh&&!norm(hh.mode).includes('garantie'))return toast('Introduction refusée : le cheptel n’est pas en Garantie');if(episodeExitDate&&entryDate&&String(episodeExitDate)<String(entryDate))return toast('La date de sortie ne peut pas être antérieure à la date d’introduction');const closing=$('#iExcinClosed').checked;if(closing&&!episodeExitDate)return toast('Renseigne la date de sortie de cet épisode avant de clôturer l’EXCIN');const obj={...i,id:old?.id||key(ede,animalId,entryDate||Date.now()),ede,animalId,entryDate,episodeExitDate:episodeExitDate||'',exitDate:episodeExitDate||'',presence:episodeExitDate?'Sorti':'Présent',birthDate,origin:$('#iOrigin').value.trim(),originStatus:$('#iOriginStatus').value,ps1Date,ps1Result:$('#iPs1Result').value.trim(),serology:$('#iPs1Result').value.trim(),ps2Date,ps2Result:$('#iPs2Result').value.trim(),pcr:$('#iPcr').value.trim(),result:$('#iResult').value.trim(),excinAgds:$('#iExcinAgds').checked||closing,excinClosed:closing,agdsEventEnd:closing?(episodeExitDate||i.agdsEventEnd||''):(i.agdsEventEnd||''),comment:$('#iComment').value.trim()};await db.put('introductions',obj);state.introductions=await db.all('introductions');await touchHerd(ede,'Introduction / contrôles sérologiques mis à jour');closeModal();render();toast('Introduction enregistrée')};if(old&&$('#deleteIntro'))$('#deleteIntro').onclick=async()=>{if(!confirm('Supprimer cette introduction ?'))return;await db.delete('introductions',old.id);state.introductions=await db.all('introductions');closeModal();render()}}

const memoViewHTML_v185_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v185_base()+`<div class="card"><h2>Contrôles après introduction — règle septembre 2026</h2><ol><li><b>PS1 :</b> tout bovin introduit doit être contrôlé en sérologie dès qu’il atteint 18 mois, quelle que soit la qualification du cheptel de provenance.</li><li><b>Introduit avant 18 mois :</b> Paratu calcule automatiquement la date des 18 mois et signale l’échéance.</li><li><b>PS2 :</b> si le bovin provient d’un cheptel non Garantie / sans statut, prévoir une seconde prise de sang au moins 9 mois après PS1.</li><li>Le récapitulatif Excel du rapprochement des introductions contient l’âge à l’introduction, la classe &lt;18 / ≥18 mois, les échéances PS1/PS2 et une alerte de suivi.</li></ol></div>`};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.85 ===== */


/* ===== v1.2.88 — gestion centralisée PS1 / PS2 des introductions ===== */
const introFollowupInfo_v185_base=introFollowupInfo_v185;
introFollowupInfo_v185=function(i){
  const base=introFollowupInfo_v185_base(i),ov=String(i?.ps2RequiredOverride||'').trim();
  const ps2Required=ov==='Oui'?true:ov==='Non'?false:base.originGuarantee===false;
  const ps2RequiredLabel=ov?`${ov} (manuel)`:(base.originGuarantee===null?'À vérifier':(ps2Required?'Oui':'Non'));
  const ps2Due=ps2Required&&base.ps1Date?addMonths(base.ps1Date,9):'';
  const exit=effectiveAnimalData(i||{}).exitDate||i?.exitDate||'',now=today();
  const alerts=[];
  let actionable=false;
  if(base.originGuarantee===null&&!ov){alerts.push('Origine à qualifier');actionable=true;}
  if(!base.ps1Date){
    if(base.ps1Due&&exit&&String(exit)<String(base.ps1Due))alerts.push('Sorti avant échéance PS1');
    else if(base.ps1Due&&String(now)>=String(base.ps1Due)){alerts.push('PS1 à faire');actionable=true;}
    else if(base.ps1Due)alerts.push(`PS1 à partir du ${fmtDate(base.ps1Due)}`);
    else {alerts.push('Naissance à renseigner pour calculer PS1');actionable=true;}
  }else if(!base.ps1Result){alerts.push('PS1 faite · résultat à renseigner');actionable=true;}
  if(ps2Required&&!base.ps2Date){
    if(ps2Due&&exit&&String(exit)<String(ps2Due))alerts.push('Sorti avant échéance PS2');
    else if(ps2Due&&String(now)>=String(ps2Due)){alerts.push('PS2 à faire');actionable=true;}
    else if(ps2Due)alerts.push(`PS2 à partir du ${fmtDate(ps2Due)}`);
    else {alerts.push('PS2 requise · renseigner PS1 pour calculer +9 mois');actionable=true;}
  }else if(ps2Required&&base.ps2Date&&!base.ps2Result){alerts.push('PS2 faite · résultat à renseigner');actionable=true;}
  if(!alerts.length)alerts.push(ps2Required?'PS1 + PS2 renseignées':'PS1 renseignée · pas de PS2 requise');
  return{...base,ps2Required,ps2RequiredLabel,ps2Due,controlLabel:alerts.join(' · '),actionable,ps2Override:ov};
};

async function migrateIntroFollowupV186(force=false){
  if(!force&&state.meta?.introFollowupMigrationV186)return;
  const ai=animalIndex(),updates=[];
  for(const i of state.introductions){
    let obj=i,changed=false;
    const a=ai.get(String(i.animalId||''));
    if(!i.birthDate&&a?.birthDate){obj={...obj,birthDate:a.birthDate};changed=true;}
    if(!obj.originStatus){
      const originEde=digits(obj.origin||obj.originEde||'');
      const h=originEde?herdByEde(originEde):null;
      if(h){
        const txt=norm(`${h.mode||''} ${h.currentQualification||''} ${h.statusOverride||''}`);
        const status=(txt.includes('garantie')||txt.includes('favorable a')||txt.includes('favorable b'))?'Garantie / favorable':((txt.includes('assain')||txt.includes('plan de maitrise')||txt.includes('sscontrat'))?'Non Garantie / sans statut':'');
        if(status){obj={...obj,originStatus:status};changed=true;}
      }
    }
    if(changed)updates.push(obj);
  }
  if(updates.length){await db.bulkPut('introductions',updates);state.introductions=await db.all('introductions');}
  await setMeta('introFollowupMigrationV186',{date:new Date().toISOString(),updated:updates.length});
}

function introControlCategory_v186(i){
  const f=introFollowupInfo_v185(i),now=today(),exit=effectiveAnimalData(i).exitDate||'';
  if(f.originGuarantee===null&&!f.ps2Override)return'origin';
  if(!f.ps1Date&&f.ps1Due&&(!exit||String(exit)>=String(f.ps1Due))&&String(now)>=String(f.ps1Due))return'ps1';
  if(f.ps2Required&&!f.ps2Date&&f.ps2Due&&(!exit||String(exit)>=String(f.ps2Due))&&String(now)>=String(f.ps2Due))return'ps2';
  if(f.ps2Required&&!f.ps2Date)return'ps2future';
  if(!f.ps1Date)return'ps1future';
  return'done';
}
function introPs2OverrideOptions_v186(v){const s=String(v||'');return `<option value="" ${!s?'selected':''}>Auto</option><option value="Oui" ${s==='Oui'?'selected':''}>Oui</option><option value="Non" ${s==='Non'?'selected':''}>Non</option>`}
function introStatusOptions_v186(v){return introOriginOptions_v185(v)}
function introControlRows_v186(){
  return state.introductions.map(i=>({i,h:herdByEde(i.ede)||{},f:introFollowupInfo_v185(i),cat:introControlCategory_v186(i)}));
}
function introControlPanel_v186(){
  const all=introControlRows_v186(),action=all.filter(x=>x.f.actionable),ps1=all.filter(x=>x.cat==='ps1'),ps2=all.filter(x=>x.cat==='ps2'),origin=all.filter(x=>x.cat==='origin');
  const shown=action.slice(0,500);
  const body=shown.map(({i,h,f,cat})=>`<tr class="intro-control-row" data-intro-id="${esc(i.id)}" data-intro-cat="${esc(cat)}" data-intro-action="${f.actionable?'1':'0'}">
    <td data-sort-value="${esc(digits(i.ede||''))}">${esc(i.ede||'')}<div class="help">${esc(h.name||'')}</div></td>
    <td data-sort-value="${esc(digits(i.animalId||''))}"><strong>${esc(i.animalId||'')}</strong></td>
    <td>${fmtDate(i.entryDate||i.introductionDate)}<div class="help">${esc(f.ageClass)} · 18 mois ${fmtDate(f.date18m)}</div></td>
    <td>${esc(i.origin||'')}<select class="intro-central-field" data-field="originStatus">${introStatusOptions_v186(i.originStatus||'')}</select></td>
    <td><input class="short-date intro-central-field compact-input" data-field="ps1Date" value="${esc(shortDateValue(f.ps1Date||''))}" placeholder="JJMMAA"><input class="intro-central-field compact-input" data-field="ps1Result" value="${esc(f.ps1Result||'')}" placeholder="résultat"></td>
    <td><select class="intro-central-field" data-field="ps2RequiredOverride">${introPs2OverrideOptions_v186(i.ps2RequiredOverride||'')}</select><div class="help">Calcul : ${esc(f.ps2RequiredLabel)}</div></td>
    <td class="intro-ps2-due">${fmtDate(f.ps2Due)}${f.ps2Required&&!f.ps2Due?'<div class="help">PS1 nécessaire</div>':''}</td>
    <td><input class="short-date intro-central-field compact-input" data-field="ps2Date" value="${esc(shortDateValue(f.ps2Date||''))}" placeholder="JJMMAA"><input class="intro-central-field compact-input" data-field="ps2Result" value="${esc(f.ps2Result||'')}" placeholder="résultat"></td>
    <td class="intro-control-alert"><span class="tracking-status ${f.actionable?'warn':''}">${esc(f.controlLabel)}</span></td>
  </tr>`).join('');
  return `<div class="card" id="introControlPanel"><div class="page-head"><div><h2>Contrôles après introduction — gestion centralisée</h2><p>Les introductions déjà importées sont reprises automatiquement : pas besoin de refaire l’import. Tu peux renseigner ici le statut de provenance, PS1, le besoin de PS2 et PS2 sans ouvrir les fiches éleveur.</p></div><div class="actions"><button class="ghost" id="refreshIntroFollowup">Recalculer les introductions existantes</button><button class="primary" id="exportIntroFollowup">Exporter le suivi Excel</button></div></div>
  <div class="grid kpi-grid"><button class="campaign-kpi intro-followup-kpi" data-intro-filter="action"><span>À compléter / contrôler</span><strong>${action.length}</strong></button><button class="campaign-kpi intro-followup-kpi" data-intro-filter="ps1"><span>PS1 à faire</span><strong>${ps1.length}</strong></button><button class="campaign-kpi intro-followup-kpi" data-intro-filter="ps2"><span>PS2 à faire</span><strong>${ps2.length}</strong></button><button class="campaign-kpi intro-followup-kpi" data-intro-filter="origin"><span>Origine à qualifier</span><strong>${origin.length}</strong></button><button class="campaign-kpi intro-followup-kpi" data-intro-filter="all"><span>Toutes introductions</span><strong>${all.length}</strong></button></div>
  <div class="table-tools"><select id="introFollowupFilter"><option value="action">À compléter / contrôler</option><option value="ps1">PS1 à faire maintenant</option><option value="ps2">PS2 à faire maintenant</option><option value="origin">Origine à qualifier</option><option value="all">Toutes les introductions</option></select><span class="help">Clique sur <b>N° cheptel</b> ou <b>N° bovin</b> pour trier croissant / décroissant. Les modifications sont enregistrées directement depuis cette ligne. « PS2 requise » peut rester sur Auto ou être forcée à Oui/Non.</span></div>
  <div class="table-wrap"><table class="sortable-table" data-table-kind="intro-central"><thead><tr><th>N° cheptel (EDE) / éleveur</th><th>N° bovin</th><th>Introduction / âge</th><th>Provenance / statut</th><th>PS1</th><th>PS2 requise</th><th>PS2 à partir du</th><th>PS2</th><th>Alerte</th></tr></thead><tbody id="introFollowupBody">${body||'<tr><td colspan="9">Aucun contrôle d’introduction à compléter.</td></tr>'}</tbody></table></div>${action.length>500?`<p class="help">${action.length-500} autre(s) introduction(s) sont incluses dans l’export Excel. Utilise les filtres pour cibler le travail.</p>`:''}</div>`;
}

async function saveIntroCentralRow_v186(el){
  if(!ensureWrite())return;
  const tr=el.closest('tr[data-intro-id]'),id=tr?.dataset.introId;if(!id)return;
  const idx=state.introductions.findIndex(x=>String(x.id)===String(id));if(idx<0)return;
  let obj={...state.introductions[idx]};
  const field=el.dataset.field,val=el.value;
  if(field==='ps1Date'||field==='ps2Date'){
    const iso=dateISO(val);if(val.trim()&&!iso){toast('Date invalide : utiliser JJMMAA ou JJ/MM/AA');return;}obj[field]=iso||'';
  }else obj[field]=val;
  if(field==='ps1Result')obj.serology=val;
  await db.put('introductions',obj);state.introductions[idx]=obj;await touchHerd(obj.ede,'Suivi PS1 / PS2 introduction mis à jour');
  const f=introFollowupInfo_v185(obj),cat=introControlCategory_v186(obj);tr.dataset.introCat=cat;tr.dataset.introAction=f.actionable?'1':'0';
  const due=tr.querySelector('.intro-ps2-due');if(due)due.innerHTML=`${fmtDate(f.ps2Due)}${f.ps2Required&&!f.ps2Due?'<div class="help">PS1 nécessaire</div>':''}`;
  const alert=tr.querySelector('.intro-control-alert');if(alert)alert.innerHTML=`<span class="tracking-status ${f.actionable?'warn':''}">${esc(f.controlLabel)}</span>`;
  toast('Suivi introduction enregistré');
}
function applyIntroFollowupFilter_v186(value){
  const f=value||'action';
  $$('#introFollowupBody tr.intro-control-row').forEach(tr=>{let show=f==='all'||(f==='action'&&tr.dataset.introAction==='1')||tr.dataset.introCat===f;tr.style.display=show?'':'none'});
}
function exportIntroFollowup_v186(){
  const rows=introControlRows_v186().map(({i,h,f,cat})=>({
    'Département':h.dept||i.dept||'','EDE':i.ede,'Éleveur':h.name||'','N° bovin':i.animalId,'Date introduction':fmtDate(i.entryDate||i.introductionDate),'Date sortie épisode':fmtDate(effectiveAnimalData(i).exitDate),'EXCIN présente':i.excinAgds?'Oui':'Non','EXCIN clôturée':i.excinClosed?'Oui':'Non','Date clôture EXCIN':fmtDate(i.excinClosedAt||i.agdsEventEnd||''),'Date naissance':fmtDate(f.birth),'Âge à introduction (mois)':f.ageMonths??'','Classe âge':f.ageClass,'18 mois le':fmtDate(f.date18m),'Cheptel provenance':i.origin||'','Statut provenance':f.originLabel,'Date PS1':fmtDate(f.ps1Date),'Résultat PS1':f.ps1Result||'','PS2 requise':f.ps2Required?'Oui':'Non','Mode PS2':i.ps2RequiredOverride||'Auto','PS2 à partir du':fmtDate(f.ps2Due),'Date PS2':fmtDate(f.ps2Date),'Résultat PS2':f.ps2Result||'','Alerte / action':f.controlLabel,'Catégorie':cat
  }));
  if(!window.XLSX)return toast('Bibliothèque Excel indisponible');
  const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows.length?rows:[{Info:'Aucune introduction'}]);XLSX.utils.book_append_sheet(wb,ws,'SUIVI_INTRODUCTIONS');XLSX.writeFile(wb,`PTB_suivi_introductions_PS1_PS2_${today()}.xlsx`);toast('Suivi introductions exporté');
}

const agdsControlView_v186_base=views.agdsControl;
views.agdsControl=function(){return agdsControlView_v186_base()+introControlPanel_v186()};
const bindView_v186_base=bindView;
bindView=function(){
  bindView_v186_base();
  if(state.view==='agdsControl'){
    bindShortDateInputs($('#introControlPanel'));
    $$('.intro-central-field').forEach(el=>el.onchange=()=>saveIntroCentralRow_v186(el));
    if($('#introFollowupFilter'))$('#introFollowupFilter').onchange=e=>applyIntroFollowupFilter_v186(e.target.value);
    $$('.intro-followup-kpi').forEach(b=>b.onclick=()=>{const s=$('#introFollowupFilter');if(s){s.value=b.dataset.introFilter||'action';applyIntroFollowupFilter_v186(s.value)}});
    if($('#exportIntroFollowup'))$('#exportIntroFollowup').onclick=exportIntroFollowup_v186;
    if($('#refreshIntroFollowup'))$('#refreshIntroFollowup').onclick=async()=>{await migrateIntroFollowupV186(true);render();toast('Introductions existantes recalculées à partir des données déjà présentes')};
  }
};

const memoViewHTML_v186_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v186_base()+`<div class="card"><h2>Suivi centralisé des introductions</h2><ol><li>Après un import, il n’est pas nécessaire de rouvrir les fiches éleveur : aller dans <b>Contrôle AGDS</b>, cadre <b>Contrôles après introduction</b>.</li><li>Les introductions déjà présentes sont recalculées avec la date de naissance connue dans la base animaux.</li><li>Renseigner directement sur la ligne le <b>statut de provenance</b>, PS1, puis laisser <b>PS2 requise = Auto</b> ou forcer Oui/Non si nécessaire.</li><li>Paratu calcule automatiquement l’échéance <b>PS2 = PS1 + 9 mois</b> et met en évidence PS1/PS2 à faire.</li></ol></div>`};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.88 ===== */

/* v1.2.88 hotfix — chargement à la demande des listes d'introductions pour préserver les performances */
function introControlRowHTML_v186(x){
  const {i,h,f,cat}=x;
  return `<tr class="intro-control-row" data-intro-id="${esc(i.id)}" data-intro-cat="${esc(cat)}" data-intro-action="${f.actionable?'1':'0'}">
    <td data-sort-value="${esc(digits(i.ede||''))}">${esc(i.ede||'')}<div class="help">${esc(h.name||'')}</div></td><td data-sort-value="${esc(digits(i.animalId||''))}"><strong>${esc(i.animalId||'')}</strong></td>
    <td>${fmtDate(i.entryDate||i.introductionDate)}<div class="help">${esc(f.ageClass)} · 18 mois ${fmtDate(f.date18m)}</div></td>
    <td>${esc(i.origin||'')}<select class="intro-central-field" data-field="originStatus">${introStatusOptions_v186(i.originStatus||'')}</select></td>
    <td><input class="short-date intro-central-field compact-input" data-field="ps1Date" value="${esc(shortDateValue(f.ps1Date||''))}" placeholder="JJMMAA"><input class="intro-central-field compact-input" data-field="ps1Result" value="${esc(f.ps1Result||'')}" placeholder="résultat"></td>
    <td><select class="intro-central-field" data-field="ps2RequiredOverride">${introPs2OverrideOptions_v186(i.ps2RequiredOverride||'')}</select><div class="help">Calcul : ${esc(f.ps2RequiredLabel)}</div></td>
    <td class="intro-ps2-due">${fmtDate(f.ps2Due)}${f.ps2Required&&!f.ps2Due?'<div class="help">PS1 nécessaire</div>':''}</td>
    <td><input class="short-date intro-central-field compact-input" data-field="ps2Date" value="${esc(shortDateValue(f.ps2Date||''))}" placeholder="JJMMAA"><input class="intro-central-field compact-input" data-field="ps2Result" value="${esc(f.ps2Result||'')}" placeholder="résultat"></td>
    <td class="intro-control-alert"><span class="tracking-status ${f.actionable?'warn':''}">${esc(f.controlLabel)}</span></td></tr>`;
}
function bindIntroCentralFields_v186(){
  const body=$('#introFollowupBody');if(!body)return;bindShortDateInputs(body);$$('.intro-central-field',body).forEach(el=>el.onchange=()=>saveIntroCentralRow_v186(el));
}
applyIntroFollowupFilter_v186=function(value){
  const f=value||'action',all=introControlRows_v186();
  let selected=f==='all'?all:f==='action'?all.filter(x=>x.f.actionable):all.filter(x=>x.cat===f);
  const tbody=$('#introFollowupBody');if(!tbody)return;
  const cap=f==='all'?1000:500,visible=selected.slice(0,cap);
  tbody.innerHTML=visible.length?visible.map(introControlRowHTML_v186).join(''):'<tr><td colspan="9">Aucune introduction dans ce filtre.</td></tr>';
  bindIntroCentralFields_v186();
  const old=$('#introFollowupLimitNote');if(old)old.remove();
  if(selected.length>cap){const p=document.createElement('p');p.id='introFollowupLimitNote';p.className='help';p.textContent=`${selected.length-cap} ligne(s) supplémentaires ne sont pas affichées pour préserver les performances ; elles restent incluses dans l’export Excel.`;$('#introControlPanel')?.appendChild(p);}
};
const introControlPanel_v186_fast=introControlPanel_v186;
introControlPanel_v186=function(){
  const html=introControlPanel_v186_fast();
  return html;
};
const bindView_v186_fast=bindView;
bindView=function(){
  bindView_v186_fast();
  if(state.view==='agdsControl'){
    // Le panneau est rendu par défaut uniquement avec les éléments à compléter.
    applyIntroFollowupFilter_v186($('#introFollowupFilter')?.value||'action');
  }
};


/* ===== v1.2.88 — T0 file introductions du 21/10/2026 + liste de travail repliée ===== */
const INTRO_WORK_BATCH_20261021_KEYS=new Set(["65022504|8160605586|2025-12-04", "65043522|1221162814|2026-03-10", "65054531|3100565882|2025-11-11", "65054531|6518774825|2025-10-09", "65074539|4814223900|2026-05-20", "65074539|4820071729|2026-05-20", "65074539|4822068483|2026-05-20", "65074539|4822068498|2026-05-20", "65074539|4822068530|2026-05-20", "65074539|4823008562|2026-05-20", "65074539|4825011032|2026-05-20", "65074539|4825011047|2026-05-20", "65074539|4825011054|2026-05-20", "65074539|4825011062|2026-05-20", "65074539|4825011064|2026-05-20", "65074539|4825011066|2026-05-20", "65074539|4825011067|2026-05-20", "65074539|4825011068|2026-05-20", "65074539|4825011069|2026-05-20", "65074539|4825011074|2026-05-20", "65074539|4825011075|2026-05-20", "65089509|6414941615|2026-07-25", "65089509|6510253996|2026-07-18", "65089509|8753844630|2026-06-17", "65092522|6505802008|2025-05-06", "65096504|6505864947|2025-11-15", "65105003|6505728702|2026-06-13", "65105003|6514139937|2026-06-13", "65105003|6515421469|2026-06-13", "65109507|3100574389|2026-08-18", "65110008|0923364237|2026-06-10", "65110008|1118044810|2026-05-02", "65112010|6414344524|2026-04-20", "65125008|6518804308|2025-10-25", "65143502|6505869361|2025-04-25", "65143502|6518854334|2025-12-02", "65143502|6518905428|2025-04-25", "65190018|6518774390|2026-03-04", "65203504|6518562292|2026-06-10", "65203504|6518693083|2026-06-10", "65203504|6518693092|2026-06-10", "65203504|6518975331|2025-04-14", "65216002|6514169796|2026-05-18", "65249526|3100661224|2026-09-14", "65277523|4474720579|2026-03-11", "65277523|6518774181|2025-05-28", "65277523|6518774187|2025-05-28", "65279014|0925426548|2026-03-25", "65290545|6413492190|2026-10-18", "65290545|6518673197|2026-08-24", "65295563|6513049813|2026-10-01", "65295563|6516472056|2026-10-01", "65310011|4747547739|2025-04-16", "65310011|6518915318|2025-12-08", "65310027|6505546965|2026-04-22", "65310027|6505873245|2025-01-30", "65310027|6505873247|2025-01-30", "65310027|6514089251|2026-09-09", "65310027|6518653322|2025-12-08", "65319529|1225045742|2026-07-01", "65320503|3610125126|2025-12-03", "65322031|6505724280|2026-07-05", "65322031|6505876607|2025-04-26", "65322043|8160624142|2026-04-10", "65322043|8160664906|2026-04-10", "65329579|6518724837|2026-03-14", "65334526|6518025393|2026-06-19", "65334526|6518744188|2026-06-19", "65344038|6415160854|2026-05-02", "65353011|3100494448|2026-04-21", "65353011|3100494481|2026-04-21", "65353011|3100513432|2026-04-21", "65353011|6513968416|2026-03-25", "65353011|6513968422|2026-03-25", "65353011|6513968429|2026-03-25", "65353011|6513968440|2026-03-25", "65353011|6515361189|2026-03-26", "65353021|6518724078|2026-04-01", "65366506|6518704357|2024-09-09", "65366506|6518704359|2024-09-09", "65366506|6518704360|2024-09-09", "65366506|6518754298|2024-11-21", "65366506|6518754299|2024-11-21", "65366506|6518754321|2024-11-21", "65366506|6518754325|2024-11-21", "65366506|6518754328|2024-11-21", "65366506|6518754333|2024-11-21", "65366520|6515401759|2026-09-08", "65389004|6518714830|2026-04-21", "65389004|8160505591|2026-10-12", "65392032|6518774039|2025-01-27", "65392032|6518774040|2025-01-27", "65392032|6518774042|2025-01-27", "65426013|6513038897|2026-08-16", "65453001|6505872646|2026-03-10", "65453001|6505872673|2026-03-10", "65453001|6505872683|2026-03-10", "65465004|4004475298|2026-03-27", "65465004|4004513669|2026-07-06", "65465004|4004513676|2026-07-06", "65465004|4004530175|2025-04-24", "65465004|4004530177|2025-04-24", "65465009|3222629317|2026-06-10", "65465009|6516502316|2026-10-17"]);
const INTRO_WORK_BATCH_20261021_PAIRS=new Set(["65022504|8160605586", "65043522|1221162814", "65054531|3100565882", "65054531|6518774825", "65074539|4814223900", "65074539|4820071729", "65074539|4822068483", "65074539|4822068498", "65074539|4822068530", "65074539|4823008562", "65074539|4825011032", "65074539|4825011047", "65074539|4825011054", "65074539|4825011062", "65074539|4825011064", "65074539|4825011066", "65074539|4825011067", "65074539|4825011068", "65074539|4825011069", "65074539|4825011074", "65074539|4825011075", "65089509|6414941615", "65089509|6510253996", "65089509|8753844630", "65092522|6505802008", "65096504|6505864947", "65105003|6505728702", "65105003|6514139937", "65105003|6515421469", "65109507|3100574389", "65110008|0923364237", "65110008|1118044810", "65112010|6414344524", "65125008|6518804308", "65143502|6505869361", "65143502|6518854334", "65143502|6518905428", "65190018|6518774390", "65203504|6518562292", "65203504|6518693083", "65203504|6518693092", "65203504|6518975331", "65216002|6514169796", "65249526|3100661224", "65277523|4474720579", "65277523|6518774181", "65277523|6518774187", "65279014|0925426548", "65290545|6413492190", "65290545|6518673197", "65295563|6513049813", "65295563|6516472056", "65310011|4747547739", "65310011|6518915318", "65310027|6505546965", "65310027|6505873245", "65310027|6505873247", "65310027|6514089251", "65310027|6518653322", "65319529|1225045742", "65320503|3610125126", "65322031|6505724280", "65322031|6505876607", "65322043|8160624142", "65322043|8160664906", "65329579|6518724837", "65334526|6518025393", "65334526|6518744188", "65344038|6415160854", "65353011|3100494448", "65353011|3100494481", "65353011|3100513432", "65353011|6513968416", "65353011|6513968422", "65353011|6513968429", "65353011|6513968440", "65353011|6515361189", "65353021|6518724078", "65366506|6518704357", "65366506|6518704359", "65366506|6518704360", "65366506|6518754298", "65366506|6518754299", "65366506|6518754321", "65366506|6518754325", "65366506|6518754328", "65366506|6518754333", "65366520|6515401759", "65389004|6518714830", "65389004|8160505591", "65392032|6518774039", "65392032|6518774040", "65392032|6518774042", "65426013|6513038897", "65453001|6505872646", "65453001|6505872673", "65453001|6505872683", "65465004|4004475298", "65465004|4004513669", "65465004|4004513676", "65465004|4004530175", "65465004|4004530177", "65465009|3222629317", "65465009|6516502316"]);
function introWorkKey_v187(i){
  return `${digits(i?.ede||'')}|${digits(i?.animalId||'')}|${dateISO(i?.entryDate||i?.introductionDate||'')}`;
}
function introWorkPair_v187(i){
  return `${digits(i?.ede||'')}|${digits(i?.animalId||'')}`;
}
function introIsMorningBatch_v187(i){
  const k=introWorkKey_v187(i);
  if(INTRO_WORK_BATCH_20261021_KEYS.has(k))return true;
  const d=dateISO(i?.entryDate||i?.introductionDate||'');
  return !d&&INTRO_WORK_BATCH_20261021_PAIRS.has(introWorkPair_v187(i));
}
async function migrateIntroWorkQueueV187(){
  if(state.meta?.introWorkQueueBaselineV187)return;
  const updates=[];
  for(const i of state.introductions){
    const keep=introIsMorningBatch_v187(i);
    const wantedBaseline=!keep;
    if(!!i.introWorkBaselineV187!==wantedBaseline || (keep&&i.agdsReviewBaselineV157)){
      updates.push({...i,
        introWorkBaselineV187:wantedBaseline,
        introWorkBatchDateV187:keep?'2026-10-21':(i.introWorkBatchDateV187||''),
        ...(keep?{agdsReviewBaselineV157:false}:{})
      });
    }
  }
  if(updates.length){
    await db.bulkPut('introductions',updates);
    state.introductions=await db.all('introductions');
  }
  await setMeta('introWorkQueueBaselineV187',{date:new Date().toISOString(),morningBatchKeys:INTRO_WORK_BATCH_20261021_KEYS.size,updated:updates.length});
}

const introControlRows_v187_base=introControlRows_v186;
introControlRows_v186=function(){
  return introControlRows_v187_base().map(x=>{
    const workActive=!x.i?.introWorkBaselineV187;
    return {...x,workActive,f:{...x.f,actionable:workActive&&x.f.actionable},cat:workActive?x.cat:'baseline'};
  });
};

const agdsControlRows_v187_base=agdsControlRows;
agdsControlRows=function(){
  const activeIntroIds=new Set(state.introductions.filter(i=>!i.introWorkBaselineV187).map(i=>String(i.id)));
  return agdsControlRows_v187_base().filter(r=>r.code!=='EXCIN'||activeIntroIds.has(String(r.id)));
};

applyIntroFollowupFilter_v186=function(value){
  const f=value||'action',all=introControlRows_v186();
  let selected=f==='all'?all:
    f==='action'?all.filter(x=>x.workActive&&x.f.actionable):
    all.filter(x=>x.workActive&&x.cat===f);
  const tbody=$('#introFollowupBody');if(!tbody)return;
  const cap=f==='all'?1000:500,visible=selected.slice(0,cap);
  tbody.innerHTML=visible.length?visible.map(introControlRowHTML_v186).join(''):'<tr><td colspan="9">Aucune introduction dans ce filtre.</td></tr>';
  bindIntroCentralFields_v186();
  const old=$('#introFollowupLimitNote');if(old)old.remove();
  if(selected.length>cap){const p=document.createElement('p');p.id='introFollowupLimitNote';p.className='help';p.textContent=`${selected.length-cap} ligne(s) supplémentaires ne sont pas affichées pour préserver les performances ; elles restent incluses dans l’export Excel.`;$('#introControlPanel')?.appendChild(p);}
};

function foldAgdsWorkListV187(){
  if(state.view!=='agdsControl')return;
  const h2=$$('h2').find(el=>String(el.textContent||'').trim()==='Liste de travail');
  const card=h2?.closest('.card');
  if(!card||card.closest('details.work-list-details-v187'))return;
  const details=document.createElement('details');
  details.className='work-list-details-v187';
  details.style.margin='0 0 16px';
  const summary=document.createElement('summary');
  summary.style.cursor='pointer';
  summary.style.fontWeight='700';
  summary.style.fontSize='1.1rem';
  summary.style.padding='14px 16px';
  summary.style.background='#fff';
  summary.style.border='1px solid #dfe4ea';
  summary.style.borderRadius='12px';
  summary.textContent='Liste de travail — cliquer pour afficher';
  card.parentNode.insertBefore(details,card);
  details.appendChild(summary);
  details.appendChild(card);
  card.style.marginTop='10px';
}

const bindView_v187_base=bindView;
bindView=function(){
  bindView_v187_base();
  if(state.view==='agdsControl')foldAgdsWorkListV187();
};

const memoViewHTML_v187_base=memoViewHTML;
memoViewHTML=function(){
  return memoViewHTML_v187_base()+`<div class="card"><h2>File introductions — T0 du 21/10/2026</h2><p>Les anciennes introductions présentes avant le rapprochement du 21/10/2026 sont conservées dans l'historique mais ne remontent plus dans « À compléter / contrôler ». Le lot importé le 21/10/2026 reste actif. Tout nouvel import d'introductions réactive automatiquement les lignes qu'il contient.</p></div>`;
};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.88 ===== */


/* ===== v1.2.88 — tris N° cheptel / N° bovin dans Contrôle AGDS et suivi introductions ===== */

/* ===== v1.2.90 — contrôles PS1/PS2 uniquement pour les cheptels receveurs en Garantie ===== */
function introReceivingHerdIsGuarantee_v189(i){
  const h=herdByEde(i?.ede);
  if(!h)return false;
  const c=currentCampaignRecord(i?.ede)||{};
  return norm(effectiveHerdMode(h,c)).includes('garantie');
}
const introControlRows_v189_base=introControlRows_v186;
introControlRows_v186=function(){
  return introControlRows_v189_base().filter(x=>introReceivingHerdIsGuarantee_v189(x.i));
};
const exportIntroFollowup_v189_base=exportIntroFollowup_v186;
exportIntroFollowup_v186=function(){
  return exportIntroFollowup_v189_base();
};
const memoViewHTML_v189_base=memoViewHTML;
memoViewHTML=function(){
  return memoViewHTML_v189_base()+`<div class="card"><h2>Contrôles d'introduction : périmètre Garantie</h2><p>Les alertes PS1 / PS2 liées au cahier des charges sont calculées uniquement pour les <b>cheptels receveurs en Garantie</b>. Les introductions des cheptels en Assainissement restent conservées dans l'historique mais ne remontent pas dans cette file de travail.</p></div>`;
};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.90 ===== */

/* ===== v1.2.90 — vérification en masse descendants / EXCME ===== */
function descendantBulkRows_v190(){
  return state.descendants.map(d=>{
    const h=herdByEde(d.ede)||{},e=effectiveAnimalData(d),toClose=trackingToClose(d),open=trackingOpen(d);
    let cat='done';
    if(open&&toClose)cat='close';
    else if(open&&!d.excinAgds)cat='missing';
    else if(open)cat='verify';
    return {d,h,e,toClose,open,cat};
  });
}
function descendantBulkRowHTML_v190(x){
  const {d,h,e,toClose,open,cat}=x;
  return `<tr class="desc-bulk-row ${e.presence==='Présent'?'':'animal-exited-row'}" data-desc-bulk-id="${esc(d.id)}" data-desc-bulk-cat="${esc(cat)}">
    <td data-nosort="1"><input type="checkbox" class="desc-bulk-select" aria-label="Sélectionner ce descendant"></td>
    <td data-sort-value="${esc(digits(d.ede||''))}"><strong>${esc(d.ede||'')}</strong><div class="help">${esc(h.name||'')}</div></td>
    <td data-sort-value="${esc(digits(e.motherId||d.motherId||''))}">${esc(e.motherId||d.motherId||'')}</td>
    <td data-sort-value="${esc(digits(d.animalId||''))}"><strong>${esc(d.animalId||'')}</strong></td>
    <td data-sort-value="${esc(e.birthDate||'')}">${fmtDate(e.birthDate)}</td>
    <td data-sort-value="${e.presence==='Présent'?'0':'1'}">${esc(e.presence||'')}</td>
    <td data-sort-value="${esc(e.exitDate||'')}">${fmtDate(e.exitDate)}</td>
    <td>${esc(d.result||d.control||d.comment||'')}</td>
    <td data-nosort="1"><label class="inline-check"><input type="checkbox" class="desc-bulk-inline" data-field="excinAgds" ${d.excinAgds?'checked':''}> ${d.excinAgds?'Oui':'Non'}</label></td>
    <td data-nosort="1"><label class="inline-check"><input type="checkbox" class="desc-bulk-inline" data-field="excinClosed" ${d.excinClosed?'checked':''}> ${d.excinClosed?'Clôturé':toClose?'À clôturer':'Ouvert'}</label></td>
    <td><span class="tracking-status ${cat==='close'||cat==='missing'?'warn':''}">${cat==='close'?'Clôturable':cat==='missing'?'EXCME absent AGDS':cat==='verify'?'À vérifier':'Clôturé'}</span></td>
  </tr>`;
}
function descendantBulkPanel_v190(){
  const all=descendantBulkRows_v190(),open=all.filter(x=>x.open),close=all.filter(x=>x.cat==='close'),missing=all.filter(x=>x.cat==='missing'),verify=all.filter(x=>x.cat==='verify');
  return `<details class="card" id="descBulkPanel"><summary style="cursor:pointer;font-weight:700;font-size:1.05rem">Descendants / EXCME — vérification en masse (${open.length} ouvert(s))</summary>
    <div style="margin-top:14px"><p class="help">Permet de traiter plusieurs descendants sans ouvrir les fiches éleveur. Sélectionne les lignes voulues puis utilise une action en masse.</p>
    <div class="grid kpi-grid"><button class="campaign-kpi desc-bulk-kpi" data-desc-bulk-filter="open"><span>Ouverts</span><strong>${open.length}</strong></button><button class="campaign-kpi desc-bulk-kpi" data-desc-bulk-filter="close"><span>Clôturables</span><strong>${close.length}</strong></button><button class="campaign-kpi desc-bulk-kpi" data-desc-bulk-filter="missing"><span>EXCME absent AGDS</span><strong>${missing.length}</strong></button><button class="campaign-kpi desc-bulk-kpi" data-desc-bulk-filter="verify"><span>À vérifier</span><strong>${verify.length}</strong></button><button class="campaign-kpi desc-bulk-kpi" data-desc-bulk-filter="all"><span>Tous</span><strong>${all.length}</strong></button></div>
    <div class="table-tools"><select id="descBulkFilter"><option value="open">Ouverts</option><option value="close">Clôturables</option><option value="missing">EXCME absent AGDS</option><option value="verify">À vérifier</option><option value="all">Tous les descendants</option></select><button class="ghost" id="descBulkSelectVisible">Sélectionner les visibles</button><button class="ghost" id="descBulkClearSelection">Tout désélectionner</button></div>
    <div class="actions" style="margin:10px 0"><button class="ghost desc-bulk-action" data-action="agdsOn">EXCME AGDS = Oui</button><button class="ghost desc-bulk-action" data-action="agdsOff">EXCME AGDS = Non</button><button class="primary desc-bulk-action" data-action="close">Clôturer les sélectionnés</button><button class="ghost desc-bulk-action" data-action="reopen">Rouvrir les sélectionnés</button></div>
    <div class="table-wrap"><table class="sortable-table" data-table-kind="desc-bulk"><thead><tr><th data-nosort="1"></th><th>N° cheptel</th><th>N° mère</th><th>N° bovin</th><th>Naissance</th><th>Présence</th><th>Sortie</th><th>Contrôle / résultat</th><th data-nosort="1">EXCME AGDS</th><th data-nosort="1">Suivi EXCME</th><th>État</th></tr></thead><tbody id="descBulkBody"></tbody></table></div>
    <p class="help" id="descBulkCount"></p></div></details>`;
}
function descendantBulkSelectedIds_v190(){
  return $$('#descBulkBody tr.desc-bulk-row').filter(tr=>tr.style.display!=='none'&&tr.querySelector('.desc-bulk-select')?.checked).map(tr=>tr.dataset.descBulkId);
}
function renderDescBulkRows_v190(filter){
  const f=filter||'open',all=descendantBulkRows_v190();
  let selected=f==='all'?all:f==='open'?all.filter(x=>x.open):all.filter(x=>x.cat===f);
  const tbody=$('#descBulkBody');if(!tbody)return;
  const cap=1000,visible=selected.slice(0,cap);
  tbody.innerHTML=visible.length?visible.map(descendantBulkRowHTML_v190).join(''):'<tr><td colspan="11">Aucun descendant dans ce filtre.</td></tr>';
  const count=$('#descBulkCount');if(count)count.textContent=`${selected.length} ligne(s)${selected.length>cap?` · ${selected.length-cap} non affichée(s) pour préserver les performances`:''}`;
  $$('.desc-bulk-inline',tbody).forEach(el=>el.onchange=()=>saveDescBulkInline_v190(el));
  if(typeof enhanceSortableTables==='function')enhanceSortableTables(tbody);
}
async function saveDescBulkInline_v190(input){
  if(!ensureWrite()){input.checked=!input.checked;return;}
  const tr=input.closest('tr[data-desc-bulk-id]'),id=tr?.dataset.descBulkId,idx=state.descendants.findIndex(x=>String(x.id)===String(id));if(idx<0)return;
  const field=input.dataset.field,obj={...state.descendants[idx],[field]:input.checked};
  if(field==='excinClosed'&&input.checked)obj.excinAgds=true;
  await db.put('descendants',obj);state.descendants[idx]=obj;await touchHerd(obj.ede,'Suivi EXCME mis à jour en contrôle centralisé');
  renderDescBulkRows_v190($('#descBulkFilter')?.value||'open');toast('Descendant mis à jour');
}
async function applyDescBulkAction_v190(action){
  if(!ensureWrite())return;
  const ids=descendantBulkSelectedIds_v190();if(!ids.length)return toast('Sélectionne au moins un descendant');
  const idSet=new Set(ids.map(String)),updates=[],edes=new Set();
  for(const d of state.descendants){
    if(!idSet.has(String(d.id)))continue;
    let obj={...d};
    if(action==='agdsOn')obj.excinAgds=true;
    if(action==='agdsOff'){obj.excinAgds=false;if(obj.excinClosed)obj.excinClosed=false;}
    if(action==='close'){obj.excinClosed=true;obj.excinAgds=true;}
    if(action==='reopen')obj.excinClosed=false;
    updates.push(obj);edes.add(String(obj.ede||''));
  }
  if(!updates.length)return;
  await db.bulkPut('descendants',updates);state.descendants=await db.all('descendants');
  for(const ede of edes)await touchHerd(ede,'Suivi EXCME mis à jour en masse');
  renderDescBulkRows_v190($('#descBulkFilter')?.value||'open');
  toast(`${updates.length} descendant(s) mis à jour`);
}
function bindDescBulkPanel_v190(){
  if(!$('#descBulkPanel'))return;
  const load=()=>{const body=$('#descBulkBody');if(body&&!body.children.length)renderDescBulkRows_v190($('#descBulkFilter')?.value||'open');};
  $('#descBulkPanel').addEventListener('toggle',()=>{if($('#descBulkPanel').open)load()});
  if($('#descBulkFilter'))$('#descBulkFilter').onchange=e=>renderDescBulkRows_v190(e.target.value);
  $$('.desc-bulk-kpi').forEach(b=>b.onclick=()=>{const s=$('#descBulkFilter');if(s){s.value=b.dataset.descBulkFilter||'open';renderDescBulkRows_v190(s.value);$('#descBulkPanel').open=true;}});
  if($('#descBulkSelectVisible'))$('#descBulkSelectVisible').onclick=()=>{$$('#descBulkBody tr.desc-bulk-row').forEach(tr=>{if(tr.style.display!=='none'){const c=tr.querySelector('.desc-bulk-select');if(c)c.checked=true;}})};
  if($('#descBulkClearSelection'))$('#descBulkClearSelection').onclick=()=>$$('.desc-bulk-select').forEach(c=>c.checked=false);
  $$('.desc-bulk-action').forEach(b=>b.onclick=()=>applyDescBulkAction_v190(b.dataset.action));
}
const agdsControlView_v190_base=views.agdsControl;
views.agdsControl=function(){return agdsControlView_v190_base()+descendantBulkPanel_v190()};
const bindView_v190_base=bindView;
bindView=function(){bindView_v190_base();if(state.view==='agdsControl')bindDescBulkPanel_v190();};
const memoViewHTML_v190_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v190_base()+`<div class="card"><h2>Vérification en masse des descendants</h2><p>Dans <b>Contrôle AGDS</b>, le cadre <b>Descendants / EXCME — vérification en masse</b> permet de sélectionner plusieurs descendants et de marquer en une fois EXCME présent, clôturé ou rouvert. La liste est repliée par défaut et n'est chargée que lorsqu'elle est ouverte.</p></div>`};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.90 ===== */


/* ===== v1.2.91 — descendants regroupés par mère sur la fiche éleveur ===== */
function descendantMotherResolver_v191(rows){
  const bySuffix=new Map(),ede=String(rows?.[0]?.ede||state.selectedHerd||'');
  const add=(id,srcEde)=>{
    const n=digits(id||''); if(n.length<8) return;
    if(ede && srcEde && String(srcEde)!==ede) return;
    const suf=n.slice(-4); if(!bySuffix.has(suf)) bySuffix.set(suf,new Set()); bySuffix.get(suf).add(n);
  };
  (rows||[]).forEach(d=>{const e=effectiveAnimalData(d);add(e.motherId||d.motherId,d.ede)});
  state.nonnegatives.forEach(n=>add(n.animalId,n.ede));
  state.animals.forEach(a=>add(a.animalId,a.ede));
  const resolve=raw=>{
    const n=digits(raw||''); if(!n)return '';
    if(n.length>=8)return n;
    if(n.length===4){const set=bySuffix.get(n);if(set&&set.size===1)return [...set][0];}
    return n;
  };
  return resolve;
}
function descendantMotherGroups_v191(rows){
  const resolve=descendantMotherResolver_v191(rows),groups=new Map();
  for(const d of (rows||[])){
    const e=effectiveAnimalData(d),raw=digits(e.motherId||d.motherId||''),key=resolve(raw)||raw||'Sans mère';
    if(!groups.has(key))groups.set(key,{key,items:[],aliases:new Set()});
    const g=groups.get(key);g.items.push({d,e,raw});if(raw&&raw!==key)g.aliases.add(raw);
  }
  return [...groups.values()].sort((a,b)=>String(a.key).localeCompare(String(b.key),'fr',{numeric:true,sensitivity:'base'})).map(g=>{
    g.items.sort((a,b)=>String(a.e.birthDate||'9999').localeCompare(String(b.e.birthDate||'9999'))||String(a.d.animalId||'').localeCompare(String(b.d.animalId||''),'fr',{numeric:true}));
    return g;
  });
}
descendantTable=function(rows){
  if(!rows.length)return'<div class="empty">Aucun descendant enregistré.</div>';
  const groups=descendantMotherGroups_v191(rows),ai=animalIndex();
  const body=groups.map((g,gi)=>{
    const ma=ai.get(String(g.key||''))||{},motherExit=ma.exitDate||'',aliases=[...g.aliases],work=ma.workNo||aliases[0]||'',motherName=ma.name||'';
    return g.items.map(({d,e},idx)=>{
      const tc=trackingToClose(d),first=idx===0,last=idx===g.items.length-1;
      const groupClass=`mother-family-${gi%2?'odd':'even'} ${first?'mother-family-start':''} ${last?'mother-family-end':''}`;
      const motherCell=first?`<td rowspan="${g.items.length}" class="mother-family-cell ${motherExit?'mother-exited-cell':''}" ${motherExit?`title="Mère sortie le ${esc(fmtDate(motherExit))}"`:''}><div class="mother-family-id"><strong>${esc(g.key||'Non renseignée')}</strong>${work?`<small>N° travail ${esc(work)}</small>`:''}${motherName?`<small>${esc(motherName)}</small>`:''}<span>${g.items.length} descendant${g.items.length>1?'s':''}</span>${motherExit?`<small>Sortie ${fmtDate(motherExit)}</small>`:''}</div></td>`:'';
      return `<tr class="click-row desc-edit ${groupClass} ${e.presence==='Présent'?'':'animal-exited-row'}" data-desc-id="${esc(d.id)}" data-presence="${e.presence==='Présent'?'present':'sorti'}" data-open="${trackingOpen(d)?'1':'0'}"><td>${esc(d.campaign||'')}</td>${motherCell}<td><strong>${esc(d.animalId||'')}</strong></td><td>${fmtDate(e.birthDate)}</td><td>${esc(e.presence)}</td><td>${fmtDate(e.exitDate)}</td><td>${esc(d.result||d.control||d.comment||'')}</td><td><label class="inline-check"><input type="checkbox" class="tracking-inline" data-store="descendants" data-id="${esc(d.id)}" data-field="excinAgds" ${d.excinAgds?'checked':''}> ${d.excinAgds?'Oui':'Non'}</label></td><td><label class="inline-check"><input type="checkbox" class="tracking-inline" data-store="descendants" data-id="${esc(d.id)}" data-field="excinClosed" ${d.excinClosed?'checked':''}> ${d.excinClosed?'Déjà clôturé':tc?'À vérifier / clôturer AGDS':'Non clôturé'}</label></td><td><button class="mini-btn desc-edit" data-desc-id="${esc(d.id)}">Modifier</button></td></tr>`;
    }).join('');
  }).join('');
  return `<div class="table-tools"><span class="help"><b>Vue regroupée par mère.</b> Les n° de travail à 4 chiffres sont rapprochés automatiquement du n° bovin complet quand la correspondance est unique dans le cheptel.</span><button type="button" class="mini-btn herd-table-reset" data-table-reset="desc">Tout afficher</button></div><div class="table-wrap"><table class="desc-family-table" data-table-kind="desc"><thead><tr><th>Campagne</th><th>Mère</th><th>Descendant</th><th>Naissance</th><th>Présence</th><th>Sortie</th><th>Contrôle</th><th>EXCME AGDS</th><th>Suivi EXCME</th><th></th></tr></thead><tbody>${body}</tbody></table></div>`;
};
/* ===== fin v1.2.91 ===== */


/* ===== v1.2.92 — rapprochement EXCME depuis export global animaux AGDS + identité éleveur sticky ===== */
function excmeEventFromAnimalRow_v192(r){
  const eventEde=digits(pickContains(r,'numero exploitation','excme')||pickContains(r,'exploitation de realisation','excme'));
  const start=parseFrenchDate(pickContains(r,'date debut','excme'));
  const end=parseFrenchDate(pickContains(r,'date fin','excme'));
  const info=String(pickContains(r,'informations','excme')||'').trim();
  return{eventEde,start,end,info,present:!!(eventEde||start||end||info)};
}
async function reconcileDescendantsFromAnimalRows_v192(rows,dept){
  const desc=await db.all('descendants');
  const exact=new Map(),byAnimal=new Map();
  for(const d of desc){
    if(Number(d.dept||herdByEde(d.ede)?.dept||0)!==Number(dept))continue;
    exact.set(`${String(d.ede||'')}|${String(d.animalId||'')}`,d);
    const k=String(d.animalId||'');if(k){if(!byAnimal.has(k))byAnimal.set(k,[]);byAnimal.get(k).push(d)}
  }
  let events=0,closed=0,opened=0,matched=0;
  const touched=new Map();
  for(const r of rows){
    const animalId=digits(pick(r,'Identifiant bovin'));if(!animalId)continue;
    const e=excmeEventFromAnimalRow_v192(r);if(!e.present)continue;
    events++;
    const currentEde=digits(pick(r,'Exploitation'));
    let d=exact.get(`${e.eventEde||currentEde}|${animalId}`)||exact.get(`${currentEde}|${animalId}`);
    if(!d){const candidates=byAnimal.get(animalId)||[];if(candidates.length===1)d=candidates[0]}
    if(!d)continue;
    matched++;
    const obj={...d,excinAgds:true,agdsEventCode:'EXCME',agdsEventStart:e.start||d.agdsEventStart||'',agdsEventEnd:e.end||'',agdsEventInfo:e.info||d.agdsEventInfo||'',agdsSeenSource:`Export global animaux AGDS ${new Date().toLocaleDateString('fr-FR')}`,agdsLastCheckedAt:new Date().toISOString()};
    if(e.end){
      if(!d.excinClosed)closed++;
      obj.excinClosed=true;
      obj.agdsClosureBaseline=true;
      obj.agdsClosureBaselineAt=new Date().toISOString();
      obj.agdsClosureBaselineSig=closureCandidateSignature(obj);
    }else{
      if(d.excinClosed)opened++;
      obj.excinClosed=false;
      obj.agdsClosureBaseline=false;
      obj.agdsClosureBaselineSig='';
    }
    touched.set(String(obj.id),obj);
  }
  if(touched.size)await db.bulkPut('descendants',[...touched.values()]);
  await setMeta('lastExcmeGlobalReconcileV192',{dept:Number(dept),date:new Date().toISOString(),events,matched,closed,opened});
  return{events,matched,closed,opened};
}
importAnimals=async function(file,dept){
  const text=await file.text(),rows=parseDelimited(text);
  const arr=rows.map((r,i)=>{const animalId=digits(pick(r,'Identifiant bovin'));if(!animalId)return null;const exitDate=parseFrenchDate(pick(r,'Date sortie'));const code=pick(r,'Cause de sortie');const cm={E:'Élevage',B:'Boucherie',M:'Mort',H:'Héritage',C:'Autoconsommation'};return{id:key(dept,animalId),dept,animalId,motherId:digits(pick(r,'Numéro mère')),ede:digits(pick(r,'Exploitation')),birthDate:parseFrenchDate(pick(r,'Date naissance')),exitDate,presence:exitDate?'Sorti':'Présent',exitCause:cm[code]||code,workNo:pick(r,'Numéro travail'),name:pick(r,'Nom'),sex:pick(r,'Sexe'),raw:r}}).filter(Boolean);
  const old=state.animals.filter(a=>Number(a.dept)!==Number(dept));
  await db.clear('animals');await db.bulkPut('animals',[...old,...arr]);
  const rec=await reconcileDescendantsFromAnimalRows_v192(rows,dept);
  toast(`Animaux ${dept} importés · EXCME : ${rec.matched} rapproché(s), ${rec.closed} clôture(s) reprise(s) depuis AGDS${rec.opened?`, ${rec.opened} rouvert(s)`:''}`);
};
const memoViewHTML_v192_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v192_base()+`<div class="card"><h2>Rapprochement EXCME depuis l’export global animaux</h2><p>Quand tu exportes depuis Paratu les bovins connus puis que tu les réinterroges dans AGDS, réimporte le fichier dans <b>Animaux 32</b> ou <b>Animaux 65</b>. Paratu lit l’événement EXCME : une <b>date de fin EXCME</b> clôture automatiquement le suivi ; un EXCME présent sans date de fin reste ouvert. Cela évite de reprendre manuellement tout l’historique.</p></div>`};
/* ===== fin v1.2.92 ===== */


/* ===== v1.2.95 — export AGDS ciblé sur les bovins encore présents dans Paratu ===== */
function presentParatuAnimalRowsForDept_v193(dept){
  dept=Number(dept);
  const herdSet=new Set(engagedHerds().filter(h=>Number(h.dept)===dept).map(h=>String(h.ede||'')));
  const byId=new Map(),ai=animalIndex();
  const add=(src,kind)=>{
    const id=String(src?.animalId||'').trim(),ede=String(src?.ede||'').trim();
    if(!id||!ede||!herdSet.has(ede))return;
    const eff=effectiveAnimalData(src||{});
    if(eff.presence!=='Présent')return;
    const a=ai.get(id)||{};
    let row=byId.get(id);
    if(!row){
      const h=herdByEde(ede)||{};
      row={
        'Département':dept,
        'EDE':ede,
        'Éleveur':h.name||'',
        'N° bovin':id,
        'N° travail':a.workNo||src.workNo||'',
        'Nom':a.name||src.name||'',
        'Sexe':a.sex||src.sex||'',
        'Date naissance':fmtDate(eff.birthDate||a.birthDate||src.birthDate),
        'Présence':'Présent',
        'Sources Paratu':new Set()
      };
      byId.set(id,row);
    }
    row['Sources Paratu'].add(kind);
  };
  for(const a of state.animals)add(a,'Base animaux');
  for(const n of state.nonnegatives)add(n,'Non négatif');
  for(const d of state.descendants)add(d,'Descendant / EXCME');
  for(const i of state.introductions)add(i,'Introduction / EXCIN');
  return [...byId.values()].map(r=>({...r,'Sources Paratu':[...r['Sources Paratu']].join(' + ')}))
    .sort((a,b)=>String(a.EDE).localeCompare(String(b.EDE),'fr',{numeric:true})||String(a['N° bovin']).localeCompare(String(b['N° bovin']),'fr',{numeric:true}));
}
function exportPresentParatuAnimalsExcel_v193(dept){
  const rows=presentParatuAnimalRowsForDept_v193(dept);
  if(!window.XLSX)return toast('Bibliothèque Excel indisponible');
  const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows.length?rows:[{Info:'Aucun bovin encore présent dans Paratu pour les engagés de ce département'}]);
  XLSX.utils.book_append_sheet(wb,ws,`PRESENTS_PARATU_${dept}`);
  XLSX.writeFile(wb,`PTB_bovins_presents_Paratu_${dept}_${today()}.xlsx`);
  toast(`${rows.length} bovin(s) présents dans Paratu exporté(s) pour le ${dept}`);
}
function exportPresentParatuAnimalNumbersCsv_v193(dept){
  const rows=presentParatuAnimalRowsForDept_v193(dept).map(r=>({'N° bovin':r['N° bovin']}));
  download(`PTB_bovins_presents_Paratu_${dept}_NUMEROS_${today()}.csv`,toCSV(rows,['N° bovin']),'text/csv;charset=utf-8');
  toast(`${rows.length} n° bovin présents dans Paratu exporté(s) pour le ${dept}`);
}
function presentParatuExportRow_v193(label,dept){
  return `<tr><td><strong>${esc(label)}</strong><br><small>Uniquement les bovins encore considérés présents dans Paratu</small></td><td><span class="help">calculé à l’export</span></td><td><button class="ghost present-paratu-excel" data-dept="${dept}">Excel complet</button></td><td><button class="primary present-paratu-csv" data-dept="${dept}">CSV N° bovin</button></td></tr>`;
}
views.exports=function(){return pageHead('Exports','Exports toujours séparés par département pour AGDS')+
`<div class="card"><h2>Listes de cheptels engagés</h2><p class="help">Travail séparé 32 / 65. Excel complet = toutes les colonnes disponibles. CSV N° cheptel = une seule colonne pour AGDS.</p><div class="table-wrap"><table><thead><tr><th>Liste</th><th>Nombre</th><th>Excel complet</th><th>CSV AGDS</th></tr></thead><tbody>${herdExportRow('Tous les engagés 32','engages32')}${herdExportRow('Tous les engagés 65','engages65')}${herdExportRow('Garantie 32','garantie32')}${herdExportRow('Garantie 65','garantie65')}${herdExportRow('Assainissement 32','ass32')}${herdExportRow('Assainissement 65','ass65')}</tbody></table></div></div>`+
`<div class="card"><h2>Bovins à réinterroger dans AGDS</h2><p class="help">On exporte uniquement les bovins encore <b>considérés présents dans Paratu</b>. Comme Paratu ne les sort pas tout seul, ce retour AGDS permet de récupérer les sorties, analyses et l’état EXCME / EXCIN sans envoyer tout l’historique. CSV AGDS = une seule colonne N° bovin.</p><div class="table-wrap"><table><thead><tr><th>Liste</th><th>Effectif</th><th>Excel de contrôle</th><th>CSV AGDS</th></tr></thead><tbody>${presentParatuExportRow_v193('Bovins présents dans Paratu — engagés 32',32)}${presentParatuExportRow_v193('Bovins présents dans Paratu — engagés 65',65)}</tbody></table></div></div>`+
`<div class="card"><h2>Autres exports de suivi</h2><div class="actions"><button class="ghost export-btn" data-export="nonnegpresent">Non négatifs présents</button><button class="ghost export-btn" data-export="descendants">Descendants</button><button class="ghost export-btn" data-export="introducedAnimals">Bovins introduits</button></div></div>`+
`<div class="card"><h2>Suivi campagne</h2><div class="actions"><button class="ghost export-btn" data-export="positifs">Cheptels positifs</button><button class="ghost export-btn" data-export="campaignFollowup">Suivi de tous les engagés</button><button class="ghost export-btn" data-export="introductions">Introductions</button></div></div>`+
`<div class="card"><h2>Sauvegarde complète Excel</h2><button class="primary" id="exportFullExcel">Exporter toute la base en Excel</button></div>`;};

const bindView_v193_base=bindView;
bindView=function(){
  bindView_v193_base();
  if(state.view==='exports'){
    $$('.present-paratu-excel').forEach(b=>b.onclick=()=>exportPresentParatuAnimalsExcel_v193(Number(b.dataset.dept)));
    $$('.present-paratu-csv').forEach(b=>b.onclick=()=>exportPresentParatuAnimalNumbersCsv_v193(Number(b.dataset.dept)));
  }
};
const memoViewHTML_v193_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v193_base()+`<div class="card"><h2>Export de contrôle AGDS — bovins présents dans Paratu</h2><ol><li>Dans <b>Exports</b>, sortir séparément le CSV <b>Présents dans Paratu 32</b> ou <b>Présents dans Paratu 65</b>.</li><li>Le CSV contient uniquement les n° des bovins encore considérés présents dans Paratu. Les bovins déjà sortis dans Paratu ne sont pas renvoyés inutilement.</li><li>Interroger ces bovins dans AGDS avec les mouvements, analyses, EXCIN et EXCME puis réimporter le fichier animaux du département dans Paratu.</li><li>Le retour permet de mettre à jour les sorties et les clôtures EXCME/EXCIN. Comme un bovin ne sort pas spontanément de Paratu, cette liste constitue la file de contrôle courante.</li></ol></div>`};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.95 ===== */

/* ===== v1.2.95 — files EXCIN/EXCME clarifiées, filtres 32/65, identité sticky, sexe des mères ===== */
function deptForTracking_v194(rec){
  const h=herdByEde(rec?.ede)||{};return Number(h.dept||rec?.dept||0)||0;
}
function sexCode_v194(v){
  const s=norm(v||'').trim();
  if(!s)return'';
  if(s==='f'||s.startsWith('fem')||s==='2')return'F';
  if(s==='m'||s.startsWith('mal')||s.startsWith('male')||s==='1')return'M';
  return String(v||'').trim().toUpperCase();
}
function animalSex_v194(animalId){return sexCode_v194(animalIndex().get(String(animalId||''))?.sex||'')}
function descendantMotherIsMale_v194(d){
  const e=effectiveAnimalData(d),mid=String(e.motherId||d?.motherId||'');
  if(!mid)return false;
  return animalSex_v194(mid)==='M';
}
function introReviewed_v194(i){
  if(i?.introReviewedV194===true)return true;
  if(i?.introReviewedV194===false)return false;
  return !!(String(i?.originStatus||'').trim()||i?.ps1Date||String(i?.ps1Result||i?.serology||'').trim()||i?.ps2Date||String(i?.ps2Result||'').trim()||String(i?.ps2RequiredOverride||'').trim());
}
function descReviewed_v194(d){
  if(d?.agdsReviewedV194===true)return true;
  if(d?.agdsReviewedV194===false)return false;
  return !!(d?.excinAgds||d?.agdsReviewBaselineV157||d?.agdsLastCheckedAt||d?.agdsSeenSource);
}
function descState_v194(d){
  if(d?.excinClosed)return'closed';
  if(descendantMotherIsMale_v194(d))return'ignoredMale';
  if(trackingToClose(d))return'close';
  if(!descReviewed_v194(d))return'verify';
  if(!d?.excinAgds)return'missing';
  return'ok';
}
function descStateLabel_v194(s){return s==='close'?'EXCME à clôturer':s==='verify'?'À vérifier':s==='missing'?'EXCME à créer':s==='closed'?'Clôturé':s==='ignoredMale'?'Sans objet — mâle':'OK';}

/* La liste AGDS ne garde que les vraies actions : vérifier, créer ou clôturer. */
agdsControlRows=function(){
  const rows=[];
  for(const d of state.descendants){
    const h=herdByEde(d.ede)||{},e=effectiveAnimalData(d),st=descState_v194(d);
    if(st==='closed'||st==='ok'||st==='ignoredMale')continue;
    let category='À vérifier AGDS',evidence='';
    if(st==='missing')category='Créer EXCME AGDS';
    if(st==='close'){category=d.excinAgds?'À clôturer AGDS':'Créer + clôturer AGDS';evidence=trackingClosureEvidence(d);}
    rows.push({kind:'Descendant',code:'EXCME',id:d.id,ede:d.ede,herdName:h.name||'',animalId:d.animalId,motherId:e.motherId||d.motherId||'',entryDate:'',birthDate:e.birthDate||'',exitDate:e.exitDate||'',result:d.result||d.control||'',agdsKnown:!!d.excinAgds,category,evidence,paratuAfter:st==='close'?'Le retour AGDS permettra de confirmer la clôture EXCME.':st==='missing'?'Créer l’EXCME dans AGDS puis marquer la ligne vérifiée.':'Vérifier si un EXCME existe dans AGDS.'});
  }
  for(const i of state.introductions){
    const h=herdByEde(i.ede)||{};if(!introReceivingHerdIsGuarantee_v189(i)||i.introWorkBaselineV187)continue;
    if(i.excinClosed)continue;
    const e=effectiveAnimalData(i),canClose=trackingToClose(i),known=!!i.excinAgds;
    if(known&&!canClose)continue; // EXCIN créé et pas encore clôturable : rien à refaire dans AGDS.
    const category=canClose?(known?'À clôturer AGDS':'Créer + clôturer AGDS'):'Créer EXCIN AGDS';
    rows.push({kind:'Introduction',code:'EXCIN',id:i.id,ede:i.ede,herdName:h.name||'',animalId:i.animalId,motherId:'',entryDate:i.entryDate||i.introductionDate||'',birthDate:e.birthDate||'',exitDate:e.exitDate||'',result:i.result||i.control||i.serology||i.pcr||'',agdsKnown:known,category,evidence:canClose?trackingClosureEvidence(i):'',paratuAfter:canClose?'Le retour AGDS permettra de confirmer la clôture EXCIN.':'Une fois l’EXCIN créé, cette ligne n’a plus à rester dans la liste de travail tant qu’il n’est pas clôturable.'});
  }
  return rows.sort((a,b)=>String(a.ede).localeCompare(String(b.ede),'fr',{numeric:true})||String(a.animalId).localeCompare(String(b.animalId),'fr',{numeric:true}));
};

function introControlRows_v194(){
  return introControlRows_v186().map(x=>{
    const reviewed=introReviewed_v194(x.i),dept=deptForTracking_v194(x.i),workActive=!!x.workActive;
    const dueCat=x.cat;
    return {...x,reviewed,dept,dueCat,cat:!workActive?'baseline':(!reviewed?'verify':dueCat)};
  });
}
function introControlRowHTML_v194(x){
  const {i,h,f,cat,reviewed}=x,e=effectiveAnimalData(i),exitBeforePs1=!!(e.exitDate&&!f.ps1Date);
  const alert=exitBeforePs1&&!i.excinClosed?`Sorti avant PS1 · clôturer EXCIN au ${fmtDate(e.exitDate)} · ${f.controlLabel}`:f.controlLabel;
  return `<tr class="intro-control-row ${e.exitDate?'animal-exited-row':''}" data-intro-id="${esc(i.id)}" data-intro-cat="${esc(cat)}" data-dept="${x.dept||''}">
    <td data-sort-value="${esc(digits(i.ede||''))}">${esc(i.ede||'')}<div class="help">${esc(h.name||'')}</div></td>
    <td data-sort-value="${esc(digits(i.animalId||''))}"><strong>${esc(i.animalId||'')}</strong></td>
    <td data-nosort="1"><label class="inline-check"><input type="checkbox" class="intro-central-field" data-field="introReviewedV194" ${reviewed?'checked':''}> ${reviewed?'Oui':'Non'}</label></td>
    <td>${fmtDate(i.entryDate||i.introductionDate)}<div class="help">${esc(f.ageClass)} · 18 mois ${fmtDate(f.date18m)}</div></td>
    <td><input class="short-date intro-central-field compact-input" data-field="episodeExitDate" value="${esc(shortDateValue(e.exitDate||''))}" placeholder="JJMMAA"><div class="help">${e.exitDate?'Sorti':'Présent sur cet épisode'}</div></td>
    <td data-nosort="1"><label class="inline-check"><input type="checkbox" class="intro-central-field" data-field="excinAgds" ${i.excinAgds?'checked':''}> ${i.excinAgds?'Oui':'Non'}</label></td>
    <td data-nosort="1"><label class="inline-check"><input type="checkbox" class="intro-central-field" data-field="excinClosed" ${i.excinClosed?'checked':''}> ${i.excinClosed?'Oui':'Non'}</label>${i.excinClosed&&e.exitDate?`<div class="help">au ${fmtDate(e.exitDate)}</div>`:''}</td>
    <td>${esc(i.origin||'')}<select class="intro-central-field" data-field="originStatus">${introStatusOptions_v186(i.originStatus||'')}</select></td>
    <td><input class="short-date intro-central-field compact-input" data-field="ps1Date" value="${esc(shortDateValue(f.ps1Date||''))}" placeholder="JJMMAA"><input class="intro-central-field compact-input" data-field="ps1Result" value="${esc(f.ps1Result||'')}" placeholder="résultat"></td>
    <td><select class="intro-central-field" data-field="ps2RequiredOverride">${introPs2OverrideOptions_v186(i.ps2RequiredOverride||'')}</select><div class="help">Calcul : ${esc(f.ps2RequiredLabel)}</div></td>
    <td class="intro-ps2-due">${fmtDate(f.ps2Due)}${f.ps2Required&&!f.ps2Due?'<div class="help">PS1 nécessaire</div>':''}</td>
    <td><input class="short-date intro-central-field compact-input" data-field="ps2Date" value="${esc(shortDateValue(f.ps2Date||''))}" placeholder="JJMMAA"><input class="intro-central-field compact-input" data-field="ps2Result" value="${esc(f.ps2Result||'')}" placeholder="résultat"></td>
    <td class="intro-control-alert"><span class="tracking-status ${f.actionable||exitBeforePs1?'warn':''}">${esc(alert)}</span></td>
  </tr>`;
}
introControlPanel_v186=function(){
  const all=introControlRows_v194(),active=all.filter(x=>x.workActive),verify=active.filter(x=>!x.reviewed),ps1=active.filter(x=>x.dueCat==='ps1'),ps2=active.filter(x=>x.dueCat==='ps2');
  return `<div class="card" id="introControlPanel"><div class="page-head"><div><h2>Contrôles après introduction — gestion centralisée</h2><p><b>À vérifier</b> signifie uniquement que tu n’as pas encore contrôlé la ligne. Une EXCIN sans date de fin n’est pas une anomalie : une fois vérifiée, elle sort de cette file et reste suivie par les échéances PS1 / PS2.</p></div><div class="actions"><button class="ghost" id="refreshIntroFollowup">Recalculer les introductions existantes</button><button class="primary" id="exportIntroFollowup">Exporter le suivi Excel</button></div></div>
  <div class="grid kpi-grid"><button class="campaign-kpi intro-followup-kpi" data-intro-filter="verify"><span>À vérifier</span><strong>${verify.length}</strong></button><button class="campaign-kpi intro-followup-kpi" data-intro-filter="ps1"><span>PS1 à faire</span><strong>${ps1.length}</strong></button><button class="campaign-kpi intro-followup-kpi" data-intro-filter="ps2"><span>PS2 à faire</span><strong>${ps2.length}</strong></button><button class="campaign-kpi intro-followup-kpi" data-intro-filter="all"><span>Lot actif</span><strong>${active.length}</strong></button></div>
  <div class="table-tools"><select id="introDeptFilter"><option value="">32 + 65</option><option value="32">32</option><option value="65">65</option></select><select id="introFollowupFilter"><option value="verify">À vérifier</option><option value="ps1">PS1 à faire maintenant</option><option value="ps2">PS2 à faire maintenant</option><option value="all">Toutes les introductions du lot actif</option></select><span class="help">Chaque ligne correspond à un épisode d’introduction (EDE + bovin + date d’entrée). Renseigne la sortie de cet épisode si le bovin repart ; l’EXCIN peut alors être clôturée à cette date. Un retour ultérieur dans le même élevage reste une nouvelle ligne indépendante.</span></div>
  <div class="table-wrap"><table class="sortable-table" data-table-kind="intro-central"><thead><tr><th>N° cheptel (EDE) / éleveur</th><th>N° bovin</th><th data-nosort="1">Vérifié</th><th>Introduction / âge</th><th>Sortie épisode</th><th data-nosort="1">EXCIN</th><th data-nosort="1">Clôturée</th><th>Provenance / statut</th><th>PS1</th><th>PS2 requise</th><th>PS2 à partir du</th><th>PS2</th><th>Alerte</th></tr></thead><tbody id="introFollowupBody"></tbody></table></div><p class="help" id="introFollowupCount"></p></div>`;
};
applyIntroFollowupFilter_v186=function(value){
  const f=value||'verify',dept=$('#introDeptFilter')?.value||'',all=introControlRows_v194().filter(x=>x.workActive&&(!dept||String(x.dept)===dept));
  let selected=f==='all'?all:f==='verify'?all.filter(x=>!x.reviewed):all.filter(x=>x.dueCat===f);
  const tbody=$('#introFollowupBody');if(!tbody)return;
  const cap=700,visible=selected.slice(0,cap);tbody.innerHTML=visible.length?visible.map(introControlRowHTML_v194).join(''):'<tr><td colspan="13">Aucune introduction dans ce filtre.</td></tr>';
  bindIntroCentralFields_v186();if(typeof enhanceSortableTables==='function')enhanceSortableTables(tbody);
  const c=$('#introFollowupCount');if(c)c.textContent=`${selected.length} ligne(s)${selected.length>cap?` · ${selected.length-cap} non affichée(s) pour préserver les performances`:''}`;
};
const saveIntroCentralRow_v194_base=saveIntroCentralRow_v186;
saveIntroCentralRow_v186=async function(el){
  if(!ensureWrite())return;
  const tr=el.closest('tr[data-intro-id]'),id=tr?.dataset.introId,idx=state.introductions.findIndex(x=>String(x.id)===String(id));if(idx<0)return;
  let obj={...state.introductions[idx]},field=el.dataset.field;
  if(field==='introReviewedV194')obj.introReviewedV194=!!el.checked;
  else if(field==='excinAgds')obj.excinAgds=!!el.checked;
  else if(field==='excinClosed'){
    if(el.checked){
      const exit=dateISO(obj.episodeExitDate||obj.exitDate||'');
      if(!exit){el.checked=false;return toast('Renseigne d’abord la date de sortie de cet épisode pour clôturer l’EXCIN à la bonne date.');}
      obj.excinAgds=true;obj.excinClosed=true;obj.agdsEventEnd=exit;obj.excinClosedAt=exit;
    }else{obj.excinClosed=false;obj.agdsEventEnd='';obj.excinClosedAt='';}
  }else if(field==='episodeExitDate'){
    const val=el.value,iso=dateISO(val);if(val.trim()&&!iso){toast('Date de sortie invalide : utiliser JJMMAA ou JJ/MM/AA');return;}
    obj.episodeExitDate=iso||'';obj.exitDate=iso||'';obj.presence=iso?'Sorti':'Présent';
  }else{
    let val=el.value;
    if(field==='ps1Date'||field==='ps2Date'){const iso=dateISO(val);if(val.trim()&&!iso){toast('Date invalide : utiliser JJMMAA ou JJ/MM/AA');return;}obj[field]=iso||'';}else obj[field]=val;
    if(field==='ps1Result')obj.serology=val;
    obj.introReviewedV194=true;
  }
  await db.put('introductions',obj);state.introductions[idx]=obj;
  await touchHerd(obj.ede,field==='episodeExitDate'?'Sortie épisode introduction mise à jour':field==='excinClosed'?'Clôture EXCIN mise à jour':field==='excinAgds'?'EXCIN introduction mis à jour':'Suivi introduction vérifié / mis à jour');
  applyIntroFollowupFilter_v186($('#introFollowupFilter')?.value||'verify');
  toast(field==='episodeExitDate'?'Sortie de l’épisode enregistrée':field==='excinClosed'?'Clôture EXCIN enregistrée':field==='excinAgds'?'EXCIN mis à jour':'Suivi introduction enregistré');
};

function descendantBulkRows_v194(){
  return state.descendants.filter(d=>!descendantMotherIsMale_v194(d)).map(d=>{const h=herdByEde(d.ede)||{},e=effectiveAnimalData(d),cat=descState_v194(d);return{d,h,e,cat,dept:deptForTracking_v194(d),reviewed:descReviewed_v194(d),toClose:cat==='close'};});
}
descendantBulkRows_v190=descendantBulkRows_v194;
descendantBulkRowHTML_v190=function(x){
  const {d,h,e,cat,reviewed}=x,label=descStateLabel_v194(cat),warn=cat==='close'||cat==='missing'||cat==='verify';
  return `<tr class="desc-bulk-row ${e.presence==='Présent'?'':'animal-exited-row'}" data-desc-bulk-id="${esc(d.id)}" data-desc-bulk-cat="${esc(cat)}" data-dept="${x.dept||''}">
    <td data-nosort="1"><input type="checkbox" class="desc-bulk-select" aria-label="Sélectionner ce descendant"></td>
    <td data-sort-value="${esc(digits(d.ede||''))}"><strong>${esc(d.ede||'')}</strong><div class="help">${esc(h.name||'')}</div></td>
    <td data-sort-value="${esc(digits(e.motherId||d.motherId||''))}">${esc(e.motherId||d.motherId||'')}</td><td data-sort-value="${esc(digits(d.animalId||''))}"><strong>${esc(d.animalId||'')}</strong></td>
    <td>${fmtDate(e.birthDate)}</td><td>${esc(e.presence||'')}</td><td>${fmtDate(e.exitDate)}</td><td>${esc(d.result||d.control||d.comment||'')}</td>
    <td data-nosort="1"><label class="inline-check"><input type="checkbox" class="desc-bulk-inline" data-field="agdsReviewedV194" ${reviewed?'checked':''}> ${reviewed?'Oui':'Non'}</label></td>
    <td data-nosort="1"><label class="inline-check"><input type="checkbox" class="desc-bulk-inline" data-field="excinAgds" ${d.excinAgds?'checked':''}> ${d.excinAgds?'Oui':'Non'}</label></td>
    <td><span class="tracking-status ${warn?'warn':''}">${esc(label)}</span></td></tr>`;
};
descendantBulkPanel_v190=function(){
  const all=descendantBulkRows_v194(),todo=all.filter(x=>['verify','missing','close'].includes(x.cat)),verify=all.filter(x=>x.cat==='verify'),missing=all.filter(x=>x.cat==='missing'),close=all.filter(x=>x.cat==='close'),ok=all.filter(x=>x.cat==='ok');
  return `<details class="card" id="descBulkPanel"><summary style="cursor:pointer;font-weight:700;font-size:1.05rem">Descendants / EXCME — vérification en masse (${todo.length} à traiter)</summary><div style="margin-top:14px"><p class="help"><b>Vérifié</b> = tu as contrôlé la situation dans AGDS. <b>EXCME présent</b> = l’événement existe bien. L’état devient alors simplement : À vérifier, EXCME à créer, EXCME à clôturer ou OK.</p>
  <div class="grid kpi-grid"><button class="campaign-kpi desc-bulk-kpi" data-desc-bulk-filter="todo"><span>À traiter</span><strong>${todo.length}</strong></button><button class="campaign-kpi desc-bulk-kpi" data-desc-bulk-filter="verify"><span>À vérifier</span><strong>${verify.length}</strong></button><button class="campaign-kpi desc-bulk-kpi" data-desc-bulk-filter="missing"><span>EXCME à créer</span><strong>${missing.length}</strong></button><button class="campaign-kpi desc-bulk-kpi" data-desc-bulk-filter="close"><span>EXCME à clôturer</span><strong>${close.length}</strong></button><button class="campaign-kpi desc-bulk-kpi" data-desc-bulk-filter="ok"><span>OK</span><strong>${ok.length}</strong></button></div>
  <div class="table-tools"><select id="descBulkDept"><option value="">32 + 65</option><option value="32">32</option><option value="65">65</option></select><select id="descBulkFilter"><option value="todo">À traiter</option><option value="verify">À vérifier</option><option value="missing">EXCME à créer</option><option value="close">EXCME à clôturer</option><option value="ok">OK</option><option value="all">Tous</option></select><button class="ghost" id="descBulkSelectVisible">Sélectionner les visibles</button><button class="ghost" id="descBulkClearSelection">Tout désélectionner</button></div>
  <div class="actions" style="margin:10px 0"><button class="ghost desc-bulk-action" data-action="reviewed">Marquer vérifiés</button><button class="ghost desc-bulk-action" data-action="agdsOn">EXCME présent = Oui</button><button class="ghost desc-bulk-action" data-action="agdsOff">EXCME présent = Non</button><button class="primary desc-bulk-action" data-action="close">Clôturer EXCME sélectionnés</button></div>
  <div class="table-wrap"><table class="sortable-table" data-table-kind="desc-bulk"><thead><tr><th data-nosort="1"></th><th>N° cheptel</th><th>N° mère</th><th>N° bovin</th><th>Naissance</th><th>Présence</th><th>Sortie</th><th>Contrôle / résultat</th><th data-nosort="1">Vérifié</th><th data-nosort="1">EXCME présent</th><th>État</th></tr></thead><tbody id="descBulkBody"></tbody></table></div><p class="help" id="descBulkCount"></p></div></details>`;
};
renderDescBulkRows_v190=function(filter){
  const f=filter||'todo',dept=$('#descBulkDept')?.value||'',all=descendantBulkRows_v194().filter(x=>!dept||String(x.dept)===dept);
  let selected=f==='all'?all:f==='todo'?all.filter(x=>['verify','missing','close'].includes(x.cat)):all.filter(x=>x.cat===f);
  const tbody=$('#descBulkBody');if(!tbody)return;const cap=1000,visible=selected.slice(0,cap);
  tbody.innerHTML=visible.length?visible.map(descendantBulkRowHTML_v190).join(''):'<tr><td colspan="11">Aucun descendant dans ce filtre.</td></tr>';
  const count=$('#descBulkCount');if(count)count.textContent=`${selected.length} ligne(s)${selected.length>cap?` · ${selected.length-cap} non affichée(s)`:''}`;
  $$('.desc-bulk-inline',tbody).forEach(el=>el.onchange=()=>saveDescBulkInline_v190(el));if(typeof enhanceSortableTables==='function')enhanceSortableTables(tbody);
};
saveDescBulkInline_v190=async function(input){
  if(!ensureWrite()){input.checked=!input.checked;return;}const tr=input.closest('tr[data-desc-bulk-id]'),id=tr?.dataset.descBulkId,idx=state.descendants.findIndex(x=>String(x.id)===String(id));if(idx<0)return;
  const field=input.dataset.field,obj={...state.descendants[idx],[field]:input.checked};
  if(field==='excinAgds')obj.agdsReviewedV194=true;
  if(field==='agdsReviewedV194'&&!input.checked)obj.agdsReviewedV194=false;
  await db.put('descendants',obj);state.descendants[idx]=obj;await touchHerd(obj.ede,'Vérification EXCME mise à jour');renderDescBulkRows_v190($('#descBulkFilter')?.value||'todo');toast('Descendant mis à jour');
};
applyDescBulkAction_v190=async function(action){
  if(!ensureWrite())return;const ids=descendantBulkSelectedIds_v190();if(!ids.length)return toast('Sélectionne au moins un descendant');const set=new Set(ids.map(String)),updates=[],edes=new Set();
  for(const d of state.descendants){if(!set.has(String(d.id)))continue;let obj={...d};if(action==='reviewed')obj.agdsReviewedV194=true;if(action==='agdsOn'){obj.excinAgds=true;obj.agdsReviewedV194=true;}if(action==='agdsOff'){obj.excinAgds=false;obj.agdsReviewedV194=true;obj.excinClosed=false;}if(action==='close'){obj.excinClosed=true;obj.excinAgds=true;obj.agdsReviewedV194=true;}updates.push(obj);edes.add(String(obj.ede||''));}
  if(updates.length){await db.bulkPut('descendants',updates);state.descendants=await db.all('descendants');for(const ede of edes)await touchHerd(ede,'Suivi EXCME mis à jour en masse');renderDescBulkRows_v190($('#descBulkFilter')?.value||'todo');toast(`${updates.length} descendant(s) mis à jour`);}
};
bindDescBulkPanel_v190=function(){
  if(!$('#descBulkPanel'))return;const load=()=>{const body=$('#descBulkBody');if(body&&!body.children.length)renderDescBulkRows_v190($('#descBulkFilter')?.value||'todo');};
  $('#descBulkPanel').addEventListener('toggle',()=>{if($('#descBulkPanel').open)load()});
  if($('#descBulkFilter'))$('#descBulkFilter').onchange=e=>renderDescBulkRows_v190(e.target.value);if($('#descBulkDept'))$('#descBulkDept').onchange=()=>renderDescBulkRows_v190($('#descBulkFilter')?.value||'todo');
  $$('.desc-bulk-kpi').forEach(b=>b.onclick=()=>{const s=$('#descBulkFilter');if(s){s.value=b.dataset.descBulkFilter||'todo';$('#descBulkPanel').open=true;renderDescBulkRows_v190(s.value);}});
  if($('#descBulkSelectVisible'))$('#descBulkSelectVisible').onclick=()=>{$$('#descBulkBody tr.desc-bulk-row').forEach(tr=>{const c=tr.querySelector('.desc-bulk-select');if(c)c.checked=true;});};if($('#descBulkClearSelection'))$('#descBulkClearSelection').onclick=()=>$$('.desc-bulk-select').forEach(c=>c.checked=false);$$('.desc-bulk-action').forEach(b=>b.onclick=()=>applyDescBulkAction_v190(b.dataset.action));
};

/* Le retour global AGDS marque aussi les descendants comme vérifiés, même si aucun EXCME n'est présent. */
reconcileDescendantsFromAnimalRows_v192=async function(rows,dept){
  const desc=await db.all('descendants'),exact=new Map(),byAnimal=new Map();
  for(const d of desc){if(Number(d.dept||herdByEde(d.ede)?.dept||0)!==Number(dept)||descendantMotherIsMale_v194(d))continue;exact.set(`${String(d.ede||'')}|${String(d.animalId||'')}`,d);const k=String(d.animalId||'');if(k){if(!byAnimal.has(k))byAnimal.set(k,[]);byAnimal.get(k).push(d);}}
  let checked=0,events=0,closed=0,opened=0,matched=0;const touched=new Map();
  for(const r of rows){const animalId=digits(pick(r,'Identifiant bovin'));if(!animalId)continue;const currentEde=digits(pick(r,'Exploitation')),e=excmeEventFromAnimalRow_v192(r);let d=exact.get(`${currentEde}|${animalId}`);if(!d){const c=byAnimal.get(animalId)||[];if(c.length===1)d=c[0];}if(!d)continue;checked++;let obj={...d,agdsReviewedV194:true,agdsLastCheckedAt:new Date().toISOString()};
    if(e.present){events++;matched++;obj={...obj,excinAgds:true,agdsEventCode:'EXCME',agdsEventStart:e.start||d.agdsEventStart||'',agdsEventEnd:e.end||'',agdsEventInfo:e.info||d.agdsEventInfo||'',agdsSeenSource:`Export global animaux AGDS ${new Date().toLocaleDateString('fr-FR')}`};if(e.end){if(!d.excinClosed)closed++;obj.excinClosed=true;obj.agdsClosureBaseline=true;obj.agdsClosureBaselineAt=new Date().toISOString();obj.agdsClosureBaselineSig=closureCandidateSignature(obj);}else{if(d.excinClosed)opened++;obj.excinClosed=false;obj.agdsClosureBaseline=false;obj.agdsClosureBaselineSig='';}}
    else{obj.excinAgds=false;}
    touched.set(String(obj.id),obj);
  }
  if(touched.size)await db.bulkPut('descendants',[...touched.values()]);await setMeta('lastExcmeGlobalReconcileV194',{dept:Number(dept),date:new Date().toISOString(),checked,events,matched,closed,opened});return{checked,events,matched,closed,opened};
};

/* Identité du cheptel intégrée directement dans la barre qui reste fixe. */
const herdDetailHTML_v194_base=herdDetailHTML;
herdDetailHTML=function(ede){
  let html=herdDetailHTML_v194_base(ede),h=herdByEde(ede);if(!h)return html;
  const ident=`<div class="herd-nav-identity"><strong>${esc(h.name||'Éleveur')}</strong><span>EDE ${esc(ede)}</span></div>`;
  html=html.replace('<div class="section-nav">',`<div class="section-nav">${ident}`);
  return html;
};

/* Sécurité sexe : un mâle non négatif ne génère jamais de contrôle descendants. */
const motherDescendanceAlerts_v194_base=motherDescendanceAlerts;
motherDescendanceAlerts=function(){return motherDescendanceAlerts_v194_base().filter(r=>animalSex_v194(r.motherId)!=='M');};
const openDescForm_v194_base=openDescForm;
openDescForm=function(defaultEde='',editId=''){
  if(editId)return openDescForm_v194_base(defaultEde,editId);
  return openDescForm_v194_base(defaultEde,editId);
};

const bindView_v194_base=bindView;
bindView=function(){
  bindView_v194_base();
  if(state.view==='agdsControl'){
    if($('#introDeptFilter'))$('#introDeptFilter').onchange=()=>applyIntroFollowupFilter_v186($('#introFollowupFilter')?.value||'verify');
    if($('#introFollowupFilter'))$('#introFollowupFilter').onchange=e=>applyIntroFollowupFilter_v186(e.target.value);
    $$('.intro-followup-kpi').forEach(b=>b.onclick=()=>{const s=$('#introFollowupFilter');if(s){s.value=b.dataset.introFilter||'verify';applyIntroFollowupFilter_v186(s.value);}});
    applyIntroFollowupFilter_v186($('#introFollowupFilter')?.value||'verify');
  }
};
const memoViewHTML_v194_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v194_base()+`<div class="card"><h2>Files EXCIN / EXCME simplifiées</h2><p><b>Introductions :</b> « À vérifier » signifie seulement que la ligne n'a pas encore été contrôlée par l'utilisateur ; l'absence de date de fin EXCIN ne maintient plus artificiellement la ligne en attente. <b>Descendants :</b> distinction entre Vérifié, EXCME présent et état métier (À vérifier / EXCME à créer / EXCME à clôturer / OK). Filtres 32/65 disponibles. Les mâles non négatifs sont exclus de toute logique de descendance.</p></div>`;};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.95 ===== */

/* ===== v1.2.95 — sexe global + EXCIN depuis retour animaux AGDS ===== */
function animalSexAny_v195(animalId,ede=''){
  const id=String(animalId||'');
  let s=sexCode_v194(animalIndex().get(id)?.sex||'');
  if(s)return s;
  const n=state.nonnegatives.find(x=>String(x.animalId||'')===id&&(!ede||String(x.ede||'')===String(ede)));
  s=sexCode_v194(n?.sex||n?.sexe||'');
  if(s)return s;
  const d=state.descendants.find(x=>String(x.animalId||'')===id&&(!ede||String(x.ede||'')===String(ede)));
  return sexCode_v194(d?.sex||d?.sexe||'');
}
/* Même sécurité sur toutes les alertes globales : un mâle ne peut jamais être une "mère à vérifier". */
const motherDescendanceAlerts_v195_base=motherDescendanceAlerts;
motherDescendanceAlerts=function(){
  return motherDescendanceAlerts_v195_base().filter(r=>animalSexAny_v195(r.motherId,r.ede)!=='M');
};
descendantMotherIsMale_v194=function(d){
  const e=effectiveAnimalData(d),mid=String(e.motherId||d?.motherId||'');
  return !!mid&&animalSexAny_v195(mid,d?.ede)==='M';
};

function excinEventFromAnimalRow_v195(r){
  const entries=Object.entries(r||{}),excinFields=entries.filter(([k,v])=>norm(k).includes('excin')&&String(v??'').trim()!=='');
  const eventEde=digits(pickContains(r,'numero exploitation','excin')||pickContains(r,'exploitation de realisation','excin')||pickContains(r,'exploitation','excin'));
  const start=parseFrenchDate(pickContains(r,'date debut','excin')||pickContains(r,'debut','excin'));
  const end=parseFrenchDate(pickContains(r,'date fin','excin')||pickContains(r,'fin','excin'));
  const info=String(pickContains(r,'informations','excin')||pickContains(r,'information','excin')||'').trim();
  const literal=excinFields.some(([k,v])=>norm(String(v)).includes('excin')||norm(k).includes('excin'));
  return{eventEde,start,end,info,present:!!(excinFields.length&&(eventEde||start||end||info||literal))};
}
async function reconcileIntroductionsFromAnimalRows_v195(rows,dept){
  const intros=await db.all('introductions'),byEpisode=new Map(),byPair=new Map(),byAnimal=new Map();
  for(const i of intros){
    if(Number(i.dept||herdByEde(i.ede)?.dept||0)!==Number(dept))continue;
    const ede=String(i.ede||''),animal=String(i.animalId||''),entry=dateISO(i.entryDate||i.introductionDate||'');
    if(ede&&animal&&entry)byEpisode.set(`${ede}|${animal}|${entry}`,i);
    const pair=`${ede}|${animal}`;if(ede&&animal){if(!byPair.has(pair))byPair.set(pair,[]);byPair.get(pair).push(i);}
    if(animal){if(!byAnimal.has(animal))byAnimal.set(animal,[]);byAnimal.get(animal).push(i);}
  }
  let checked=0,events=0,matched=0,closed=0,opened=0,episodeExits=0;const touched=new Map();
  for(const r of rows){
    const animalId=digits(pick(r,'Identifiant bovin'));if(!animalId)continue;
    const currentEde=digits(pick(r,'Exploitation')),
      rowEntry=parseFrenchDate(pick(r,'Date entrée')||pick(r,'Date entree')),
      rowExit=parseFrenchDate(pick(r,'Date sortie')),
      e=excinEventFromAnimalRow_v195(r);
    let i=null;
    if(currentEde&&rowEntry)i=byEpisode.get(`${currentEde}|${animalId}|${rowEntry}`)||null;
    // Repli seulement s'il n'existe qu'un épisode possible : ne jamais confondre deux retours dans le même élevage.
    if(!i&&currentEde){const c=byPair.get(`${currentEde}|${animalId}`)||[];if(c.length===1)i=c[0];}
    if(!i&&e.eventEde&&rowEntry)i=byEpisode.get(`${e.eventEde}|${animalId}|${rowEntry}`)||null;
    if(!i&&e.eventEde){const c=byPair.get(`${e.eventEde}|${animalId}`)||[];if(c.length===1)i=c[0];}
    if(!i){const c=byAnimal.get(animalId)||[];if(c.length===1)i=c[0];}
    if(!i)continue;
    checked++;
    let obj={...i,agdsLastCheckedAt:new Date().toISOString(),introAgdsCheckedV195:true};
    // La sortie de l'export animaux appartient à CET épisode lorsqu'EDE + bovin + date d'entrée correspondent.
    if(rowExit){
      if(!dateISO(obj.episodeExitDate||obj.exitDate||''))episodeExits++;
      obj.episodeExitDate=rowExit;obj.exitDate=rowExit;obj.presence='Sorti';
    }
    if(e.present){
      events++;matched++;obj={...obj,excinAgds:true,introReviewedV194:true,agdsEventCode:'EXCIN',agdsEventStart:e.start||i.agdsEventStart||'',agdsEventEnd:e.end||i.agdsEventEnd||'',agdsEventInfo:e.info||i.agdsEventInfo||'',agdsSeenSource:`Export global animaux AGDS ${new Date().toLocaleDateString('fr-FR')}`};
      if(e.end){if(!i.excinClosed)closed++;obj.excinClosed=true;obj.excinClosedAt=e.end;obj.agdsClosureBaseline=true;obj.agdsClosureBaselineAt=new Date().toISOString();obj.agdsClosureBaselineSig=closureCandidateSignature(obj);}
      else if(!rowExit){if(i.excinClosed)opened++;obj.excinClosed=false;obj.agdsClosureBaseline=false;obj.agdsClosureBaselineSig='';}
    }
    touched.set(String(obj.id),obj);
  }
  if(touched.size)await db.bulkPut('introductions',[...touched.values()]);
  await setMeta('lastExcinGlobalReconcileV195',{dept:Number(dept),date:new Date().toISOString(),checked,events,matched,closed,opened,episodeExits});
  return{checked,events,matched,closed,opened,episodeExits};
}

/* EXCIN n'est à créer que pour une provenance non Garantie / sans statut. Une provenance Garantie ne doit jamais apparaître dans la file EXCIN. */
agdsControlRows=function(){
  const rows=[];
  for(const d of state.descendants){
    const h=herdByEde(d.ede)||{},e=effectiveAnimalData(d),st=descState_v194(d);
    if(st==='closed'||st==='ok'||st==='ignoredMale')continue;
    let category='À vérifier AGDS',evidence='';
    if(st==='missing')category='Créer EXCME AGDS';
    if(st==='close'){category=d.excinAgds?'À clôturer AGDS':'Créer + clôturer AGDS';evidence=trackingClosureEvidence(d);}
    rows.push({kind:'Descendant',code:'EXCME',id:d.id,ede:d.ede,herdName:h.name||'',animalId:d.animalId,motherId:e.motherId||d.motherId||'',entryDate:'',birthDate:e.birthDate||'',exitDate:e.exitDate||'',result:d.result||d.control||'',agdsKnown:!!d.excinAgds,category,evidence,paratuAfter:st==='close'?'Le retour AGDS permettra de confirmer la clôture EXCME.':st==='missing'?'Créer l’EXCME dans AGDS puis marquer la ligne vérifiée.':'Vérifier si un EXCME existe dans AGDS.'});
  }
  for(const i of state.introductions){
    const h=herdByEde(i.ede)||{};if(!introReceivingHerdIsGuarantee_v189(i)||i.introWorkBaselineV187||i.excinClosed)continue;
    const originState=originGuaranteeState_v185(i);
    if(originState===true)continue; // provenance Garantie : pas d'EXCIN à créer.
    const e=effectiveAnimalData(i),canClose=trackingToClose(i),known=!!i.excinAgds;
    if(known&&!canClose)continue;
    let category='Créer EXCIN AGDS';
    if(originState===null||originState===undefined)category='Statut provenance à vérifier';
    if(canClose)category=known?'À clôturer AGDS':'Créer + clôturer AGDS';
    rows.push({kind:'Introduction',code:'EXCIN',id:i.id,ede:i.ede,herdName:h.name||'',animalId:i.animalId,motherId:'',entryDate:i.entryDate||i.introductionDate||'',birthDate:e.birthDate||'',exitDate:e.exitDate||'',result:i.result||i.control||i.serology||i.pcr||'',agdsKnown:known,category,evidence:canClose?trackingClosureEvidence(i):'',paratuAfter:originState===false?'EXCIN requis car provenance non Garantie / sans statut.':originState==null?'Renseigner d’abord le statut de provenance.':'Aucune action EXCIN.'});
  }
  return rows.sort((a,b)=>String(a.ede).localeCompare(String(b.ede),'fr',{numeric:true})||String(a.animalId).localeCompare(String(b.animalId),'fr',{numeric:true}));
};

/* Le même retour animaux AGDS met à jour EXCME ET EXCIN. */
importAnimals=async function(file,dept){
  const text=await file.text(),rows=parseDelimited(text);
  const arr=rows.map((r,i)=>{const animalId=digits(pick(r,'Identifiant bovin'));if(!animalId)return null;const exitDate=parseFrenchDate(pick(r,'Date sortie'));const code=pick(r,'Cause de sortie');const cm={E:'Élevage',B:'Boucherie',M:'Mort',H:'Héritage',C:'Autoconsommation'};return{id:key(dept,animalId),dept,animalId,motherId:digits(pick(r,'Numéro mère')),ede:digits(pick(r,'Exploitation')),birthDate:parseFrenchDate(pick(r,'Date naissance')),exitDate,presence:exitDate?'Sorti':'Présent',exitCause:cm[code]||code,workNo:pick(r,'Numéro travail'),name:pick(r,'Nom'),sex:pick(r,'Sexe'),raw:r}}).filter(Boolean);
  const old=state.animals.filter(a=>Number(a.dept)!==Number(dept));
  await db.clear('animals');await db.bulkPut('animals',[...old,...arr]);state.animals=await db.all('animals');
  const excme=await reconcileDescendantsFromAnimalRows_v192(rows,dept);
  const excin=await reconcileIntroductionsFromAnimalRows_v195(rows,dept);
  state.descendants=await db.all('descendants');state.introductions=await db.all('introductions');
  toast(`Animaux ${dept} importés · EXCME : ${excme.matched} rapproché(s), ${excme.closed} clôture(s) · EXCIN : ${excin.matched} retrouvé(s), ${excin.closed} clôture(s)`);
};

const memoViewHTML_v195_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v195_base()+`<div class="card"><h2>Contrôle AGDS — règles v1.2.95</h2><p>Les mâles sont exclus de toutes les alertes de descendance, y compris « Mères sorties ». Le retour global animaux AGDS rapproche désormais aussi les EXCIN. Une introduction provenant d'un cheptel Garantie ne génère pas de demande de création EXCIN ; les PS restent suivies séparément selon le référentiel.</p></div>`;};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.95 ===== */


/* ===== v1.2.96 — nouveau CDC introductions + exclusion robuste des mâles ===== */
function introHasFirstPS_v196(i){
  const values=[i?.ps1Date,i?.serologyDate,i?.ps1Result,i?.serology,i?.serologyResult,i?.result,i?.control];
  return values.some(v=>String(v??'').trim()!=='');
}

async function migrateHistoricalSexV196(){
  if(state.meta.historicalSexBackfillV196)return;
  try{
    let seed=window.PTB_BUNDLED_HISTORY||null;
    if(!seed){
      const r=await fetch('./migration/history_seed.json',{cache:'no-store'});
      if(r.ok)seed=await r.json();
    }
    const sexById=new Map((seed?.animals||[]).map(a=>[String(a.animalId||''),sexCode_v194(a.sex||'')]).filter(x=>x[0]&&x[1]));
    let changed=0;
    for(let idx=0;idx<state.nonnegatives.length;idx++){
      const n=state.nonnegatives[idx];
      if(sexCode_v194(n.sex||''))continue;
      const sex=sexById.get(String(n.animalId||''));
      if(!sex)continue;
      const obj={...n,sex};
      await db.put('nonnegatives',obj);state.nonnegatives[idx]=obj;changed++;
    }
    await setMeta('historicalSexBackfillV196',{doneAt:new Date().toISOString(),changed});
  }catch(e){
    console.warn('Récupération du sexe historique v1.2.96 non appliquée',e);
    await setMeta('historicalSexBackfillV196',{doneAt:new Date().toISOString(),changed:0,error:String(e?.message||e)});
  }
}

let bundledSexMap_v197=null;
function bundledAnimalSex_v197(animalId){
  if(!bundledSexMap_v197){
    bundledSexMap_v197=new Map((window.PTB_BUNDLED_HISTORY?.animals||[]).map(a=>[String(a.animalId||''),sexCode_v194(a.sex||'')]).filter(x=>x[0]&&x[1]));
  }
  return bundledSexMap_v197.get(String(animalId||''))||'';
}
function sexForAnimal_v196(animalId,ede=''){
  const id=String(animalId||'');
  const a=animalIndex().get(id);
  let sex=sexCode_v194(a?.sex||'');
  if(sex)return sex;
  const n=state.nonnegatives.find(x=>String(x.animalId||'')===id&&(!ede||String(x.ede||'')===String(ede)));
  sex=sexCode_v194(n?.sex||'');
  if(sex)return sex;
  // Sécurité v1.2.98 : même si l'import courant ne contient plus le sexe et que la migration locale n'a pas persisté,
  // on relit directement le sexe connu dans l'historique embarqué.
  return bundledAnimalSex_v197(id);
}
animalSex_v194=function(animalId){return sexForAnimal_v196(animalId)};

motherDescendanceAlerts=function(){
  const ai=animalIndex(),seen=new Set(),out=[],recentCutoff=monthsAgoDate(18),youngCutoff=monthsAgoDate(9),baseline=motherDescendanceVerifiedKeys();
  for(const n of state.nonnegatives){
    const m=ai.get(String(n.animalId))||{},e=effectiveAnimalData(n),exitDate=e.exitDate;
    if(!exitDate)continue;
    const exit=new Date(exitDate);if(isNaN(exit)||exit<recentCutoff)continue;
    const sex=sexForAnimal_v196(n.animalId,n.ede);
    if(sex==='M')continue; // Un mâle / taureau ne déclenche jamais de vérification de descendance.
    if(sex&&sex!=='F')continue;
    const uniq=motherDescendanceAlertKey(n.ede,n.animalId);if(seen.has(uniq))continue;seen.add(uniq);if(baseline.has(uniq))continue;
    const desc=state.descendants.filter(d=>String(d.ede)===String(n.ede)&&String(effectiveAnimalData(d).motherId||d.motherId||'')===String(n.animalId||''));
    const recentCalf=desc.find(d=>{const bd=effectiveAnimalData(d).birthDate;if(!bd)return false;const b=new Date(bd);if(isNaN(b))return false;const nineBeforeExit=new Date(exit);nineBeforeExit.setMonth(nineBeforeExit.getMonth()-9);return (b>=nineBeforeExit&&b<=exit)||b>=youngCutoff;});
    if(recentCalf)continue;
    const h=herdByEde(n.ede)||{};
    out.push({ede:n.ede,herdName:h.name||'',motherId:n.animalId,motherName:m.name||n.name||'',exitDate,knownDescendants:desc.length,lastDescendant:desc.map(d=>effectiveAnimalData(d).birthDate).filter(Boolean).sort().at(-1)||'',reason:'Mère non négative sortie récemment sans descendant de moins de 9 mois déjà renseigné'});
  }
  return out.sort((a,b)=>String(b.exitDate).localeCompare(String(a.exitDate))||String(a.ede).localeCompare(String(b.ede)));
};

/* Nouveau CDC : toute introduction en cheptel Garantie nécessite une PS1.
   - avant PS1 : EXCIN à créer, quelle que soit la provenance ;
   - si EXCIN existe puis PS1 réalisée : EXCIN à clôturer ;
   - si Paratu découvre introduction + PS1 ensemble sans EXCIN : ne rien créer ;
   - après PS1 : provenance Garantie = terminé ; provenance non Garantie = attente PS2 à +9 mois. */
agdsControlRows=function(){
  const rows=[];
  for(const d of state.descendants){
    const h=herdByEde(d.ede)||{},e=effectiveAnimalData(d),st=descState_v194(d);
    if(st==='closed'||st==='ok'||st==='ignoredMale')continue;
    let category='À vérifier AGDS',evidence='';
    if(st==='missing')category='Créer EXCME AGDS';
    if(st==='close'){category=d.excinAgds?'À clôturer AGDS':'Créer + clôturer AGDS';evidence=trackingClosureEvidence(d);}
    rows.push({kind:'Descendant',code:'EXCME',id:d.id,ede:d.ede,herdName:h.name||'',animalId:d.animalId,motherId:e.motherId||d.motherId||'',entryDate:'',birthDate:e.birthDate||'',exitDate:e.exitDate||'',result:d.result||d.control||'',agdsKnown:!!d.excinAgds,category,evidence,paratuAfter:st==='close'?'Le retour AGDS permettra de confirmer la clôture EXCME.':st==='missing'?'Créer l’EXCME dans AGDS puis marquer la ligne vérifiée.':'Vérifier si un EXCME existe dans AGDS.'});
  }
  for(const i of state.introductions){
    const h=herdByEde(i.ede)||{};
    if(!introReceivingHerdIsGuarantee_v189(i)||i.introWorkBaselineV187||i.excinClosed)continue;
    const e=effectiveAnimalData(i),known=!!i.excinAgds,hasPs1=introHasFirstPS_v196(i),originState=originGuaranteeState_v185(i);

    if(hasPs1){
      // Si aucune EXCIN n'a été créée avant la PS1, il n'y a rien à créer rétroactivement.
      if(!known)continue;
      const evidence=trackingClosureEvidence(i)||'PS1 réalisée';
      rows.push({kind:'Introduction',code:'EXCIN',id:i.id,ede:i.ede,herdName:h.name||'',animalId:i.animalId,motherId:'',entryDate:i.entryDate||i.introductionDate||'',birthDate:e.birthDate||'',exitDate:e.exitDate||'',result:i.ps1Result||i.serology||i.serologyResult||i.result||i.control||'',agdsKnown:true,category:'À clôturer AGDS',evidence,paratuAfter:originState===false?'Après clôture EXCIN : attente PS2 à 9 mois après la PS1.':'Après clôture EXCIN : aucune PS2 si la provenance est Garantie / favorable.'});
      continue;
    }

    // EXCIN déjà créée et PS1 pas encore faite : le dossier reste simplement ouvert, sans nouvelle action AGDS.
    if(known)continue;
    rows.push({kind:'Introduction',code:'EXCIN',id:i.id,ede:i.ede,herdName:h.name||'',animalId:i.animalId,motherId:'',entryDate:i.entryDate||i.introductionDate||'',birthDate:e.birthDate||'',exitDate:e.exitDate||'',result:'',agdsKnown:false,category:'Créer EXCIN AGDS',evidence:'',paratuAfter:'EXCIN à garder ouverte jusqu’à la PS1. Après PS1 : clôture EXCIN ; si provenance non Garantie, attente PS2 à +9 mois.'});
  }
  return rows.sort((a,b)=>String(a.ede).localeCompare(String(b.ede),'fr',{numeric:true})||String(a.animalId).localeCompare(String(b.animalId),'fr',{numeric:true}));
};

const memoViewHTML_v196_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v196_base()+`<div class="card"><h2>Contrôle AGDS — règles v1.2.96</h2><p><b>Nouveau cahier des charges :</b> toute introduction en cheptel Garantie nécessite une PS1, y compris si le bovin provient d'un cheptel Garantie. Tant que la PS1 n'est pas réalisée, une EXCIN peut être créée. Si la PS1 est déjà connue au moment du contrôle, Paratu ne demande pas de créer une EXCIN rétroactivement. Si une EXCIN avait été créée avant la PS1, elle passe à clôturer après la PS1. Une provenance non Garantie reste ensuite en attente de PS2 à +9 mois. Les mâles sont exclus des contrôles de descendance, y compris pour les animaux historiques dont le sexe n'était plus présent dans le dernier import.</p></div>`;};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.96 ===== */

/* ===== v1.2.98 — correction taureaux historiques ===== */
/* Les alertes 'Mères sorties' utilisent désormais le sexe courant OU le sexe de l'historique embarqué. Aucun nouvel import animaux n'est requis pour reconnaître un taureau déjà connu. */

/* ===== v1.2.98 — synchronisation du seed navigateur =====
Le fichier history_seed.js est régénéré depuis migration/history_seed.json afin que les sexes connus, notamment 6515301836 = M, soient disponibles sans nouvel import animaux.
===== fin v1.2.98 ===== */

/* ===== v1.2.99 — campagne & couleurs =====
- Sans contrat : même fond jaune que les Assainissements dans Campagne.
- Correction de l'alternance Garantie : 0I/inter => année intermédiaire suivante ; 0N/année >1 => dépistage 24-72 mois suivant.
- Réparation automatique des programmations déjà créées lors d'une bascule de campagne (ex. 65216002 en 2026/2027).
===== fin v1.2.99 ===== */

/* ===== v1.2.100 — clôture manuelle des alertes de descendance =====
- Ajout d'un bouton « Descendance vérifiée — clôturer » dans « Mères sorties — descendance à vérifier ».
- La clôture est mémorisée avec date, EDE et n° de mère et reste acquittée après réimport.
- Les mâles restent exclus du contrôle de descendance.
===== fin v1.2.100 ===== */


/* ===== v1.2.101 — nouvelles introductions toujours à vérifier =====
- Une nouvelle introduction créée par import AGDS démarre explicitement avec « Vérifié = Non ».
- Le statut de provenance importé ne suffit plus à faire disparaître une nouvelle ligne de la file « À vérifier ».
- Migration automatique des introductions du lot actif créées avant ce correctif et jamais vérifiées manuellement.
===== fin v1.2.101 ===== */


/* ===== v1.2.102 — EXCIN saisissable depuis le suivi centralisé des introductions =====
- Ajout de la case « EXCIN » directement dans « Contrôles après introduction — gestion centralisée ».
- La colonne EXCIN est placée avant « Provenance / statut » pour permettre un enregistrement complet depuis cette grille.
- Cocher/décocher EXCIN ne marque plus automatiquement la ligne comme vérifiée ; la ligne peut donc rester visible jusqu'à la saisie du statut de provenance ou des PS.
===== fin v1.2.102 ===== */


/* ===== v1.2.103 — introductions suivies par épisode de séjour =====
- Une introduction est désormais traitée comme un épisode indépendant identifié par EDE + bovin + date d’entrée.
- La sortie globale actuelle du bovin n’est plus utilisée pour fermer une ancienne introduction.
- Ajout de « Sortie épisode » et « Clôturée » dans la gestion centralisée.
- Une EXCIN clôturée depuis la grille prend comme date de fin la date de sortie de l’épisode.
- Un retour ultérieur du même bovin dans le même élevage conserve un nouveau suivi séparé.
===== fin v1.2.103 ===== */




/* ===== v1.2.105 — sorties des épisodes d’introduction depuis export animaux AGDS ===== */
const introFollowupInfo_v1105_base=introFollowupInfo_v185;
introFollowupInfo_v185=function(i){
  const f=introFollowupInfo_v1105_base(i),exit=dateISO(i?.episodeExitDate||i?.exitDate||'');
  if(exit&&!f.ps1Date){
    const alerts=[`Sorti le ${fmtDate(exit)} sans PS1`];
    if(i?.excinAgds&&!i?.excinClosed)alerts.push('EXCIN à clôturer à la date de sortie');
    else if(i?.excinClosed)alerts.push('EXCIN clôturée');
    else alerts.push('Aucune PS1 à faire dans cet épisode');
    return {...f,controlLabel:alerts.join(' · '),actionable:!!(i?.excinAgds&&!i?.excinClosed),exitedBeforePs1:true};
  }
  return f;
};
const introControlCategory_v1105_base=introControlCategory_v186;
introControlCategory_v186=function(i){
  const f=introFollowupInfo_v185(i),exit=dateISO(i?.episodeExitDate||i?.exitDate||'');
  if(exit&&!f.ps1Date)return i?.excinAgds&&!i?.excinClosed?'exitclose':'done';
  return introControlCategory_v1105_base(i);
};
/* Les compteurs PS1/PS2 ne doivent pas compter les épisodes déjà sortis sans contrôle. */
const introControlRows_v1105_base=introControlRows_v194;
introControlRows_v194=function(){
  return introControlRows_v1105_base().map(x=>{
    const f=introFollowupInfo_v185(x.i),dueCat=introControlCategory_v186(x.i);
    return {...x,f,dueCat,cat:!x.workActive?'baseline':(!x.reviewed?'verify':dueCat)};
  });
};
/* ===== fin v1.2.105 ===== */
/* ===== v1.2.104 — date de sortie éditable dans la fiche introduction =====
- Ajout du champ « Date sortie de cet épisode » dans Modifier/Ajouter une introduction.
- Une clôture EXCIN exige désormais une date de sortie d'épisode et utilise cette date comme date de fin EXCIN.
- La sortie est propre à l'épisode EDE + bovin + date d'introduction, sans reprendre la sortie globale du bovin.
===== fin v1.2.104 ===== */


/* ===== v1.2.106 — règle EXCIN/PS paramétrable selon provenance ===== */
function introExcinPolicy_v1106(){
  return String(state.meta.introExcinPolicyV1106||'origin_based');
}
function introPolicyDecision_v1106(i){
  const policy=introExcinPolicy_v1106(),originState=originGuaranteeState_v185(i);
  if(policy==='all_until_ps1'){
    return {policy,originState,excinRequired:true,ps2Required:originState===false,
      short:'EXCIN jusqu’à PS1 pour toute provenance',
      detail:originState===false?'EXCIN jusqu’à PS1 puis PS2 à +9 mois':'EXCIN jusqu’à PS1 ; pas de PS2 si provenance Garantie / favorable'};
  }
  if(originState===true)return {policy,originState,excinRequired:false,ps2Required:false,short:'PS1 sans EXCIN',detail:'Provenance Garantie / favorable : PS1 requise, sans EXCIN ; pas de PS2.'};
  if(originState===false)return {policy,originState,excinRequired:true,ps2Required:true,short:'EXCIN jusqu’à PS1 puis PS2',detail:'Provenance non Garantie / sans statut : EXCIN jusqu’à la PS1, clôture à la PS1, puis PS2 à +9 mois.'};
  return {policy,originState,excinRequired:null,ps2Required:null,short:'Provenance à qualifier',detail:'Qualifier la provenance : Garantie = PS1 sans EXCIN ; non Garantie = EXCIN jusqu’à PS1 puis PS2 à +9 mois.'};
}
function introPolicySummary_v1106(){
  if(introExcinPolicy_v1106()==='all_until_ps1')return 'Règle active : EXCIN jusqu’à la PS1 pour toutes les introductions. Après PS1, PS2 uniquement si provenance non Garantie.';
  return 'Règle active : provenance Garantie = PS1 sans EXCIN ; provenance non Garantie = EXCIN jusqu’à la PS1, puis clôture EXCIN et PS2 à +9 mois.';
}
function introPolicySettingsHTML_v1106(){
  const p=introExcinPolicy_v1106();
  return `<div class="card" id="introPolicySettings"><h2>Règle introductions — EXCIN / PS1 / PS2</h2><p class="help">Cette règle pilote les alertes et la liste Contrôle AGDS. Elle reste visible dans le suivi centralisé pour rappeler le mode de calcul.</p><div class="field"><label>Politique EXCIN</label><select id="introExcinPolicy"><option value="origin_based" ${p==='origin_based'?'selected':''}>Selon provenance — Garantie : PS1 sans EXCIN ; non Garantie : EXCIN jusqu’à PS1 puis PS2</option><option value="all_until_ps1" ${p==='all_until_ps1'?'selected':''}>EXCIN pour toutes les introductions jusqu’à PS1 (ancien fonctionnement)</option></select></div><div class="notice" style="margin-top:10px">${esc(introPolicySummary_v1106())}</div><div class="actions" style="margin-top:10px"><button class="primary" id="saveIntroExcinPolicy">Enregistrer la règle</button></div></div>`;
}

const introFollowupInfo_v1106_base=introFollowupInfo_v185;
introFollowupInfo_v185=function(i){
  const f=introFollowupInfo_v1106_base(i),d=introPolicyDecision_v1106(i),exit=dateISO(i?.episodeExitDate||i?.exitDate||''),hasPs1=!!f.ps1Date;
  let label=String(f.controlLabel||'');
  if(exit&&!hasPs1){
    if(d.excinRequired===false)label=`Sorti le ${fmtDate(exit)} sans PS1 · aucune EXCIN requise pour cette provenance`;
    else if(d.excinRequired===true){
      if(i?.excinClosed)label=`Sorti le ${fmtDate(exit)} sans PS1 · EXCIN clôturée`;
      else if(i?.excinAgds)label=`Sorti le ${fmtDate(exit)} sans PS1 · EXCIN à clôturer au ${fmtDate(exit)}`;
      else label=`Sorti le ${fmtDate(exit)} sans PS1 · EXCIN manquante : créer puis clôturer au ${fmtDate(exit)}`;
    }else label=`Sorti le ${fmtDate(exit)} sans PS1 · provenance à qualifier pour déterminer l’EXCIN`;
  }else if(!hasPs1){
    if(d.excinRequired===false)label=`${label} · Règle : PS1 sans EXCIN`;
    else if(d.excinRequired===true)label=`${label} · Règle : EXCIN jusqu’à PS1`;
    else label=`${label} · Règle EXCIN : qualifier la provenance`;
  }else if(d.originState===false&&!f.ps2Date){
    label=`${label} · Après PS1 : EXCIN à clôturer si ouverte, puis PS2 à +9 mois`;
  }else if(d.originState===true){
    label=`${label} · Provenance Garantie : pas de PS2`;
  }
  return {...f,controlLabel:label,policyDecision:d};
};

/* Politique métier dans Contrôle AGDS. */
agdsControlRows=function(){
  const rows=[];
  for(const d of state.descendants){
    const h=herdByEde(d.ede)||{},e=effectiveAnimalData(d),st=descState_v194(d);
    if(st==='closed'||st==='ok'||st==='ignoredMale')continue;
    let category='À vérifier AGDS',evidence='';
    if(st==='missing')category='Créer EXCME AGDS';
    if(st==='close'){category=d.excinAgds?'À clôturer AGDS':'Créer + clôturer AGDS';evidence=trackingClosureEvidence(d);}
    rows.push({kind:'Descendant',code:'EXCME',id:d.id,ede:d.ede,herdName:h.name||'',animalId:d.animalId,motherId:e.motherId||d.motherId||'',entryDate:'',birthDate:e.birthDate||'',exitDate:e.exitDate||'',result:d.result||d.control||'',agdsKnown:!!d.excinAgds,category,evidence,paratuAfter:st==='close'?'Le retour AGDS permettra de confirmer la clôture EXCME.':st==='missing'?'Créer l’EXCME dans AGDS puis marquer la ligne vérifiée.':'Vérifier si un EXCME existe dans AGDS.'});
  }
  for(const i of state.introductions){
    const h=herdByEde(i.ede)||{};
    if(!introReceivingHerdIsGuarantee_v189(i)||i.introWorkBaselineV187||i.excinClosed)continue;
    const e=effectiveAnimalData(i),known=!!i.excinAgds,hasPs1=introHasFirstPS_v196(i),decision=introPolicyDecision_v1106(i),exit=dateISO(i.episodeExitDate||i.exitDate||'');

    if(decision.excinRequired===null){
      if(!hasPs1&&!known)rows.push({kind:'Introduction',code:'EXCIN',id:i.id,ede:i.ede,herdName:h.name||'',animalId:i.animalId,motherId:'',entryDate:i.entryDate||i.introductionDate||'',birthDate:e.birthDate||'',exitDate:exit,result:'',agdsKnown:false,category:'Statut provenance à vérifier',evidence:'',paratuAfter:'Qualifier la provenance : Garantie = PS1 sans EXCIN ; non Garantie = EXCIN jusqu’à PS1 puis PS2.'});
      continue;
    }

    if(hasPs1){
      if(!known)continue; // pas de création rétroactive d'EXCIN après PS1
      const evidence=trackingClosureEvidence(i)||'PS1 réalisée';
      rows.push({kind:'Introduction',code:'EXCIN',id:i.id,ede:i.ede,herdName:h.name||'',animalId:i.animalId,motherId:'',entryDate:i.entryDate||i.introductionDate||'',birthDate:e.birthDate||'',exitDate:exit,result:i.ps1Result||i.serology||i.serologyResult||i.result||i.control||'',agdsKnown:true,category:'À clôturer AGDS',evidence,paratuAfter:decision.originState===false?'Après clôture EXCIN : PS2 à 9 mois après la PS1.':'Après clôture de cet ancien EXCIN : aucune PS2 si provenance Garantie / favorable.'});
      continue;
    }

    if(exit){
      if(decision.excinRequired===false)continue;
      rows.push({kind:'Introduction',code:'EXCIN',id:i.id,ede:i.ede,herdName:h.name||'',animalId:i.animalId,motherId:'',entryDate:i.entryDate||i.introductionDate||'',birthDate:e.birthDate||'',exitDate:exit,result:'',agdsKnown:known,category:known?'À clôturer AGDS':'Créer + clôturer AGDS',evidence:`Sortie le ${fmtDate(exit)} avant PS1`,paratuAfter:`Clôturer l’EXCIN au ${fmtDate(exit)}. Aucun contrôle PS1 à faire après la sortie de cet épisode.`});
      continue;
    }

    if(decision.excinRequired===false)continue; // Garantie : PS1 suivie, mais aucune EXCIN à créer.
    if(known)continue; // EXCIN ouverte, attente PS1.
    rows.push({kind:'Introduction',code:'EXCIN',id:i.id,ede:i.ede,herdName:h.name||'',animalId:i.animalId,motherId:'',entryDate:i.entryDate||i.introductionDate||'',birthDate:e.birthDate||'',exitDate:'',result:'',agdsKnown:false,category:'Créer EXCIN AGDS',evidence:'',paratuAfter:'EXCIN à garder ouverte jusqu’à la PS1 ; après PS1, clôturer l’EXCIN et prévoir une PS2 à +9 mois.'});
  }
  return rows.sort((a,b)=>String(a.ede).localeCompare(String(b.ede),'fr',{numeric:true})||String(a.animalId).localeCompare(String(b.animalId),'fr',{numeric:true}));
};

/* Ligne centralisée : rappel de la règle et prévention des EXCIN inutiles sur provenance Garantie. */
introControlRowHTML_v194=function(x){
  const {i,h,f,cat,reviewed}=x,e=effectiveAnimalData(i),d=introPolicyDecision_v1106(i),exit=dateISO(i.episodeExitDate||i.exitDate||'');
  const disableExcin=d.excinRequired===false&&!i.excinAgds;
  return `<tr class="intro-control-row ${exit?'animal-exited-row':''}" data-intro-id="${esc(i.id)}" data-intro-cat="${esc(cat)}" data-dept="${x.dept||''}">
    <td data-sort-value="${esc(digits(i.ede||''))}">${esc(i.ede||'')}<div class="help">${esc(h.name||'')}</div></td>
    <td data-sort-value="${esc(digits(i.animalId||''))}"><strong>${esc(i.animalId||'')}</strong></td>
    <td data-nosort="1"><label class="inline-check"><input type="checkbox" class="intro-central-field" data-field="introReviewedV194" ${reviewed?'checked':''}> ${reviewed?'Oui':'Non'}</label></td>
    <td>${fmtDate(i.entryDate||i.introductionDate)}<div class="help">${esc(f.ageClass)} · 18 mois ${fmtDate(f.date18m)}</div></td>
    <td><input class="short-date intro-central-field compact-input" data-field="episodeExitDate" value="${esc(shortDateValue(exit||''))}" placeholder="JJMMAA"><div class="help">${exit?'Sorti':'Présent sur cet épisode'}</div></td>
    <td data-nosort="1"><label class="inline-check"><input type="checkbox" class="intro-central-field" data-field="excinAgds" ${i.excinAgds?'checked':''} ${disableExcin?'disabled':''}> ${i.excinAgds?'Oui':disableExcin?'Non requise':'Non'}</label><div class="help">${esc(d.short)}</div></td>
    <td data-nosort="1"><label class="inline-check"><input type="checkbox" class="intro-central-field" data-field="excinClosed" ${i.excinClosed?'checked':''} ${!i.excinAgds?'disabled':''}> ${i.excinClosed?'Oui':'Non'}</label>${i.excinClosed&&exit?`<div class="help">au ${fmtDate(exit)}</div>`:''}</td>
    <td>${esc(i.origin||'')}<select class="intro-central-field" data-field="originStatus">${introStatusOptions_v186(i.originStatus||'')}</select></td>
    <td><input class="short-date intro-central-field compact-input" data-field="ps1Date" value="${esc(shortDateValue(f.ps1Date||''))}" placeholder="JJMMAA"><input class="intro-central-field compact-input" data-field="ps1Result" value="${esc(f.ps1Result||'')}" placeholder="résultat"></td>
    <td><select class="intro-central-field" data-field="ps2RequiredOverride">${introPs2OverrideOptions_v186(i.ps2RequiredOverride||'')}</select><div class="help">Calcul : ${esc(f.ps2RequiredLabel)}</div></td>
    <td class="intro-ps2-due">${fmtDate(f.ps2Due)}${f.ps2Required&&!f.ps2Due?'<div class="help">PS1 nécessaire</div>':''}</td>
    <td><input class="short-date intro-central-field compact-input" data-field="ps2Date" value="${esc(shortDateValue(f.ps2Date||''))}" placeholder="JJMMAA"><input class="intro-central-field compact-input" data-field="ps2Result" value="${esc(f.ps2Result||'')}" placeholder="résultat"></td>
    <td class="intro-control-alert"><span class="tracking-status ${f.actionable?'warn':''}">${esc(f.controlLabel)}</span></td>
  </tr>`;
};

const introControlPanel_v1106_base=introControlPanel_v186;
introControlPanel_v186=function(){
  const html=introControlPanel_v1106_base();
  return html.replace('<div class="page-head">',`<div class="notice" style="margin-bottom:12px"><b>Règle métier active :</b> ${esc(introPolicySummary_v1106())}</div><div class="page-head">`);
};

const openIntroForm_v1106_base=openIntroForm;
openIntroForm=function(defaultEde='',editId=''){
  const r=openIntroForm_v1106_base(defaultEde,editId);
  const body=$('#modalBody');if(body){const h=body.querySelector('h2');if(h){const n=document.createElement('div');n.className='notice';n.style.marginBottom='12px';n.innerHTML=`<b>Règle métier active :</b> ${esc(introPolicySummary_v1106())}`;h.insertAdjacentElement('afterend',n);}}
  return r;
};

const settingsView_v1106_base=views.settings;
views.settings=function(){return settingsView_v1106_base()+introPolicySettingsHTML_v1106();};
const bindView_v1106_base=bindView;
bindView=function(){
  bindView_v1106_base();
  if(state.view==='settings'&&$('#saveIntroExcinPolicy'))$('#saveIntroExcinPolicy').onclick=async()=>{
    if(!ensureWrite())return;
    await setMeta('introExcinPolicyV1106',$('#introExcinPolicy').value||'origin_based');
    render();toast('Règle introductions enregistrée');
  };
};

const memoViewHTML_v1106_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v1106_base()+`<div class="card"><h2>Règle EXCIN / PS paramétrable</h2><p>${esc(introPolicySummary_v1106())}</p><p class="help">Cette règle se change dans Paramètres → Règle introductions — EXCIN / PS1 / PS2. La provenance Garantie impose toujours une PS1 ; dans le mode actuel elle ne génère pas d’EXCIN. La provenance non Garantie génère une EXCIN jusqu’à PS1, puis une PS2 à +9 mois.</p></div>`;};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.106 ===== */


/* ===== v1.2.107 — import analyses AGDS : campagne auto + récapitulatif =====
- Si une prophylaxie est importée sans fiche campagne existante, la campagne correspondante est créée automatiquement.
- L'analyse remonte alors immédiatement dans « À traiter ».
- Après import, affichage d'un récapitulatif : prophylaxies importées, campagne(s), EDE, dépistés, positifs, fiches campagne créées et lignes rejetées.
===== fin v1.2.107 ===== */


/* ===== v1.2.108 — compatibilité exports AGDS sous forme ="..." =====
- Le parseur CSV retire désormais le préfixe = laissé par les exports AGDS (ex. =PTB, =S, =I, =P après lecture CSV).
- Les imports analyses reconnaissent donc correctement les critères PTB / S / I / P.
===== fin v1.2.108 ===== */


/* ===== v1.2.109 — séparation Contrôle prophylaxie PTB / analyses exploitation =====
- Ajout d’un import dédié « Contrôle prophylaxie PTB » 32 et 65, fichier principal de campagne.
- Le fichier « analyses exploitation » reste un import allégé complémentaire.
- Le mémo indique désormais explicitement quel fichier utiliser et depuis quel bouton.
===== fin v1.2.109 ===== */


/* ===== v1.2.110 — prophylaxies AGDS réalisées en plusieurs passages =====
- Chaque ligne « Contrôle prophylaxie PTB » est conservée comme un lot distinct, même pour le même EDE et la même date.
- Le résultat de campagne cumule tous les passages d’un même EDE/campagne : dépistés, positifs et négatifs.
- Les populations prévues ne sont pas additionnées entre lignes ; elles sont reprises comme population de référence.
- Le récapitulatif d’import indique les cheptels ayant plusieurs passages et leur total cumulé.
===== fin v1.2.110 ===== */


/* ===== v1.2.111 — file de traitement engagés uniquement + priorités couleur ===== */
function ptbPriorityVisualV111(a){
  const h=herdByEde(a?.ede)||{},c=currentCampaignRecord(a?.ede,state.campaign)||{};
  const mode=norm(effectiveHerdMode(h,c)||h.mode||'');
  const assain=mode.includes('assain');
  const nonNeg=num(a?.positive)>0||num(a?.doubtful)>0||num(a?.hemolyzed)>0||num(a?.uninterpretable)>0;
  if(assain&&nonNeg)return{cls:'ptb-assain-positive',label:'Assainissement · non négatif',badge:'orange'};
  if(!assain&&nonNeg)return{cls:'ptb-guarantee-positive',label:'Garantie · non négatif',badge:'red'};
  if(assain)return{cls:'ptb-assain-negative',label:'Assainissement · négatif',badge:'green'};
  return{cls:'ptb-guarantee-negative',label:'Garantie · négatif',badge:'yellow'};
}
function priorityListV111(){
  const rows=campaignEffectiveRows().map(c=>c.analysis).filter(a=>a&&!a.isHistorical&&a.status!=='TRAITÉ'&&isEngagedHerd(herdByEde(a.ede)||{})).sort((a,b)=>{
    const va=ptbPriorityVisualV111(a),vb=ptbPriorityVisualV111(b),rank={"ptb-guarantee-positive":1,"ptb-assain-positive":2,"ptb-guarantee-negative":3,"ptb-assain-negative":4};
    return (rank[va.cls]||9)-(rank[vb.cls]||9)||String(herdByEde(a.ede)?.name||a.ede).localeCompare(String(herdByEde(b.ede)?.name||b.ede),'fr');
  });
  const base=rows.length?`<div class="priority-legend-v111"><span class="legend-chip guarantee-positive">Garantie non négatif</span><span class="legend-chip assain-positive">Assainissement non négatif</span><span class="legend-chip guarantee-negative">Garantie négatif</span><span class="legend-chip assain-negative">Assainissement négatif</span></div><div class="priority-list">${rows.map(a=>{const p=managementProposal(a.ede,a),v=ptbPriorityVisualV111(a),badge=a.positive>0?`${a.positive} positif(s)`:'Résultat à valider',meta=`EDE ${esc(a.ede)} · ${a.tested} dépistés · ${a.negative} négatifs · ${fmtDate(a.last)} · ${esc(p.caseRef)}`;return`<div class="priority-item ${v.cls}"><div class="priority-bar"></div><div class="priority-body"><div class="priority-title"><span>${esc(herdByEde(a.ede)?.name||a.ede)}</span><span class="badge ${v.badge}">${badge}</span><span class="priority-mode-label">${esc(v.label)}</span></div><div class="priority-meta">${meta}</div><div class="mini">${esc(p.qualification)} · N+1 : ${esc(p.nextScreening)}</div></div><div class="priority-action"><button class="primary" data-herd="${esc(a.ede)}">Ouvrir</button></div></div>`}).join('')}</div>`:'<div class="empty-state">Aucun dossier nécessitant un traitement.</div>';
  const xs=sigalInterventionCrossChecks().filter(x=>isEngagedHerd(x.herd||herdByEde(x.ede)||{}));
  const extra=xs.length?`<div class="priority-list">${xs.map(x=>`<div class="priority-item ptb-sigal-check"><div class="priority-bar"></div><div class="priority-body"><div class="priority-title"><span>${esc(x.herd?.name||x.ede)}</span><span class="badge ${x.intermediate?'yellow':'orange'}">${esc(x.intermediate?'Prophy faite · année intermédiaire':'PTB absente AGDS')}</span></div><div class="priority-meta">EDE ${esc(x.ede)} · prophylaxie générale retrouvée dans SIGAL · aucun résultat PTB retrouvé dans AGDS pour ${esc(state.campaign)}</div><div class="mini">${esc(x.detail)}</div></div><div class="priority-action"><button class="primary" data-herd="${esc(x.ede)}">Ouvrir</button></div></div>`).join('')}</div>`:'';
  return extra+base;
}
priorityList=priorityListV111;
views.todo=function(){
  const engagedSet=new Set(engagedHerds().map(h=>String(h.ede)));
  const all=campaignEffectiveRows().map(c=>c.analysis).filter(a=>a&&engagedSet.has(String(a.ede))),oopEdes=new Set(state.herds.filter(h=>isEngagedHerd(h)&&activeOutOfProphyPositive(h.ede,state.campaign)).map(h=>String(h.ede))),importOpen=new Set(all.filter(x=>!x.isHistorical&&x.status!=='TRAITÉ').map(x=>String(x.ede))),sigalOpen=new Set(sigalInterventionCrossChecks().filter(x=>engagedSet.has(String(x.ede))).map(x=>String(x.ede))),pos=new Set([...all.filter(x=>!x.isHistorical&&x.positive>0&&x.status!=='TRAITÉ').map(x=>String(x.ede)),...oopEdes]).size,todo=new Set([...importOpen,...oopEdes,...sigalOpen]).size,treated=all.filter(x=>x.isHistorical||x.status==='TRAITÉ').length,histOnly=all.filter(x=>x.isHistorical).length;
  return pageHead('À traiter',`Priorités - campagne ${esc(state.campaign)}`,`<button class="primary" data-go="imports">Importer des résultats</button>`)+`<div class="grid kpi-grid">${kpi('Résultats reçus',all.length,`${engagedHerds().length} engagés`)}${kpi('À traiter',todo,'dossiers ouverts')}${kpi('Positifs à traiter',pos,'résultats importés non clôturés')}${kpi('Traités / clôturés',treated,'validés ou repris de l’historique')}</div>${sigalOpen.size?`<div class="card"><div class="help"><b>Croisement SIGAL / AGDS :</b> ${sigalOpen.size} cheptel(s) engagés ont une prophylaxie générale retrouvée dans SIGAL mais pas de prophylaxie PTB retrouvée dans le contrôle AGDS.</div></div>`:''}${histOnly&&state.analysisLots.filter(x=>x.campaign===state.campaign&&engagedSet.has(String(x.ede))).length===0?`<div class="card"><div class="help"><b>Information :</b> ${histOnly} résultat(s) sont actuellement lus depuis l’historique de campagne.</div></div>`:''}${motherDescendanceAlertsHTML()}<div class="card"><h2>File de traitement</h2><p class="help"><b>Uniquement les éleveurs engagés.</b> Priorité couleur : Garantie non négatif = rouge · Assainissement non négatif = orange · Garantie négatif = jaune · Assainissement négatif = vert pâle.</p>${priorityList()}</div>`;
};
/* ===== fin v1.2.111 ===== */


/* ===== v1.2.113 — correction manuelle des passages importés =====
- Aucun douteux n'est déduit automatiquement à partir de « Nb bovins positifs ».
- Seul « Nb analyses positives » alimente automatiquement les positifs.
- Chaque passage importé peut être ouvert avec « Modifier » pour compléter douteux, hémolysés, ininterprétables, dossier labo et commentaire.
- Les compléments manuels sont réappliqués au même passage lors d'un nouvel import.
===== fin v1.2.113 ===== */

/* ===== v1.2.115 — reconstruction sur la bonne base =====
- Base v1.2.111 conservée : uniquement cheptels engagés dans la file de traitement et couleurs de priorité.
- Réintégration du détail et de la modification manuelle des passages sans régression.
===== fin v1.2.115 ===== */


/* ===== v1.2.116 — clôture directe file de traitement + préremplissage Assainissement ===== */
function assainissementClosureSummaryV116(ede){
  const h=herdByEde(ede)||{},c=currentCampaignRecord(ede,state.campaign)||{};
  const agds=String(h.qualificationAgds||h.currentQualification||c.status||'').trim();
  const sigal=String(h.qualificationSigalCurrent||h.qualificationNational||'').trim();
  const status=String(h.statusOverride||c.status||'Assainissement').trim();
  return {agds,sigal,status,next:'>24 mois'};
}

function openAssainissementQuickClosureV116(ede){
  if(!ensureWrite())return;
  const h=herdByEde(ede)||{},a=effectiveAnalysisForHerd(ede),t=state.analysisTreatments.find(x=>x.id===key(String(ede),state.campaign))||a?.treatment||{},s=assainissementClosureSummaryV116(ede);
  const nonNeg=num(a?.positive)+num(a?.doubtful)+num(a?.hemolyzed)+num(a?.uninterpretable);
  openModal(`<h2>Traité / clôturer — ${esc(h.name||ede)}</h2>
    <div class="notice"><b>Assainissement :</b> maintien du cheptel en Assainissement. Les qualifications existantes ne sont pas modifiées. Pour N+1, la programmation est préremplie sur <b>tous les bovins ≥24 mois – sérologie individuelle</b>.</div>
    <div class="form-grid">
      <div class="field"><label>Date d’actualisation</label><input id="assCloseDateV116" class="short-date" value="${esc(shortDateValue(t.treatmentDate||today()))}" placeholder="JJMMAA"></div>
      <div class="field"><label>Mode N+1</label><input value="Assainissement" readonly></div>
      <div class="field"><label>Qualification AGDS conservée</label><input value="${esc(s.agds||'Inchangée')}" readonly></div>
      <div class="field"><label>Qualification SIGAL conservée</label><input value="${esc(s.sigal||'Inchangée')}" readonly></div>
      <div class="field"><label>Animaux à dépister N+1</label><input value="Tous bovins ≥24 mois – sérologie individuelle" readonly></div>
      <div class="field"><label>Non négatifs de cette prophylaxie</label><input value="${nonNeg}" readonly></div>
      <div class="field full"><label>Commentaire</label><textarea id="assCloseCommentV116">${esc(t.comment||'')}</textarea></div>
    </div>
    <div class="actions"><button class="primary" id="saveAssCloseV116">Valider / clôturer</button></div>`);
  bindShortDateInputs($('#modalBody'));
  $('#saveAssCloseV116').onclick=async()=>{
    const treatmentDate=readShortDate('#assCloseDateV116',{required:true,label:'Date d’actualisation'});if(treatmentDate===null)return;
    const tr={...t,id:key(String(ede),state.campaign),ede:String(ede),campaign:state.campaign,treatmentDate,qualificationUpdated:true,positivesManaged:true,comment:$('#assCloseCommentV116').value.trim(),updatedAt:new Date().toISOString(),closureMode:'assainissement_auto_v116'};
    await db.put('analysisTreatments',tr);state.analysisTreatments=await db.all('analysisTreatments');
    const herd={...h,mode:'Assainissement',nextScreeningOverride:'>24 mois',nextScreeningManual:false,lastUpdatedAt:new Date().toISOString(),lastUpdatedReason:'Assainissement : prophylaxie traitée, qualifications inchangées, N+1 >24 mois'};
    await db.put('herds',herd);state.herds=await db.all('herds');
    const next=nextCampaign(state.campaign),existingNext=currentCampaignRecord(ede,next);
    if(existingNext){
      await db.put('campaigns',{...existingNext,mode:'Assainissement',screeningPlanned:'>24 mois',intermediateYear:false});
      state.campaigns=await db.all('campaigns');
    }
    await touchHerd(ede,'Prophylaxie Assainissement traitée / clôturée');closeModal();render();toast('Prophylaxie clôturée · Assainissement maintenu · N+1 >24 mois');
  };
}

function openTreatmentClosureFromTodoV116(ede){
  const h=herdByEde(ede)||{};
  if(isAssainissement(h))return openAssainissementQuickClosureV116(ede);
  return openAnalysisValidation(ede);
}

function enhanceTodoCloseButtonsV116(){
  if(state.view!=='todo')return;
  $$('.priority-item').forEach(card=>{
    const action=card.querySelector('.priority-action'),open=action?.querySelector('[data-herd]');
    const ede=open?.dataset?.herd;if(!action||!ede||action.querySelector('.todo-close-v116'))return;
    const a=effectiveAnalysisForHerd(ede);if(!a||a.isHistorical||a.status==='TRAITÉ')return;
    const b=document.createElement('button');b.type='button';b.className='ghost todo-close-v116';b.textContent='Traité / clôturer';
    b.onclick=e=>{e.preventDefault();e.stopPropagation();openTreatmentClosureFromTodoV116(ede)};
    action.appendChild(b);
  });
}
const bindView_v116_base=bindView;
bindView=function(){bindView_v116_base();enhanceTodoCloseButtonsV116();};

const memoViewHTML_v116_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v116_base()+`<div class="card"><h2>Clôture de la file de traitement</h2><p>Chaque prophylaxie de la file « À traiter » dispose d’un bouton <b>Traité / clôturer</b>. En Assainissement, la clôture conserve automatiquement les qualifications existantes, actualise la date et programme N+1 sur <b>tous les bovins ≥24 mois – sérologie individuelle</b>. Une saisie manuelle déjà faite reste prioritaire.</p></div>`;};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.116 ===== */


/* ===== v1.2.117 — descendant devenu lui-même non négatif ===== */
function descendantActiveNonNegativeV117(d){
  if(!d)return null;
  const ede=String(d.ede||''),animalId=String(d.animalId||'');
  if(!animalId)return null;
  return (state.nonnegatives||[]).find(n=>String(n.ede||'')===ede&&String(n.animalId||'')===animalId&&isCountedNonNegative(n))||null;
}
function descendantRecordV117(rec){
  if(!rec?.id)return null;
  return (state.descendants||[]).find(d=>String(d.id)===String(rec.id))||null;
}
const trackingOpen_v117_base=trackingOpen;
trackingOpen=function(rec){
  const d=descendantRecordV117(rec);
  if(d&&descendantActiveNonNegativeV117(d))return false;
  return trackingOpen_v117_base(rec);
};
const trackingToClose_v117_base=trackingToClose;
trackingToClose=function(rec){
  const d=descendantRecordV117(rec);
  if(d&&descendantActiveNonNegativeV117(d))return false;
  return trackingToClose_v117_base(rec);
};
const descState_v117_base=descState_v194;
descState_v194=function(d){
  if(descendantActiveNonNegativeV117(d))return'nonnegative';
  return descState_v117_base(d);
};
const descStateLabel_v117_base=descStateLabel_v194;
descStateLabel_v194=function(s){
  if(s==='nonnegative')return'Suivi repris en non négatif';
  return descStateLabel_v117_base(s);
};

/* Un descendant devenu non négatif ne doit plus remonter dans Contrôle AGDS. */
const agdsControlRows_v117_base=agdsControlRows;
agdsControlRows=function(){
  return agdsControlRows_v117_base().filter(r=>{
    if(r.kind!=='Descendant')return true;
    const d=(state.descendants||[]).find(x=>String(x.id)===String(r.id));
    return !descendantActiveNonNegativeV117(d);
  });
};

/* Présentation grisée dans la vérification en masse. */
const descendantBulkRowHTML_v117_base=descendantBulkRowHTML_v190;
descendantBulkRowHTML_v190=function(x){
  let html=descendantBulkRowHTML_v117_base(x);
  if(x?.cat==='nonnegative')html=html.replace('class="desc-bulk-row ','class="desc-bulk-row descendant-superseded-row ');
  return html;
};

/* Fiche éleveur : garder l'historique descendant, mais arrêter visuellement et fonctionnellement son suivi EXCME. */
descendantTable=function(rows){
  if(!rows.length)return'<div class="empty">Aucun descendant enregistré.</div>';
  const groups=descendantMotherGroups_v191(rows),ai=animalIndex();
  const body=groups.map((g,gi)=>{
    const ma=ai.get(String(g.key||''))||{},motherExit=ma.exitDate||'',aliases=[...g.aliases],work=ma.workNo||aliases[0]||'',motherName=ma.name||'';
    return g.items.map(({d,e},idx)=>{
      const nn=descendantActiveNonNegativeV117(d),tc=!nn&&trackingToClose(d),first=idx===0,last=idx===g.items.length-1;
      const groupClass=`mother-family-${gi%2?'odd':'even'} ${first?'mother-family-start':''} ${last?'mother-family-end':''}`;
      const motherCell=first?`<td rowspan="${g.items.length}" class="mother-family-cell ${motherExit?'mother-exited-cell':''}" ${motherExit?`title="Mère sortie le ${esc(fmtDate(motherExit))}"`:''}><div class="mother-family-id"><strong>${esc(g.key||'Non renseignée')}</strong>${work?`<small>N° travail ${esc(work)}</small>`:''}${motherName?`<small>${esc(motherName)}</small>`:''}<span>${g.items.length} descendant${g.items.length>1?'s':''}</span>${motherExit?`<small>Sortie ${fmtDate(motherExit)}</small>`:''}</div></td>`:'';
      const status=nn?`<span class="tracking-status descendant-nn-status">Suivi repris en non négatif</span><div class="help">${esc(nn.result||nn.conclusion||'Non négatif')} · ${fmtDate(nn.date)}</div>`:`<label class="inline-check"><input type="checkbox" class="tracking-inline" data-store="descendants" data-id="${esc(d.id)}" data-field="excinClosed" ${d.excinClosed?'checked':''}> ${d.excinClosed?'Déjà clôturé':tc?'À vérifier / clôturer AGDS':'Non clôturé'}</label>`;
      const excme=nn?`<span class="help">— suivi arrêté —</span>`:`<label class="inline-check"><input type="checkbox" class="tracking-inline" data-store="descendants" data-id="${esc(d.id)}" data-field="excinAgds" ${d.excinAgds?'checked':''}> ${d.excinAgds?'Oui':'Non'}</label>`;
      return `<tr class="click-row desc-edit ${groupClass} ${nn?'descendant-superseded-row':''} ${e.presence==='Présent'?'':'animal-exited-row'}" data-desc-id="${esc(d.id)}" data-presence="${e.presence==='Présent'?'present':'sorti'}" data-open="${trackingOpen(d)?'1':'0'}"><td>${esc(d.campaign||'')}</td>${motherCell}<td><strong>${esc(d.animalId||'')}</strong>${nn?'<br><small>→ suivi dans Non négatifs</small>':''}</td><td>${fmtDate(e.birthDate)}</td><td>${esc(e.presence)}</td><td>${fmtDate(e.exitDate)}</td><td>${esc(d.result||d.control||d.comment||'')}</td><td>${excme}</td><td>${status}</td><td><button class="mini-btn desc-edit" data-desc-id="${esc(d.id)}">Modifier</button></td></tr>`;
    }).join('');
  }).join('');
  return `<div class="table-tools"><span class="help"><b>Vue regroupée par mère.</b> Un descendant devenu lui-même non négatif reste visible en historique mais son suivi descendant/EXCME est automatiquement arrêté.</span><button type="button" class="mini-btn herd-table-reset" data-table-reset="desc">Tout afficher</button></div><div class="table-wrap"><table class="desc-family-table" data-table-kind="desc"><thead><tr><th>Campagne</th><th>Mère</th><th>Descendant</th><th>Naissance</th><th>Présence</th><th>Sortie</th><th>Contrôle</th><th>EXCME AGDS</th><th>Suivi EXCME</th><th></th></tr></thead><tbody>${body}</tbody></table></div>`;
};

/* À la saisie d'un non négatif, prévenir si le bovin était encore suivi comme descendant et mémoriser le transfert de suivi. */
const openNNForm_v117_base=openNNForm;
openNNForm=function(defaultEde='',editId=''){
  openNNForm_v117_base(defaultEde,editId);
  const btn=$('#saveNN');if(!btn)return;
  const original=btn.onclick;if(typeof original!=='function')return;
  btn.onclick=async function(e){
    const ede=String($('#nnEde')?.value||'').trim(),animalId=digits($('#nnAnimal')?.value||'');
    const linked=(state.descendants||[]).filter(d=>String(d.ede||'')===ede&&String(d.animalId||'')===String(animalId));
    const sero=String($('#nnRes')?.value||''),pcr=String($('#nnPcr')?.value||''),animalStatus=String($('#nnAnimalStatus')?.value||'Non négatif');
    const willBeNN=animalStatus!=='Forcé négatif'&&(sero==='Positif'||sero==='Douteux'||sero==='Non négatif'||pcr==='Positive');
    if(willBeNN&&linked.length){
      const already=linked.every(d=>!!d.followupTransferredToNonNegative);
      if(!already&&!confirm(`Ce bovin est actuellement suivi comme descendant (${linked.length} ligne${linked.length>1?'s':''}).\n\nEn l’enregistrant comme non négatif, le suivi descendant / EXCME sera arrêté automatiquement et il restera visible en gris dans l’historique.\n\nContinuer ?`))return;
    }
    await original.call(this,e);
    if(!linked.length)return;
    const nn=(state.nonnegatives||[]).find(n=>String(n.ede||'')===ede&&String(n.animalId||'')===String(animalId)&&isCountedNonNegative(n));
    if(!nn)return;
    const updates=[];
    for(const d of linked){
      if(d.followupTransferredToNonNegative&&String(d.linkedNonNegativeId||'')===String(nn.id||''))continue;
      updates.push({...d,followupTransferredToNonNegative:true,followupTransferredAt:new Date().toISOString(),linkedNonNegativeId:nn.id||'',followupTransferredReason:'Bovin devenu lui-même non négatif'});
    }
    if(updates.length){
      await db.bulkPut('descendants',updates);state.descendants=await db.all('descendants');
      await touchHerd(ede,'Descendant devenu non négatif : suivi descendant arrêté');
      render();toast(`Bovin désormais suivi dans Non négatifs · ${updates.length} suivi(s) descendant(s) arrêté(s)`);
    }
  };
};

const memoViewHTML_v117_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v117_base()+`<div class="card"><h2>Descendant devenu non négatif</h2><p>Si un bovin suivi comme descendant devient lui-même <b>positif, douteux ou non négatif</b>, Paratu signale le lien au moment de la saisie puis arrête automatiquement son suivi descendant / EXCME. La ligne reste visible en gris avec la mention <b>« Suivi repris en non négatif »</b>. Tant que le bovin est compté comme non négatif, il ne remonte plus dans les alertes descendants ni dans Contrôle AGDS.</p></div>`};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.117 ===== */


/* ===== v1.2.118 — recentrage sur statut / prophylaxie / non négatifs =====
- Les données introductions / descendants / EXCIN / EXCME sont conservées en base et dans les sauvegardes.
- Elles ne génèrent plus d'alertes, de tâches de campagne ni de blocs actifs sur la fiche éleveur.
- L'écran Imports est recentré sur BO2, prophylaxie PTB, analyses exploitation et SIGAL.
- La PCR d'un non négatif peut être explicitement enregistrée « En attente ».
===== */

/* La campagne ne doit plus être pilotée par les clôtures EXCIN / EXCME. */
const campaignAction_v118_base=campaignAction;
campaignAction=function(c){
  const r=campaignAction_v118_base(c);
  if(r?.key!=='tracking')return r;
  const h=herdByEde(c?.ede);
  if(isIntermediateCampaign(c,h))return{key:'intermediate',label:'Rien à faire · année intermédiaire',cls:'action-ok'};
  return{key:'done',label:'Rien à faire',cls:'action-ok'};
};

campaignKpiHTML=function(rows){
  const k=campaignKpiCounts(rows);
  return `<div class="campaign-kpis"><button class="campaign-kpi" data-campaign-filter="missing"><strong>${k.missing}</strong><span>Résultats non reçus</span></button><button class="campaign-kpi" data-campaign-filter="todo"><strong>${k.todo}</strong><span>Résultats à valider</span></button><button class="campaign-kpi alert" data-campaign-filter="positive"><strong>${k.positive}</strong><span>Positifs à traiter</span></button><button class="campaign-kpi" data-campaign-filter="intermediate"><strong>${k.intermediate}</strong><span>Années intermédiaires</span></button><button class="campaign-kpi" data-campaign-filter="done"><strong>${k.done}</strong><span>Sans action</span></button></div>`;
};

const campaignsView_v118_base=views.campaigns;
views.campaigns=function(){
  return campaignsView_v118_base().replace('<option value="tracking">Clôture AGDS</option>','');
};

/* À traiter = uniquement prophylaxie, qualification et résultats non négatifs. */
views.todo=function(){
  const engagedSet=new Set(engagedHerds().map(h=>String(h.ede)));
  const all=campaignEffectiveRows().map(c=>c.analysis).filter(a=>a&&engagedSet.has(String(a.ede)));
  const oopEdes=new Set(state.herds.filter(h=>isEngagedHerd(h)&&activeOutOfProphyPositive(h.ede,state.campaign)).map(h=>String(h.ede)));
  const importOpen=new Set(all.filter(x=>!x.isHistorical&&x.status!=='TRAITÉ').map(x=>String(x.ede)));
  const sigalOpen=new Set(sigalInterventionCrossChecks().filter(x=>engagedSet.has(String(x.ede))).map(x=>String(x.ede)));
  const pos=new Set([...all.filter(x=>!x.isHistorical&&x.positive>0&&x.status!=='TRAITÉ').map(x=>String(x.ede)),...oopEdes]).size;
  const todo=new Set([...importOpen,...oopEdes,...sigalOpen]).size;
  const treated=all.filter(x=>x.isHistorical||x.status==='TRAITÉ').length;
  const histOnly=all.filter(x=>x.isHistorical).length;
  return pageHead('À traiter',`Statuts, prophylaxie et résultats - campagne ${esc(state.campaign)}`,`<button class="primary" data-go="imports">Importer des résultats</button>`)+
  `<div class="grid kpi-grid">${kpi('Résultats reçus',all.length,`${engagedHerds().length} engagés`)}${kpi('À traiter',todo,'dossiers statut / prophylaxie')}${kpi('Positifs à traiter',pos,'résultats non clôturés')}${kpi('Traités / clôturés',treated,'validés ou historiques')}</div>`+
  `${sigalOpen.size?`<div class="card"><div class="help"><b>Croisement SIGAL / AGDS :</b> ${sigalOpen.size} cheptel(s) engagés ont une prophylaxie générale retrouvée dans SIGAL mais pas de prophylaxie PTB retrouvée dans le contrôle AGDS.</div></div>`:''}`+
  `${histOnly&&state.analysisLots.filter(x=>x.campaign===state.campaign&&engagedSet.has(String(x.ede))).length===0?`<div class="card"><div class="help"><b>Information :</b> ${histOnly} résultat(s) sont lus depuis l’historique de campagne.</div></div>`:''}`+
  `<div class="card"><h2>File de traitement</h2><p class="help"><b>Uniquement les éleveurs engagés.</b> Cette file ne contient plus les introductions, descendants, EXCIN ou EXCME. Elle sert uniquement à la prophylaxie, aux qualifications et aux résultats non négatifs.</p>${priorityList()}</div>`;
};

/* Imports quotidiens simplifiés. Les anciens imports animaux/suivis restent compatibles dans le code
   mais ne sont plus proposés dans l'interface afin d'éviter une double gestion avec AGDS. */
views.imports=function(){
  const hc=state.meta.historyCounts||{};
  const d=sigalInterventionImportData(),info=(String(d.campaign)===String(state.campaign)&&d.rows?.length)?`<p class="help"><b>Dernier import SIGAL :</b> ${esc(d.sourceFile||'')} · ${(d.rows||[]).length} ligne(s) · campagne ${esc(d.campaign)}.</p>`:'';
  return pageHead('Imports','Uniquement les fichiers utiles au statut et à la prophylaxie')+
  `<div class="card"><h2>1. Campagne de prophylaxie</h2><p class="help">Le contrôle prophylaxie PTB est la source principale. L’export analyses exploitation complète le détail si nécessaire.</p><div class="grid split"><div>${importCard('ctrlProphy32','Contrôle prophylaxie PTB 32','Source principale : effectif à dépister, réalisation, résultats et qualification.','.csv')}${importCard('analysis32','Analyses exploitation 32','Complément pour le détail des lots d’analyses.','.csv')}</div><div>${importCard('ctrlProphy65','Contrôle prophylaxie PTB 65','Source principale : effectif à dépister, réalisation, résultats et qualification.','.csv')}${importCard('analysis65','Analyses exploitation 65','Complément pour le détail des lots d’analyses.','.csv')}</div></div></div>`+
  `<div class="card"><h2>2. SIGAL — réalisation de la prophylaxie</h2><p class="help">Permet de confirmer qu’une prophylaxie générale a bien été réalisée et de croiser avec la PTB attendue dans AGDS.</p>${importCard('sigalInterventions','SIGAL — résultats sur intervention','À utiliser pour le croisement prophylaxie réalisée / résultat PTB attendu.','.xlsx,.xls,.csv')}${info}</div>`+
  `<div class="card"><h2>3. Base cheptels / vétérinaires</h2><p class="help">À importer seulement quand tu veux actualiser les coordonnées, communes ou vétérinaires.</p><div class="grid split"><div>${importCard('bo232','BO2 32','Mise à jour de la base cheptels du Gers.','.csv,.xlsx,.xls')}</div><div>${importCard('bo265','BO2 65','Mise à jour de la base cheptels des Hautes-Pyrénées.','.csv,.xlsx,.xls')}</div></div></div>`+
  `<details class="card"><summary style="cursor:pointer;font-weight:700">Historique initial / dépannage</summary><div style="margin-top:12px"><p class="help">L’historique reste intégré à l’application. Cette action n’est utile qu’en cas de base vide ou de restauration.</p><p class="help">Référence intégrée : ${hc.herds||193} engagés historiques · ${hc.campaigns||1959} campagnes · ${hc.nonnegatives||2165} non négatifs.</p><button class="ghost" id="btnImportBundled">Restaurer l’historique initial complet</button></div></details>`+
  `<div class="card info-box"><b>Introductions et descendants :</b> les données déjà enregistrées sont conservées dans la base et dans les sauvegardes, mais leur suivi opérationnel est désormais laissé à AGDS. Aucun import EXCIN / EXCME n’est demandé dans le fonctionnement courant.</div>`;
};

/* Fiche éleveur allégée après rendu : on conserve Situation, Analyses, Non négatifs et Historique. */
function simplifyHerdDetailV118(){
  if(state.view!=='herdDetail')return;
  document.querySelectorAll('.herd-kpi[data-herd-target="desc"],.herd-kpi[data-herd-target="intro"],.section-nav a[href="#desc"],.section-nav a[href="#intro"],#desc,#intro').forEach(el=>el.remove());
  const q=document.querySelector('.quick-followup');
  if(q&&q.children.length>=3){
    const last=q.children[2];
    if(/Suivis animaux/i.test(last.textContent||''))last.remove();
  }
}
const bindView_v118_base=bindView;
bindView=function(){bindView_v118_base();simplifyHerdDetailV118();};

/* PCR : possibilité d'enregistrer le dossier pendant l'attente du résultat. */
const openNNForm_v118_base=openNNForm;
openNNForm=function(defaultEde='',editId=''){
  openNNForm_v118_base(defaultEde,editId);
  const sel=$('#nnPcr');
  if(sel&&!Array.from(sel.options).some(o=>o.value==='En attente')){
    const opt=document.createElement('option');opt.value='En attente';opt.textContent='En attente';
    if(sel.options.length>1)sel.insertBefore(opt,sel.options[1]);else sel.appendChild(opt);
  }
  const rec=editId?state.nonnegatives.find(x=>String(x.id)===String(editId)):null;
  if(sel&&rec?.pcrResult==='En attente')sel.value='En attente';
  const btn=$('#saveNN');if(!btn||typeof btn.onclick!=='function')return;
  const original=btn.onclick;
  btn.onclick=async function(e){
    const pcrSel=$('#nnPcr'),sero=String($('#nnRes')?.value||'');
    if(pcrSel&&!pcrSel.value&&['Positif','Douteux','Non négatif'].includes(sero))pcrSel.value='En attente';
    const pending=pcrSel?.value==='En attente';
    const ede=String($('#nnEde')?.value||'').trim(),animalId=digits($('#nnAnimal')?.value||'');
    await original.call(this,e);
    if(!pending||!$('#modal')?.hidden)return;
    const candidates=(state.nonnegatives||[]).filter(n=>String(n.ede||'')===ede&&String(n.animalId||'')===String(animalId));
    const nn=candidates.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))[0];
    if(!nn)return;
    const upd={...nn,pcrResult:'En attente',followupStatus:'PCR en attente'};
    await db.put('nonnegatives',upd);state.nonnegatives=await db.all('nonnegatives');
    render();toast('Non négatif enregistré · PCR en attente');
  };
};

const memoViewHTML_v118_base=memoViewHTML;
memoViewHTML=function(){return memoViewHTML_v118_base()+`<div class="card"><h2>v1.2.118 — recentrage du logiciel</h2><p>Paratu est recentré sur <b>statut, qualification, prophylaxie, taux de réalisation et résultats non négatifs</b>. Les données historiques introductions / descendants restent stockées mais ne génèrent plus de tâches ni d’alertes. Les imports courants EXCIN / EXCME sont retirés de l’écran Imports. Un résultat PCR peut désormais être enregistré comme <b>En attente</b>.</p></div>`;};
views.memo=function(){return memoViewHTML()};
/* ===== fin v1.2.118 ===== */
