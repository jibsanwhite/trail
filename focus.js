try{if(localStorage.getItem('trail-theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}
'use strict';
// focus.js — ventana de una casilla: editor cómodo a la izquierda y, a la
// derecha, el subárbol de dependencias que cuelga de ella.
//
// Lee el mapa (localStorage primero, boards/<clave>.json después), deja editar
// cualquier casilla del subárbol y guarda en el mismo localStorage que usa la
// pizarra. Al guardar avisa por BroadcastChannel para que la pestaña de la
// pizarra se redibuje sin recargar.
const $=id=>document.getElementById(id);
const SVGNS='http://www.w3.org/2000/svg';
const params=new URLSearchParams(location.search);
const BOARD_KEY=params.get('board')||'ejemplo';
let ROOT_ID=params.get('node')||'';
const types={idea:'Idea',task:'Tarea',repo:'Repositorio'};
const statuses={idea:'Idea','en-curso':'En curso',bloqueado:'Bloqueado',hecho:'Hecho'};
const CW=214,CH=106,GX=104,GY=30,PAD=34;
const LS_KEY='trail-board:'+BOARD_KEY;

let model=null, editingId=ROOT_ID, dirty=false, draftSteps=[];
let focusDepth=0;
const channel=(typeof BroadcastChannel==='function')?new BroadcastChannel('trail-'+BOARD_KEY):null;

function svg(tag,attrs={}){const e=document.createElementNS(SVGNS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function valid(d){return d&&d.format==='trail/1'&&Array.isArray(d.nodes)&&Array.isArray(d.edges)}
function plural(n,one,many){return n+' '+(n===1?one:many)}
function node(id){return model?model.nodes.find(n=>n.id===id)||null:null}
function safeURL(value){let s=String(value).trim();if(!s)return '';if(!/^[a-z][\w+.-]*:/i.test(s))s='https://'+s;try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)&&u.hostname&&!u.username&&!u.password?u.href:null}catch{return null}}

// Dentro del panel hay API: el tablero compartido manda sobre la copia local.
const API_URL='api/boards/'+encodeURIComponent(BOARD_KEY);
let serverEtag=null, serverOn=false;
async function apiGet(){
  const r=await fetch(API_URL,{cache:'no-store',headers:{Accept:'application/json'}});
  if(!r.ok)throw new Error('HTTP '+r.status);
  return {model:await r.json(),etag:r.headers.get('ETag')};
}
async function apiPut(){
  if(!serverOn)return 'off';
  try{
    const r=await fetch(API_URL,{method:'PUT',headers:{'content-type':'application/json',...(serverEtag?{'if-match':serverEtag}:{})},body:JSON.stringify({model})});
    if(r.status===409)return 'conflict';
    if(!r.ok){serverOn=false;return 'error'}
    const d=await r.json();serverEtag=d.etag;return true;
  }catch{serverOn=false;return 'error'}
}
async function loadModel(){
  try{
    const r=await apiGet();
    if(r&&valid(r.model)){serverOn=true;serverEtag=r.etag;try{localStorage.setItem(LS_KEY,JSON.stringify(r.model))}catch{};return r.model}
  }catch{}
  let local=null;
  try{local=JSON.parse(localStorage.getItem(LS_KEY))}catch{}
  if(valid(local))return local;
  try{
    const r=await fetch('boards/'+encodeURIComponent(BOARD_KEY)+'.json',{cache:'no-store'});
    if(r.ok){const d=await r.json();if(valid(d))return d}
  }catch{}
  return null
}

function saveLocal(){
  try{localStorage.setItem(LS_KEY,JSON.stringify(model))}catch{}
  if(channel)channel.postMessage({type:'board-updated',model});
}

// ── Estado del formulario ──
function setState(text,tone){
  $('focusStateLabel').textContent=text;
  const dot=$('focusState').firstElementChild;
  dot.style.background=tone==='dirty'?'#d99b3f':tone==='error'?'#b74b4b':'#4c9c6a';
}
function markDirty(){
  if(dirty)return;
  dirty=true;
  setState('Cambios sin guardar','dirty');
}

// ── Subpasos ──
// Una casilla puede llevar su propia lista de micropasos. Viven dentro de la
// casilla (no son casillas del mapa): aquí se ven siempre, y la pizarra solo
// los pinta si se activa «Ver subpasos». Se guardan con el resto del formulario.
function stepCounts(){
  const done=draftSteps.filter(s=>s.done).length;
  const total=draftSteps.length;
  return {done,total,pct:total?Math.round(done*100/total):0};
}
function renderSteps(){
  const list=$('fStepsList');
  if(!list)return;
  const {done,total,pct}=stepCounts();
  $('fStepsCount').textContent=total?done+' de '+total+' · '+pct+'%':'sin subpasos';
  $('fStepsFill').style.width=pct+'%';
  const btn=$('fStepUseProgress');
  if(btn)btn.disabled=!total;
  list.replaceChildren();
  draftSteps.forEach((s,i)=>{
    const row=el('div','focusStep'+(s.done?' done':''));
    const check=document.createElement('input');
    check.type='checkbox';
    check.checked=s.done;
    check.setAttribute('aria-label','Marcar «'+s.text+'» como '+(s.done?'pendiente':'hecho'));
    check.onchange=()=>{
      draftSteps[i].done=check.checked;
      row.classList.toggle('done',check.checked);
      markDirty();
      renderSteps();
    };
    const text=el('span','focusStepText',s.text);
    const del=el('button','focusStepDel','×');
    del.type='button';
    del.title='Quitar subpaso';
    del.setAttribute('aria-label','Quitar «'+s.text+'»');
    del.onclick=()=>{draftSteps.splice(i,1);markDirty();renderSteps()};
    row.append(check,text,del);
    list.append(row);
  });
  if(!total)list.append(el('p','focusStepsEmpty','Sin subpasos. Los pasos grandes se parten aquí sin llenar la pizarra de casillas.'));
}
function addStep(){
  const input=$('fStepInput');
  if(!input)return;
  const text=input.value.trim().slice(0,300);
  if(!text)return;
  if(draftSteps.length>=100){setState('Máximo 100 subpasos por casilla','error');return}
  draftSteps.push({text,done:false});
  input.value='';
  markDirty();
  renderSteps();
  input.focus();
}
function fillForm(n){
  editingId=n.id;
  $('fTitle').value=n.title||'';
  $('fType').value=n.type||'task';
  $('fStatus').value=n.status||'idea';
  $('fNotes').value=n.notes||'';
  $('fOwner').value=n.owner||'';
  $('fProgress').value=(n.progress===null||n.progress===undefined)?'':String(n.progress);
  $('fLinks').value=(Array.isArray(n.links)?n.links:[]).join('\n');
  draftSteps=(Array.isArray(n.steps)?n.steps:[]).map(s=>({text:String((s&&s.text)||'').slice(0,300),done:!!(s&&s.done)}));
  renderSteps();
  $('focusError').hidden=true;
  dirty=false;
  setState('Sin cambios','clean');
  const isRoot=n.id===ROOT_ID;
  $('editingWhat').hidden=isRoot;
  $('editingWhat').textContent='Editando: '+n.title;
  for(const card of document.querySelectorAll('.focusCard'))card.classList.toggle('editing',card.dataset.id===n.id);
}

function collect(){
  const title=$('fTitle').value.trim();
  if(!title)return {error:'El título no puede quedar vacío.'};
  if(title.length>120)return {error:'El título no puede pasar de 120 caracteres.'};
  const rawProgress=$('fProgress').value.trim();
  let progress=null;
  if(rawProgress!==''){
    const p=Number(rawProgress);
    if(!Number.isFinite(p)||p<0||p>100)return {error:'El avance debe ser un número entre 0 y 100.'};
    progress=Math.round(p);
  }
  const links=[];
  for(const line of $('fLinks').value.split('\n')){
    const clean=line.trim();
    if(!clean)continue;
    const url=safeURL(clean);
    if(!url)return {error:'Este enlace no es válido: '+clean};
    if(!links.includes(url))links.push(url);
  }
  const steps=draftSteps
    .map(s=>({text:String((s&&s.text)||'').trim().slice(0,300),done:!!(s&&s.done)}))
    .filter(s=>s.text);
  if(steps.length>100)return {error:'No se pueden pasar de 100 subpasos por casilla.'};
  return {
    title,
    type:$('fType').value,
    status:$('fStatus').value,
    notes:$('fNotes').value.trim(),
    owner:$('fOwner').value.trim(),
    progress,
    links,
    steps
  };
}

function save(){
  const data=collect();
  if(data.error){$('focusError').textContent=data.error;$('focusError').hidden=false;setState('No se guardó','error');return false}
  const n=node(editingId);
  if(!n)return false;
  Object.assign(n,data);
  saveLocal();
  dirty=false;
  if(serverOn){
    apiPut().then(r=>{
      if(r===true)setState('Guardado en el servidor','clean');
      else if(r==='conflict'){setState('Cambios en el servidor','dirty');$('focusError').hidden=false;$('focusError').textContent='Otra persona guardó este tablero después de tu último cambio. Recarga para ver su versión.'}
      else setState('Guardado en este navegador','clean');
    });
  }else setState('Guardado en este navegador','clean');
  avisarComprobaciones();
  $('focusError').hidden=true;
  renderAll();
  return true;
}

// ── Subárbol de dependientes ──
function subgraph(){
  const byId=new Map(model.nodes.map(n=>[n.id,n]));
  const root=byId.get(ROOT_ID);
  if(!root)return null;
  const depth=new Map([[ROOT_ID,0]]),queue=[ROOT_ID];
  while(queue.length){
    const cur=queue.shift();
    for(const e of model.edges){
      if(e.to===cur&&byId.has(e.from)&&!depth.has(e.from)){depth.set(e.from,depth.get(cur)+1);queue.push(e.from)}
    }
  }
  const ids=new Set(depth.keys());
  return {
    root,
    nodes:model.nodes.filter(n=>ids.has(n.id)),
    edges:model.edges.filter(e=>ids.has(e.from)&&ids.has(e.to)),
    depth
  }
}

function layout(sub){
  const columns=new Map();
  for(const n of sub.nodes){
    const d=sub.depth.get(n.id)||0;
    if(!columns.has(d))columns.set(d,[]);
    columns.get(d).push(n);
  }
  const order=[...columns.keys()].sort((a,b)=>a-b);
  const tallest=Math.max(...[...columns.values()].map(list=>list.length));
  const innerH=tallest*CH+(tallest-1)*GY;
  const pos=new Map();
  for(const d of order){
    const list=columns.get(d),colH=list.length*CH+(list.length-1)*GY;
    let y=PAD+Math.round((innerH-colH)/2);
    for(const n of list){pos.set(n.id,{x:PAD+d*(CW+GX),y});y+=CH+GY}
  }
  return {pos,width:PAD*2+order.length*CW+(order.length-1)*GX,height:innerH+PAD*2}
}

let stageBox=null;
// Encaja el subárbol completo en su panel: reduce la escala si el mapa es más
// ancho que la ventana y lo centra. Se recalcula al redimensionar.
function fitStage(){
  if(!stageBox)return;
  const stage=$('stage'),world=$('focusWorld');
  const availW=stage.clientWidth-24,availH=stage.clientHeight-24;
  const scale=Math.max(.28,Math.min(1.3,Math.min(availW/stageBox.width,availH/stageBox.height)));
  const dx=Math.max(0,(stage.clientWidth-stageBox.width*scale)/2);
  const dy=Math.max(0,(stage.clientHeight-stageBox.height*scale)/2);
  world.style.transform='translate('+Math.round(dx)+'px,'+Math.round(dy)+'px) scale('+scale+')';
}
function edgeEnd(box,tx,ty){
  const cx=box.x+box.w/2,cy=box.y+box.h/2,dx=tx-cx,dy=ty-cy;
  if(!dx&&!dy)return {x:box.x+box.w,y:cy,nx:1,ny:0};
  const sx=dx?box.w/2/Math.abs(dx):Infinity,sy=dy?box.h/2/Math.abs(dy):Infinity,s=Math.min(sx,sy);
  let nx=0,ny=0;
  if(s===sx)nx=dx>0?1:-1;else ny=dy>0?1:-1;
  return {x:cx+dx*s,y:cy+dy*s,nx,ny}
}

function drawWires(sub,boxes){
  const group=$('wireGroup');group.replaceChildren();
  for(const e of sub.edges){
    const A=boxes.get(e.from),B=boxes.get(e.to);
    if(!A||!B)continue;
    const ac={x:A.x+A.w/2,y:A.y+A.h/2},bc={x:B.x+B.w/2,y:B.y+B.h/2};
    const p1=edgeEnd(A,bc.x,bc.y),p2=edgeEnd(B,ac.x,ac.y);
    const dist=Math.hypot(p2.x-p1.x,p2.y-p1.y)||1,bend=Math.max(30,Math.min(200,dist*.42));
    const c1={x:p1.x+p1.nx*bend,y:p1.y+p1.ny*bend},c2={x:p2.x+p2.nx*bend,y:p2.y+p2.ny*bend};
    const d='M '+p1.x+' '+p1.y+' C '+c1.x+' '+c1.y+' '+c2.x+' '+c2.y+' '+p2.x+' '+p2.y;
    group.append(svg('path',{d,class:'wire','marker-end':'url(#focusTip)'}));
    if(e.label){
      const mx=(p1.x+3*c1.x+3*c2.x+p2.x)/8,my=(p1.y+3*c1.y+3*c2.y+p2.y)/8;
      const t=svg('text',{x:mx,y:my-6,'text-anchor':'middle',class:'wireText'});
      t.textContent=e.label;
      group.append(t);
    }
  }
}

// Abre otra casilla del subárbol en su propia ventana, encadenando ventanas.
function openFocusWindow(id){
  if(dirty&&!save())return;
  const url=new URL('focus.html',location.href);
  url.searchParams.set('board',BOARD_KEY);
  url.searchParams.set('node',id);
  const w=window.open(url.toString(),'trail-focus-'+BOARD_KEY+'-'+id,'popup,width=980,height=720');
  if(!w)$('focusSub').textContent='El navegador bloqueó la ventana. Permite las ventanas emergentes para abrir otra casilla aparte.';
}
const EXPAND_PATH='M14 3h7v7M21 3l-8 8M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5';
function renderCard(n,isRoot){
  const c=el('article','focusCard'+(isRoot?' root':''));
  c.dataset.id=n.id;
  c.tabIndex=0;
  c.setAttribute('role','button');
  c.style.left=n._px+'px';c.style.top=n._py+'px';
  c.style.width=CW+'px';c.style.height=CH+'px';
  c.setAttribute('aria-label','Editar '+n.title+' en esta ventana');
  const tag=el('span','typeTag',types[n.type]||n.type);
  const title=el('h2',null,n.title);
  const pill=el('span','statusPill',statuses[n.status]||n.status);
  pill.dataset.status=n.status;
  c.append(tag,title,pill);
  if(Number.isFinite(n.progress)){
    const bar=el('span','progressBar');
    const fill=el('span','progressFill');
    fill.style.width=Math.min(100,Math.max(0,n.progress))+'%';
    bar.append(fill);
    c.append(bar);
  }
  if(Array.isArray(n.steps)&&n.steps.length){
    const done=n.steps.filter(s=>s&&s.done).length;
    c.append(el('span','focusStepsPill',done+'/'+n.steps.length+' subpasos'));
  }
  // Abrir esta casilla en su propia ventana, sin dejar de tener esta abierta.
  if(n.id!==ROOT_ID){
    const open=el('button','focusCardOpen');
    open.type='button';
    open.title='Abrir «'+n.title+'» en otra ventana';
    open.setAttribute('aria-label',open.title);
    open.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+EXPAND_PATH+'"/></svg>';
    open.onclick=(e)=>{e.stopPropagation();openFocusWindow(n.id)};
    open.onpointerdown=(e)=>e.stopPropagation();
    c.append(open);
  }
  c.onclick=()=>setRoot(n.id);
  c.onkeydown=(e)=>{
    if(e.key!=='Enter'&&e.key!==' ')return;
    e.preventDefault();
    c.click();
  };
  return c
}

function renderMap(){
  const sub=subgraph();
  const cards=$('focusCards');
  if(!sub){
    cards.replaceChildren();
    $('focusEmpty').hidden=false;
    $('focusEmpty').textContent='La casilla no está en este mapa.';
    return;
  }
  const box=layout(sub);
  const boxes=new Map();
  cards.replaceChildren();
  cards.style.width=box.width+'px';
  cards.style.height=box.height+'px';
  for(const n of sub.nodes){
    const p=box.pos.get(n.id);
    boxes.set(n.id,{x:p.x,y:p.y,w:CW,h:CH});
    n._px=p.x;n._py=p.y;
    cards.append(renderCard(n,n.id===ROOT_ID));
  }
  for(const card of document.querySelectorAll('.focusCard'))card.classList.toggle('editing',card.dataset.id===editingId);
  const wires=$('wires');
  wires.style.width=box.width+'px';
  wires.style.height=box.height+'px';
  drawWires(sub,boxes);
  stageBox={width:box.width,height:box.height};
  fitStage();

  const dependents=sub.nodes.length-1;
  $('focusSub').textContent=dependents
    ? plural(dependents,'casilla depende','casillas dependen')+' de esta casilla, contando las indirectas. Toca una para editarla.'
    : 'Esta casilla no tiene dependientes todavía.';
  $('focusEmpty').hidden = true;
}

// ── Camino al futuro ──
// Requisitos en orden, camino crítico, lo que desbloquea y el siguiente paso.
// El cálculo sale del grafo con projectPath (analyze.js); no hay IA ni azar.
function futureRow(item, critical) {
  const row = el('div', 'futureStep' + (critical ? ' critical' : ''));
  const dot = el('span', 'futureDot');
  dot.dataset.status = item.status || 'idea';
  const name = el('button', 'futureName', item.title);
  name.type = 'button';
  name.title = 'Editar «' + item.title + '»';
  name.onclick = () => setRoot(item.id);
  const pill = el('span', 'futurePill', statuses[item.status] || item.status);
  row.append(dot, name, pill);
  return row;
}

function futureColumn(title, items, emptyText, critical) {
  const col = el('div', 'futureCol');
  col.append(el('h3', null, title));
  if (!items.length) { col.append(el('p', 'focusFutureEmpty', emptyText)); return col; }
  const list = el('div', 'futureList');
  items.slice(0, 60).forEach((item) => list.append(futureRow(item, critical && item.critical)));
  if (items.length > 60) list.append(el('p', 'focusFutureEmpty', '+' + (items.length - 60) + ' más'));
  col.append(list);
  return col;
}

function renderFuture() {
  const body = $('futureBody'), meta = $('futureMeta');
  if (!body) return;
  body.replaceChildren();
  if (typeof projectPath !== 'function') {
    body.append(el('p', 'focusFutureEmpty', 'Falta analyze.js para proyectar el camino.'));
    return;
  }
  const p = projectPath(model, ROOT_ID);
  if (!p || !p.ok) {
    if (meta) meta.textContent = '';
    body.append(el('p', 'focusFutureEmpty', 'No se pudo proyectar: ' + (p ? p.error : 'sin datos')));
    return;
  }
  if (meta) meta.textContent = p.stats.prerequisites + ' antes · ' + p.stats.unlocks + ' después';

  if (p.nextAction) {
    const next = el('p', 'futureNext');
    next.append(el('span', 'futureNextTag', 'Siguiente'));
    const btn = el('button', 'futureNextBtn', p.nextAction.title);
    btn.type = 'button';
    btn.onclick = () => {
      if (dirty && !save()) return;
      const n = node(p.nextAction.id);
      if (n) { fillForm(n); renderAll(); }
    };
    next.append(btn);
    body.append(next);
  }

  const cols = el('div', 'futureCols');
  cols.append(futureColumn('Antes', p.prerequisites, 'No depende de nada: se puede empezar ya.', true));
  cols.append(futureColumn('Después', p.unlocks, 'Nada depende todavía de esta casilla.', false));
  body.append(cols);

  if (p.criticalPath.length > 1) {
    const line = el('p', 'futureChain');
    line.append(el('span', 'futureChainTag', 'Camino crítico'));
    line.append(document.createTextNode(p.criticalPath.map((n) => n.title).join(' → ')));
    body.append(line);
  }
  for (const w of p.warnings) body.append(el('p', 'futureWarn', w));
}

// ── Análisis de la casilla (sin red, reglas explícitas) ──
// La lógica vive en assist.js para poder probarla en Node. Aquí solo se pinta.
function analyzeNode(){
  if(typeof TrailAssist==='undefined'||!TrailAssist)return null;
  return TrailAssist.inspectNode(model,editingId);
}

// ── Guardar la casilla como proceso ──
// El proceso vive en este navegador (clave trail-process:<clave>) y aparece en
// la pestaña Procesos, donde se puede descargar para llevarlo a processes/.
function slugProc(text){
  return String(text||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'proceso';
}
$('saveAsProcess').onclick=()=>{
  const n=node(editingId);
  if(!n)return;
  $('procError').hidden=true;
  $('procTitle').value=n.title;
  $('procOwner').value=n.owner||'';
  const pasos=(Array.isArray(n.steps)?n.steps:[]).map(s=>String((s&&s.text)||'').trim()).filter(Boolean);
  $('procSteps').value=pasos.join('\n');
  $('procDialog').showModal();
  $('procTitle').focus();
};
$('procCancel').onclick=()=>$('procDialog').close();
$('procCloseBtn').onclick=()=>$('procDialog').close();
$('procOk').onclick=()=>{
  const title=$('procTitle').value.trim();
  const pasos=$('procSteps').value.split('\n').map(x=>x.trim()).filter(Boolean);
  if(!title){$('procError').textContent='Ponle un nombre al proceso.';$('procError').hidden=false;return}
  if(!pasos.length){$('procError').textContent='Escribe al menos un paso, uno por línea.';$('procError').hidden=false;return}
  let key=slugProc(title);
  if(localStorage.getItem('trail-process:'+key)){
    let i=2;
    while(localStorage.getItem('trail-process:'+key+'-'+i))i++;
    key=key+'-'+i;
  }
  const proceso={format:'trail/proceso/1',key,title,description:'Creado desde la casilla «'+(node(editingId)?.title||'')+'».',
    owner:$('procOwner').value.trim(),every:$('procEvery').value,steps:pasos};
  try{localStorage.setItem('trail-process:'+key,JSON.stringify(proceso))}
  catch{$('procError').textContent='No se pudo guardar en este navegador.';$('procError').hidden=false;return}
  $('procDialog').close();
  $('assistNote').textContent='Proceso «'+title+'» guardado. Está en la pestaña Procesos.';
};

// ── Proceso del que sale esta casilla ──
// El proceso es el estándar y no tiene estado; la casilla es la ejecución.
// Aquí solo se muestra el vínculo y se ofrece traer los pasos que falten.
let procesosCache=null;
async function cargarProcesos(){
  if(procesosCache)return procesosCache;
  const out=[];
  try{
    const idx=await (await fetch('processes/index.json',{cache:'no-store'})).json();
    for(const p of idx.processes||[]){
      try{
        const full=await (await fetch('processes/'+encodeURIComponent(p.key)+'.json',{cache:'no-store'})).json();
        if(full)out.push(full);
      }catch{}
    }
  }catch{}
  try{
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(!k||!k.startsWith('trail-process:'))continue;
      try{const p=JSON.parse(localStorage.getItem(k));if(p&&p.key)out.push(p)}catch{}
    }
  }catch{}
  procesosCache=out;
  return out;
}
function pasosDeProceso(p){
  const fases=Array.isArray(p.phases)&&p.phases.length?p.phases:[{steps:Array.isArray(p.steps)?p.steps:[]}];
  const out=[];
  for(const f of fases)for(const st of (f.steps||[])){
    const t=typeof st==='string'?st:String((st&&st.text)||'').trim();
    if(t)out.push({texto:t,check:!!(st&&st.check)});
  }
  return out;
}
// ── Historial de esta casilla ──
// Copias del estado anterior, guardadas en este navegador al editar. Sirve para
// volver atrás sin depender de Git ni de deshacer en la misma sesión.
const HIST_KEY='trail-hist:'+BOARD_KEY;
function leerHist(){try{return JSON.parse(localStorage.getItem(HIST_KEY))||{}}catch{return {}}}
function fechaCorta(ts){
  const d=new Date(ts);if(isNaN(d))return String(ts||'');
  return d.toLocaleString('es',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
}
function resumenEstado(e){
  const p=[];
  if(e.status)p.push(e.status);
  if(e.progress!==null&&e.progress!==undefined)p.push(e.progress+'%');
  if(Array.isArray(e.steps))p.push(e.steps.filter(x=>x&&x.done).length+'/'+e.steps.length+' pasos');
  return p.join(' · ')||'sin cambios de estado';
}

// Cambios que hizo una IA a través del servidor MCP (registro .audit.log).
// Si la API del panel no está disponible, no se muestra nada: nunca se inventa.
async function renderHistServidor(n){
  const box=$('histList');if(!box||!n)return;
  let entradas=[];
  try{
    const r=await fetch('api/audit?key='+encodeURIComponent(BOARD_KEY)+'&limite=300',{cache:'no-store'});
    if(!r.ok)return;
    const d=await r.json();
    entradas=(d.entries||[]).filter(e=>e.node===n.id||(e.before&&e.before.id===n.id)||(e.after&&e.after.id===n.id));
  }catch{return}
  if(!entradas.length)return;
  const cab=document.createElement('div');
  cab.className='histServTitulo';
  cab.textContent='Cambios registrados en el servidor';
  box.append(cab);
  const filas=entradas.slice(0,8).map(e=>{
    const row=document.createElement('div');row.className='histRow histServidor';
    const t=document.createElement('time');t.textContent=String(e.ts||'').slice(0,16).replace('T',' ');
    const sp=document.createElement('span');
    const quien=e.client||'desconocido';
    const que=e.tool||'';
    let extra='';
    if(e.tool==='crear_actualizar_casilla'&&e.before&&e.after){
      const cambios=[];
      if(e.before.status!==e.after.status)cambios.push('estado '+e.before.status+' → '+e.after.status);
      if(e.before.title!==e.after.title)cambios.push('título cambiado');
      if(e.before.progress!==e.after.progress)cambios.push('avance '+e.before.progress+' → '+e.after.progress);
      extra=cambios.length?' · '+cambios.join(', '):'';
    }
    sp.textContent=quien+' · '+que+extra;
    row.append(t,sp);return row;
  });
  const frag=document.createElement('div');
  frag.append(...filas);
  box.append(frag);
}

function renderHistLink(){
  const n=node(editingId),box=$('histLink');
  if(!box)return;
  if(!n){box.hidden=true;return}
  const todas=leerHist()[n.id]||[];
  if(!todas.length&&!n.created){box.hidden=true;return}
  box.hidden=false;
  $('histName').textContent=(todas.length?todas.length+(todas.length===1?' versión guardada':' versiones guardadas'):'sin versiones anteriores');
  const lista=$('histList');
  // Lo primero del historial es el nacimiento de la casilla, no una modificación.
  const filaCreada=document.createElement('div');
  filaCreada.className='histRow histCreada';
  const tCreada=document.createElement('time');
  tCreada.textContent=n.created||'sin fecha';
  const spCreada=document.createElement('span');
  spCreada.textContent=n.created?'Creación de la casilla':'Creada antes de registrar fechas';
  filaCreada.append(tCreada,spCreada);
  lista.replaceChildren(filaCreada,...todas.slice().reverse().slice(0,12).map((h,i)=>{
    const row=document.createElement('div');row.className='histRow';
    const t=document.createElement('time');t.textContent=fechaCorta(h.ts);
    const sp=document.createElement('span');sp.textContent=resumenEstado(h.estado||{});
    const b=document.createElement('button');b.type='button';b.className='btn';b.textContent='Restaurar';
    b.onclick=()=>{
      const est=h.estado||{};
      if(!est.title)return;
      const actual=JSON.parse(JSON.stringify(node(editingId)||{}));
      Object.assign(node(editingId),JSON.parse(JSON.stringify(est)));
      const hist=leerHist();
      hist[editingId]=(hist[editingId]||[]).concat([{ts:new Date().toISOString(),estado:actual}]);
      try{localStorage.setItem(HIST_KEY,JSON.stringify(hist))}catch{}
      fillForm(node(editingId));renderAll();save();
      setState('Versión restaurada','dirty');
    };
    row.append(t,sp,b);
    return row;
  }));
  renderHistServidor(n);
}

async function renderProcLink(){
  const n=node(editingId);
  const box=$('procLink');
  if(!n||!n.proc||!n.proc.key){box.hidden=true;return}
  box.hidden=false;
  $('procLinkName').textContent=n.proc.key;
  const lista=await cargarProcesos();
  const pr=lista.find(x=>x.key===n.proc.key);
  if(!pr){
    $('procLinkName').textContent=n.proc.key;
    $('procLinkNote').textContent='El proceso ya no está disponible en este equipo. Los pasos de la casilla se conservan.';
    $('procSync').hidden=true;
    return;
  }
  $('procLinkName').textContent=pr.title||pr.key;
  const pasos=pasosDeProceso(pr);
  const textos=new Set((n.steps||[]).map(x=>String((x&&x.text)||'').trim()));
  const faltan=pasos.filter(p=>!textos.has(p.texto)).length;
  const checks=pasos.filter(p=>p.check).length;
  $('procLinkNote').textContent=faltan
    ? 'El proceso tiene '+faltan+' paso(s) que esta casilla todavía no incluye. Los marcados no se tocan.'
    : 'La casilla tiene todos los pasos del proceso'+(checks?' · '+checks+' son comprobaciones de calidad':'')+'.';
  $('procSync').hidden=false;
  $('procSync').onclick=()=>{
    const actuales=new Set((draftSteps||[]).map(x=>String(x.text||'').trim()));
    const nuevos=pasos.filter(p=>!actuales.has(p.texto));
    if(!nuevos.length){setState('El proceso no aporta pasos nuevos','clean');return}
    draftSteps=(draftSteps||[]).concat(nuevos.map(p=>({text:p.texto,done:false,...(p.check?{check:true}:{})})));
    n.proc={key:pr.key,updated:new Date().toISOString().slice(0,10)};
    renderAll();
    setState('Pasos añadidos desde el proceso','dirty');
  };
}

function renderAssist(scroll=true){
  const data=analyzeNode();
  const box=$('focusAssist');
  if(!data){box.hidden=true;return}
  $('assistTitle').textContent='Análisis · '+data.node.title;
  const body=$('assistBody');
  body.replaceChildren();

  const meter=el('div','assistMeter');
  meter.append(el('span','assistMeterLabel','Madurez de la casilla'));
  const track=el('span','assistTrack'),fill=el('span','assistFill');
  fill.style.width=data.score+'%';
  fill.dataset.tone=data.score>=70?'ok':data.score>=40?'mid':'low';
  track.append(fill);
  meter.append(track,el('span','assistMeterNum',data.score+'/100'));
  body.append(meter);

  if(data.findings.length){
    const list=el('ul','assistList');
    for(const f of data.findings){
      const li=el('li','assistItem');li.dataset.tone=f.tone;li.textContent=f.text;list.append(li);
    }
    body.append(list);
  }else{
    body.append(el('p','assistEmpty','Sin hallazgos por reglas.'));
  }

  const sug=el('div','assistSug');
  sug.append(el('h3',null,'Qué haría a continuación'));
  const sl=el('ul','assistList');
  for(const s of data.suggestions){const li=el('li','assistItem');li.dataset.tone='sug';li.textContent=s;sl.append(li)}
  sug.append(sl);
  body.append(sug);

  $('saveAsProcess').hidden=!(data.repetitive&&data.repetitive.si);
  if(data.repetitive&&data.repetitive.si)$('saveAsProcess').title='Parece un procedimiento que se repite: '+data.repetitive.motivos.join('; ');
  $('assistNote').textContent='Calculado aquí, sin enviar nada. «Copiar pregunta» prepara el texto para pegarlo en una IA.';
  box.hidden=false;
  if(scroll)box.scrollIntoView({block:'nearest',behavior:'smooth'});
  return data;
}

function uid(){return 'n-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7)}

function duplicateCurrent(){
  const n=node(editingId);
  if(!n)return;
  if(dirty&&!save())return;
  const copy={...n,id:uid(),title:(n.title+' (copia)').slice(0,120),x:(Number(n.x)||0)+30,y:(Number(n.y)||0)+30,links:[...(n.links||[])],steps:(Array.isArray(n.steps)?n.steps.map(s=>({text:String((s&&s.text)||''),done:!!(s&&s.done)})):[])};
  model.nodes.push(copy);
  saveLocal();
  editingId=copy.id;
  fillForm(copy);
  renderAll();
  setState('Copia creada en este navegador','clean');
}

function deleteCurrent(){
  const n=node(editingId);
  if(!n)return;
  const howMany=model.edges.filter(e=>e.from===n.id||e.to===n.id).length;
  if(!confirm('¿Eliminar «'+n.title+'»'+(howMany?' y sus '+howMany+' conexión(es)':'')+'? Se puede deshacer en la pizarra.'))return;
  if(dirty)dirty=false;
  model.nodes=model.nodes.filter(x=>x.id!==n.id);
  model.edges=model.edges.filter(e=>e.from!==n.id&&e.to!==n.id);
  saveLocal();
  if(n.id===ROOT_ID){
    const rest=model.nodes[0];
    if(!rest){$('editorForm').hidden=true;$('focusTitle').textContent='Casilla eliminada';$('focusSub').textContent='El mapa quedó vacío. Vuelve a la pizarra para seguir.';$('focusAssist').hidden=true;return}
    editingId=rest.id;
    fillForm(rest);
    renderAll();
    setState('Casilla eliminada','clean');
    return;
  }
  editingId=ROOT_ID;
  const root=node(ROOT_ID);
  if(root)fillForm(root);
  renderAll();
  setState('Casilla eliminada','clean');
}

// Una comprobación de calidad es un subpaso que valida el resultado. Si quedan
// pendientes al marcar la casilla como hecha, se avisa: no se bloquea.
function comprobacionesPendientes(){
  const n=node(editingId);
  if(!n||n.status!=='hecho')return 0;
  return (n.steps||[]).filter(x=>x&&x.check&&!x.done).length;
}
function avisarComprobaciones(){
  const pend=comprobacionesPendientes();
  if(!pend)return;
  const nota=$('focusSub');
  if(nota)nota.textContent='Casilla marcada como hecha con '+pend+' comprobación(es) de calidad sin marcar. Revísalas antes de cerrar el servicio.';
}

function renderAll() {
  renderProcLink();
  renderHistLink();
  const current=node(editingId)||node(ROOT_ID);
  if(!current)return;
  const root=node(ROOT_ID)||current;
  $('focusTitle').textContent=root.title;
  $('focusKicker').textContent=(model.title||'Mapa')+' · '+(types[root.type]||'Casilla');
  $('mapTitle').textContent=root.id===ROOT_ID?'Qué depende de esta casilla':'Qué depende de '+root.title;
  document.title=(model.title||'Trail')+' · '+root.title;
  renderMap();
  renderFuture();
  const assist=$('focusAssist');
  if(assist&&!assist.hidden)renderAssist(false);
}

// ── Cambiar de casilla dentro de la misma ventana ──
// La ventana siempre está «enfocada» en una casilla: al elegir otra, cambian el
// editor Y el mapa. Se guarda en el historial para poder volver con ← Volver.
function urlFor(id){
  const u=new URL(location.href);
  u.searchParams.set('node',id);
  return u;
}
function setRoot(id,push=true){
  if(!node(id))return;
  if(dirty&&!save())return;
  ROOT_ID=id;
  editingId=id;
  if(push){
    focusDepth++;
    history.pushState({node:id},'',urlFor(id).toString());
  }
  $('focusBack').hidden=focusDepth<=0;
  fillForm(node(id));
  renderAll();
  $('stage').scrollTop=0;
}
window.addEventListener('popstate',()=>{
  const id=new URLSearchParams(location.search).get('node')||'';
  if(!node(id))return;
  ROOT_ID=id;editingId=id;
  focusDepth=Math.max(0,focusDepth-1);
  $('focusBack').hidden=focusDepth<=0;
  fillForm(node(id));
  renderAll();
});
$('focusBack').onclick=()=>history.back();

// ── Añadir casillas y conexiones desde la ventana ──
let linkMode='node';
function fillPick(exceptId){
  const sel=$('linkPick');
  sel.replaceChildren(...model.nodes.filter(n=>n.id!==exceptId).map(n=>{
    const o=document.createElement('option');o.value=n.id;o.textContent=n.title;return o;
  }));
}
function openLinkDialog(mode){
  linkMode=mode;
  $('linkError').hidden=true;
  const isNode=mode==='node';
  $('linkTitle').textContent=isNode?'Nueva casilla conectada':'Nueva conexión';
  $('linkNameField').hidden=!isNode;
  $('linkTypeField').hidden=!isNode;
  $('linkPickField').hidden=isNode;
  $('linkOk').textContent=isNode?'Crear casilla':'Crear conexión';
  $('linkName').value='';
  $('linkType').value='task';
  fillPick(ROOT_ID);
  $('linkDialog').showModal();
  (isNode?$('linkName'):$('linkPick')).focus();
}
$('newNodeBtn').onclick=()=>openLinkDialog('node');
$('newEdgeBtn').onclick=()=>openLinkDialog('edge');
$('linkCancel').onclick=()=>$('linkDialog').close();
$('linkCloseBtn').onclick=()=>$('linkDialog').close();
$('linkOk').onclick=()=>{
  if(dirty&&!save())return;
  const dir=$('linkDir').value;
  const root=node(ROOT_ID);
  if(!root)return;
  if(linkMode==='node'){
    const title=$('linkName').value.trim();
    if(!title){$('linkError').textContent='Escribe un título para la casilla.';$('linkError').hidden=false;return}
    const fresh={
      id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
      type:$('linkType').value,status:'idea',progress:null,title,notes:'',owner:'',links:[],
      x:Number.isFinite(root.x)?root.x:0,
      y:(Number.isFinite(root.y)?root.y:0)+210
    };
    model.nodes.push(fresh);
    model.edges.push({id:'e'+Date.now().toString(36),from:dir==='depende'?fresh.id:root.id,to:dir==='depende'?root.id:fresh.id,label:''});
    saveLocal();
    $('linkDialog').close();
    setRoot(fresh.id);
    setState('Casilla creada','clean');
    return;
  }
  const other=$('linkPick').value;
  if(!other){$('linkError').textContent='No hay otra casilla con la que conectar.';$('linkError').hidden=false;return}
  const from=dir==='depende'?other:root.id,to=dir==='depende'?root.id:other;
  if(model.edges.some(e=>e.from===from&&e.to===to)){$('linkError').textContent='Esa conexión ya existe.';$('linkError').hidden=false;return}
  model.edges.push({id:'e'+Date.now().toString(36),from,to,label:''});
  saveLocal();
  $('linkDialog').close();
  renderAll();
  setState('Conexión creada','clean');
};

async function main(){
  model=await loadModel();
  if(!model){$('focusTitle').textContent='No se pudo abrir el mapa';$('focusSub').textContent='Revisa que el tablero "'+BOARD_KEY+'" exista o exporta el JSON desde la pizarra.';document.getElementById('editorForm').hidden=true;return}
  const n=node(ROOT_ID);
  if(!n){$('focusTitle').textContent='Casilla no encontrada';$('focusSub').textContent='La casilla "'+ROOT_ID+'" no está en este mapa.';document.getElementById('editorForm').hidden=true;return}
  $('focusBack').hidden=true;
  fillForm(n);
  renderAll();
}

// ── Eventos ──
$('editorForm').addEventListener('submit',e=>{e.preventDefault();save()});
$('editorForm').addEventListener('input',e=>{if(e.target.matches('input,textarea,select'))markDirty()});
$('revertNode').onclick=()=>{
  const n=node(editingId);
  if(!n)return;
  fillForm(n);
};
$('closeWin').onclick=()=>{
  if(dirty&&!confirm('Hay cambios sin guardar. ¿Cerrar de todas formas?'))return;
  window.close();
  setTimeout(()=>{
    if(!window.closed)$('focusSub').textContent='Esta ventana no se puede cerrar sola: usa el botón de cerrar pestaña del navegador. La pizarra sigue intacta.';
  },150);
};
$('openBoard').onclick=()=>{
  if(dirty&&!save())return;
  const u=new URL('index.html',location.href);
  u.searchParams.set('board',BOARD_KEY);
  if(editingId)u.searchParams.set('node',editingId);
  window.open(u.toString(),'_blank');
};
$('analyzeNode').onclick=()=>{if(dirty&&!save())return;renderAssist()};
$('assistClose').onclick=()=>{$('focusAssist').hidden=true};
$('fStepAdd').onclick=addStep;
$('fStepInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addStep()}});
$('fStepUseProgress').onclick=()=>{
  const {done,total,pct}=stepCounts();
  if(!total)return;
  $('fProgress').value=String(pct);
  markDirty();
  setState('Avance ajustado a '+pct+'% ('+done+' de '+total+') · sin guardar','dirty');
};
$('duplicateNode').onclick=duplicateCurrent;
$('deleteNode').onclick=deleteCurrent;
$('copyPrompt').onclick=async()=>{
  const data=analyzeNode();
  if(!data)return;
  const text=data.prompt;
  let ok=false;
  try{await navigator.clipboard.writeText(text);ok=true}
  catch{
    const ta=document.createElement('textarea');
    ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
    document.body.append(ta);ta.select();
    try{ok=document.execCommand('copy')}catch{}
    ta.remove();
  }
  $('assistNote').textContent=ok?'Pregunta copiada. Pégala en el chat de la IA.':'No se pudo copiar: selecciona el texto del análisis y cópialo a mano.';
};
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save();return}
  if(e.key==='Escape')$('closeWin').click();
});
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
addEventListener('resize',fitStage);
// Si la pizarra guarda mientras esta ventana está abierta, se refresca sola
// (salvo que haya cambios sin guardar aquí).
if(channel)channel.onmessage=e=>{
  const d=e.data;
  if(!d||d.type!=='board-updated'||!valid(d.model))return;
  model=d.model;
  if(!dirty){const n=node(editingId);if(n){fillForm(n);renderAll()}}
};
main();
