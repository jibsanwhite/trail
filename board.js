'use strict';
const $ = id => document.getElementById(id);
const originalPage = '<!doctype html>\n' + document.documentElement.outerHTML;
const SVG = 'http://www.w3.org/2000/svg';
const shapes = {
  plus:'M12 5v14M5 12h14',minus:'M5 12h14',down:'m7 10 5 5 5-5',close:'m6 6 12 12M18 6 6 18',
  sidebar:'M3 4h18v16H3zM9 4v16',download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  idea:'M9 17c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7zM9 20h6',task:'M4 4h16v16H4zM7.5 11.5l3 3 6-6',
  repo:'M5 4h13a1 1 0 0 1 1 1v15H7a3 3 0 0 1-3-3V6a2 2 0 0 1 1-2zM4 17a2 2 0 0 1 3-2h12M9 7h5',
  diagram:'M3 9h5v6H3zM16 3h5v5h-5zM16 16h5v5h-5zM8 12h4V5.5h4M12 12v6.5h4',
  arrow:'M4 12h15m-6-6 6 6-6 6',help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01',
  edit:'m4 16-1 5 5-1L20 8l-4-4zM14 6l4 4',table:'M3 4h18v16H3zM3 9h18M3 14h18M9 9v11',
  cursor:'m4 3 6 17 3-7 7-3z',hand:'M6 13V7a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v7c0 5-2 7-6 7-3 0-5-2-7-5l-2-3a1.5 1.5 0 0 1 2-2z',
  connect:'M3 4h5v5H3zM16 15h5v5h-5zM8 6.5h3a2 2 0 0 1 2 2v7a2 2 0 0 0 2 2h1',
  undo:'M9 5 4 10l5 5M4 10h9a6 6 0 0 1 6 7',redo:'m15 5 5 5-5 5m5-5h-9a6 6 0 0 0-6 7',fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  trash:'M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7m4-7v7',link:'m10 13 4-4m-6 2-3 3a3.5 3.5 0 0 0 5 5l3-3m-2-8 3-3a3.5 3.5 0 0 1 5 5l-3 3',
  person:'M15.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M4 21v-2a7 7 0 0 1 7-6h2a7 7 0 0 1 7 6v2',
  code:'m8 7-5 5 5 5m8-10 5 5-5 5m-3-14-3 18',document:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h6',
  open:'M14 3h7v7m0-7L10 14M10 5H4v15h15v-6',grip:'M8 6h.1M8 12h.1M8 18h.1M15 6h.1M15 12h.1M15 18h.1',
  dots:'M12 6h.01M12 12h.01M12 18h.01',book:'M4 5a2 2 0 0 1 2-2h5v18H6a2 2 0 0 1-2-2zM20 5a2 2 0 0 0-2-2h-5v18h5a2 2 0 0 0 2-2z',
  swap:'M4 8h13m-4-4 4 4-4 4M20 16H7m4 4-4-4 4-4',expand:'M14 3h7v7M21 3l-8 8M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',copy:'M9 9h11v11H9zM4 15V4h11',
  grid:'M4 4h6v5H4zM14 4h6v5h-6zM4 15h6v5H4zM14 15h6v5h-6z',
  future:'M4 17c4 0 4-10 8-10s4 10 8 10M16 3l4 4-4 4',
  search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.5 16.5 21 21',
  refresh:'M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4',
  list:'M4 6h16M4 12h16M4 18h10',
  checklist:'M3 6h2l1.6 1.6L10 4M3 14h2l1.6 1.6L10 12M13 6h8M13 14h8',
  sun:'M12 4v2M12 18v2M4 12H2M22 12h-2M6 6 4.5 4.5M19.5 19.5 18 18M18 6l1.5-1.5M4.5 19.5 6 18M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  columns:'M4 5h5v14H4zM15 5h5v14h-5z',
  check:'M4 12.5l5.2 5.2L20 6.8',
  moon:'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z',
  seed:'M12 21v-7M12 14c0-3.3-2.2-5.5-5.5-5.5 0 3.3 2.2 5.5 5.5 5.5ZM12 14c0-3.3 2.2-5.5 5.5-5.5 0 3.3-2.2 5.5-5.5 5.5Z'
};
function svgEl(tag,attrs={}){const e=document.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
for(const [name,d] of Object.entries(shapes)){const symbol=svgEl('symbol',{id:'i-'+name,viewBox:'0 0 24 24'});symbol.append(svgEl('path',{d}));$('symbols').append(symbol)}
function icon(name){const e=svgEl('svg',{class:'i','aria-hidden':'true'});e.append(svgEl('use',{href:'#i-'+name}));return e}
document.querySelectorAll('[data-i]').forEach(e=>e.append(icon(e.dataset.i)));
const types={idea:'Idea',task:'Tarea',repo:'Repositorio'};
const statuses={idea:'Idea','en-curso':'En curso',bloqueado:'Bloqueado',hecho:'Hecho'};
function badge(type){const e=el('span','typeIcon');e.dataset.type=type;e.append(icon(type));return e}
const hoyISO=()=>new Date().toISOString().slice(0,10);
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const BOARD_KEY=new URLSearchParams(location.search).get('board')||'ejemplo';
const LS_KEY='trail-board:'+BOARD_KEY;
// Subpasos en la pizarra: ocultos por defecto (la lista vive en la ventana de
// la casilla). La elección se recuerda por tablero y en este navegador.
const STEPS_KEY='trail-steps:'+BOARD_KEY;
let showSteps=false;try{showSteps=localStorage.getItem(STEPS_KEY)==='1'}catch{}
// Canal con la ventana de una casilla: al guardar allí, esta pestaña se redibuja.
const trailChannel=(typeof BroadcastChannel==='function')?new BroadcastChannel('trail-'+BOARD_KEY):null;
if(trailChannel)trailChannel.onmessage=e=>{
  const d=e.data;
  if(!d||d.type!=='board-updated'||!validModel(d.model))return;
  if(JSON.stringify(d.model)===JSON.stringify(model))return;
  // Las posiciones pueden haber cambiado en la otra ventana; se respeta lo que llega.
  model=d.model;past=[];future=[];render();storageState(true);
  toast('Casilla actualizada desde su ventana');
};
let PRODUCT={name:'Trail',format:'trail/1',version:'0.1.0'};
function applyProduct(){const b=$('brandName');if(b)b.textContent=PRODUCT.name;document.title=PRODUCT.name+' · '+model.title}
async function loadConfig(){try{const r=await fetch('config.json',{cache:'no-store'});if(r.ok){const c=await r.json();if(c&&typeof c.name==='string'&&c.name)PRODUCT=c;applyProduct()}}catch{}}
let embeddedSeed=null;
try{embeddedSeed=JSON.parse(document.getElementById('seed').textContent)}catch{}
const seed=embeddedSeed&&embeddedSeed.key?embeddedSeed:{key:BOARD_KEY,title:'Tablero',nodes:[],edges:[]};
let model={title:seed.title,nodes:seed.nodes,edges:seed.edges};
let camera={x:0,y:0,z:1}, mode='select', source=null, view='hoy', gesture=null;
let past=[],future=[],editing=null,editEdgeId=null,pendingPosition=null,toastTimer;
const W=232,H=134,MINW=186,MINH=126,MAXW=520,MAXH=420;
function storageState(ok){$('saveLabel').textContent=ok?'Guardado local':'Sin guardar';$('saveState').title=ok?'Cambios guardados en este navegador. Exporta el JSON para subirlo al repo.':'No se pudo guardar. Revisa el almacenamiento del navegador antes de cerrar.';$('saveState').firstElementChild.classList.toggle('warn',!ok)}
function validModel(data){return data&&data.format==='trail/1'&&typeof data.title==='string'&&Array.isArray(data.nodes)&&Array.isArray(data.edges)&&data.nodes.every(n=>n&&Object.hasOwn(types,n.type)&&Object.hasOwn(statuses,n.status)&&(n.progress===null||n.progress===undefined||(Number.isFinite(n.progress)&&n.progress>=0&&n.progress<=100))&&typeof n.id==='string'&&typeof n.title==='string'&&typeof n.notes==='string'&&typeof n.owner==='string'&&Array.isArray(n.links)&&n.links.every(l=>typeof l==='string')&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&(n.w===undefined||Number.isFinite(n.w))&&(n.h===undefined||Number.isFinite(n.h)))&&data.edges.every(e=>e&&typeof e.label==='string'&&data.nodes.some(n=>n.id===e.from)&&data.nodes.some(n=>n.id===e.to))}
const BOARD_PATH='boards/'+encodeURIComponent(BOARD_KEY)+'.json';

// ── Sincronización con el servidor ────────────────────────────────────────
// Dentro del panel, el tablero se lee y se escribe en los mismos archivos JSON
// que usa el servidor MCP: una sola copia. En un sitio estático (GitHub Pages)
// no hay API y todo sigue funcionando en el navegador como siempre.
const API_URL='api/boards/'+encodeURIComponent(BOARD_KEY);
const server={on:false,etag:null,conflict:false,busy:false};
// Si el tablero no se pudo cargar, se trabaja sobre la semilla de ejemplo pero
// NUNCA se guarda: así no se pisa la copia real con el ejemplo.
let cargado=false;
// El panel pide sesión para la API. Sin ella, la web muestra la última copia
// publicada en el servidor en vez de una copia local que puede estar vieja.
let sinSesion=false;
async function apiGet(){
  const r=await fetch(API_URL,{cache:'no-store',headers:{Accept:'application/json'}});
  if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e}
  return {model:await r.json(),etag:r.headers.get('ETag')};
}
async function apiPut(){
  if(!server.on||server.busy)return 'off';
  server.busy=true;
  try{
    const r=await fetch(API_URL,{method:'PUT',headers:{'content-type':'application/json',...(server.etag?{'if-match':server.etag}:{})},body:JSON.stringify({model})});
    if(r.status===409){server.conflict=true;return 'conflict'}
    if(!r.ok){server.on=false;return 'error'}
    const d=await r.json();server.etag=d.etag;server.conflict=false;return true;
  }catch{server.on=false;return 'error'}
  finally{server.busy=false}
}
function marcarSinCargar(){
  const b=$('saveLabel'),st=$('saveState');
  if(b)b.textContent='Sin cargar · no se guarda';
  if(st)st.title='No se pudo leer este tablero del servidor. Se muestra el ejemplo, pero no se guardará nada para no pisar la copia real. Recarga la página.';
  if(!marcarSinCargar.avisado){marcarSinCargar.avisado=true;toast('No se pudo cargar el tablero: no se guardarán cambios para no pisar la copia real.')}
}
function syncLabel(){
  const b=$('saveLabel'),s=$('saveState');
  if(!b)return;
  if(sinSesion){b.textContent='Sin sesión';if(s)s.title='Has abierto el tablero sin la sesión del panel: ves la última copia publicada del servidor. Entra en el panel y recarga para ver y guardar la copia viva.';return}
  if(!server.on){b.textContent='Guardado local';if(s)s.title='Este tablero se guarda en el navegador. Para compartirlo, exporta el JSON.';return}
  if(server.conflict){b.textContent='Cambios en el servidor';if(s)s.title='Otra persona o una IA guardó este tablero después de tu último cambio. Recarga para ver la versión del servidor.';return}
  b.textContent='Guardado en el servidor';if(s)s.title='El tablero se guarda en el mismo archivo que lee el servidor MCP.';
}

// Un curso reconstruido desde el manifiesto (solo lectura).
async function modeloDesdeManifiesto(clave){
  const rutas=['cursos.json','../cursos.json','api/cursos'];
  let curso=null;
  for(const ruta of rutas){
    try{
      const r=await fetch(ruta,{cache:'no-store'});
      if(!r.ok)continue;
      const d=await r.json();
      curso=(d.cursos||[]).find(c=>c.key===clave);
      if(curso)break;
    }catch{}
  }
  if(!curso||!Array.isArray(curso.nodes)||!curso.nodes.length)return null;
  const nodos=curso.nodes.map((n,i)=>({
    id:n.id,title:n.title||n.id,type:'task',status:n.status||'idea',
    progress:(n.progress===null||n.progress===undefined)?null:n.progress,
    owner:'',notes:'',links:[],kind:n.kind||'',verify:n.verify||'',
    x:40+(i%5)*230,y:40+Math.floor(i/5)*150,
  }));
  const aristas=(curso.edges||[]).map((e,i)=>({id:e.id||('m'+i),from:e.from,to:e.to,label:''}));
  const m={format:'trail/1',key:clave,mode:'course',title:curso.title||clave,description:curso.description||'',
    nodes:nodos,edges:aristas,materia:curso.materia||[],tipo:curso.tipo||''};
  return validModel(m)?m:null;
}
function marcarSoloLectura(){
  const b=$('saveLabel'),st=$('saveState');
  if(b)b.textContent='Solo lectura';
  if(st)st.title='Este curso vive en la carpeta privada del panel. Esta copia del sitio sólo tiene su estructura, así que se puede leer pero no guardar. Ábrelo desde el panel para editarlo.';
}
async function loadBoard(){
  // 0) Servidor: si el panel expone la API, él manda (una sola copia).
  try{
    const r=await apiGet();
    if(r&&validModel(r.model)){
      model=r.model;server.on=true;server.etag=r.etag;cargado=true;
      try{localStorage.setItem(LS_KEY,JSON.stringify(model))}catch{}
      render();readableFit();syncLabel();return;
    }
  }catch(e){if(e&&e.status===401)sinSesion=true}
  // 1) Cambios locales. Se saltan si el servidor existe pero pide sesión: en ese
  //    caso la copia buena es la publicada, no la del navegador.
  let local=null;
  if(!sinSesion){try{local=JSON.parse(localStorage.getItem(LS_KEY))}catch{}}
  if(validModel(local)){model=local;render();readableFit();storageState(true);cargado=true;if(sinSesion)syncLabel();return}
  // 2) Archivo del repositorio (GitHub Pages o servidor local).
  try{
    const r=await fetch(BOARD_PATH,{cache:'no-store'});
    if(r.ok){const data=await r.json();if(validModel(data)){model=data;render();readableFit();cargado=true;syncLabel();return}}
  }catch{}
  // 2b) Manifiesto de cursos. Un curso vive en la carpeta privada del panel, así
  //     que en una copia estática (o sin sesión) no está en boards/. El manifiesto
  //     trae su estructura: con eso la vista de curso funciona igual, en solo lectura.
  try{
    const m=await modeloDesdeManifiesto(BOARD_KEY);
    if(m){model=m;render();readableFit();cargado=false;marcarSoloLectura();return}
  }catch{}
  // 3) Semilla incrustada. Si la página está hecha para ESE tablero (el caso de
  //    la copia de un solo archivo), es una carga legítima y se puede guardar.
  //    Si la clave pedida no coincide con la semilla, es el ejemplo suplente y
  //    no se guarda, para no pisar la copia real.
  cargado=BOARD_KEY===seed.key&&Array.isArray(seed.nodes)&&seed.nodes.length>0;
  render();readableFit();
  if(cargado)syncLabel();else marcarSinCargar();
}
// Tableros que existen en este navegador y no están en boards/index.json:
// los creados o importados desde aquí. Se leen de localStorage.
function localBoards(){
  const out=[];
  try{
    for(let i=0;i<localStorage.length;i++){
      const name=localStorage.key(i);
      if(!name||!name.startsWith('trail-board:'))continue;
      const key=name.slice('trail-board:'.length);
      let title=key;
      try{const d=JSON.parse(localStorage.getItem(name));if(d&&typeof d.title==='string'&&d.title)title=d.title}catch{}
      out.push({key,title,local:true});
    }
  }catch{}
  return out;
}
function mergeBoards(repo){
  const seen=new Set();
  const out=[];
  for(const b of repo){if(!b||!b.key||seen.has(b.key))continue;if(b.key==='incubadora')continue;seen.add(b.key);out.push(b)}
  for(const b of localBoards()){if(seen.has(b.key))continue;seen.add(b.key);out.push(b)}
  if(BOARD_KEY!=='incubadora'&&!seen.has(BOARD_KEY))out.push({key:BOARD_KEY,title:model.title,local:true});
  return out;
}
let repoBoardKeys=new Set();
async function loadBoardList(){
  const sel=$('boardSelect');if(!sel)return;
  let repo=[];
  // Con el panel, la lista sale del servidor (los mismos tableros que escribe el MCP).
  try{const r=await fetch('api/boards',{cache:'no-store',headers:{Accept:'application/json'}});if(r.ok){const d=await r.json();if(Array.isArray(d.boards)&&d.boards.length)repo=d.boards}}catch{}
  // Sitio estático: manifiesto publicado.
  if(!repo.length){
    try{const r=await fetch('boards/index.json',{cache:'no-store'});if(r.ok){const d=await r.json();if(Array.isArray(d.boards))repo=d.boards}}catch{}
  }
  if(!repo.length)repo=[{key:BOARD_KEY,title:model.title}];
  repoBoardKeys=new Set(repo.map(b=>b.key));
  const list=mergeBoards(repo);
  sel.replaceChildren(...list.map(b=>{const o=document.createElement('option');o.value=b.key;const marca=b.local?' · local':(b.origen==='publico'?' · repositorio':' · servidor');o.textContent=b.title+marca;if(b.key===BOARD_KEY)o.selected=true;return o}));
  sel.onchange=()=>{const u=new URL(location.href);u.searchParams.set('board',sel.value);location.href=u.toString()};
}
// ── Buscar casillas ──
// Filtro local sobre el mapa abierto: título, notas y responsable, sin acentos
// ni mayúsculas. Al elegir un resultado, la pizarra va a esa casilla.
const normText=(t)=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
let searchHits=[];
function searchMatches(term){
  const q=normText(term.trim());
  if(!q)return [];
  const words=q.split(/\s+/).filter(Boolean);
  return model.nodes.filter(n=>{
    const hay=normText([n.title,n.notes,n.owner].join(' '));
    return words.every(w=>hay.includes(w));
  });
}
function goToNode(n){
  closeSearch();
  if(view!=='board')switchView('board');
  centerOn(n);
  const card=cards.get(n.id);
  if(card){card.classList.add('flash');setTimeout(()=>card.classList.remove('flash'),1400)}
  editNode(n);
}
function searchDraw(){
  const term=$('searchInput').value;
  const list=$('searchResults');
  searchHits=searchMatches(term);
  list.replaceChildren();
  const total=model.nodes.length;
  if(!term.trim()){$('searchCount').textContent=total+' casillas en el tablero';return}
  $('searchCount').textContent=searchHits.length?(searchHits.length+' de '+plural(total,'casilla','casillas')):'Ninguna casilla coincide';
  if(!searchHits.length){list.append(el('li','searchEmpty','Prueba con otra palabra: se busca en título, notas y responsable.'));return}
  for(const n of searchHits.slice(0,40)){
    const li=el('li'),b=el('button','searchResult');
    b.type='button';
    b.append(badge(n.type));
    b.append(el('span','srTitle',n.title));
    b.append(el('span','srWhere',statuses[n.status]||n.status));
    b.onclick=()=>goToNode(n);
    li.append(b);list.append(li);
  }
  if(searchHits.length>40)list.append(el('li','searchEmpty','+'+(searchHits.length-40)+' más. Afina la búsqueda.'));
}
function openSearch(){
  $('searchPanel').hidden=false;
  $('searchBtn').setAttribute('aria-expanded','true');
  const input=$('searchInput');
  input.value='';searchDraw();
  input.focus();
}
function closeSearch(){
  $('searchPanel').hidden=true;
  $('searchBtn').setAttribute('aria-expanded','false');
}
$('searchBtn').onclick=()=>{$('searchPanel').hidden?openSearch():closeSearch()};
$('searchClose').onclick=closeSearch;
$('searchInput').addEventListener('input',searchDraw);
$('searchInput').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&searchHits.length){e.preventDefault();goToNode(searchHits[0])}
  if(e.key==='Escape'){e.preventDefault();closeSearch()}
});
document.addEventListener('click',e=>{
  if($('searchPanel').hidden)return;
  if(e.target.closest('#searchPanel')||e.target.closest('#searchBtn'))return;
  closeSearch();
});

// ── Crear e importar tableros ──
// La web no puede escribir en el repositorio: crear e importar guardan en este
// navegador. Para dejarlo en el repo, se exporta el JSON y se sube a boards/.
function openBoardDialog(){
  $('boardError').hidden=true;$('newBoardTitle').value='';$('newBoardKey').value='';
  $('boardDialog').showModal();$('newBoardTitle').focus();
}
function slugKey(text){
  return String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64);
}
function boardExists(key){
  if(localStorage.getItem('trail-board:'+key))return true;
  const opts=[...$('boardSelect').options].map(o=>o.value);
  return opts.includes(key);
}
function goBoard(key){
  const u=new URL(location.href);u.searchParams.set('board',key);location.href=u.toString();
}
$('newBoard').onclick=openBoardDialog;
$('newBoardTitle').addEventListener('input',()=>{
  const key=$('newBoardKey');
  if(key.dataset.touched==='1')return;
  key.value=slugKey($('newBoardTitle').value);
});
$('newBoardKey').addEventListener('input',()=>{$('newBoardKey').dataset.touched=$('newBoardKey').value?'1':''});
$('boardForm').onsubmit=e=>{
  e.preventDefault();
  const title=$('newBoardTitle').value.trim();
  const key=$('newBoardKey').value.trim();
  const fail=msg=>{$('boardError').hidden=false;$('boardError').textContent=msg;return false};
  if(!title)return fail('Escribe un nombre para el tablero.');
  if(!/^[a-z0-9-]{2,64}$/.test(key))return fail('La clave debe tener entre 2 y 64 caracteres: a-z, 0-9 y guiones.');
  if(boardExists(key))return fail('Ya existe un tablero con la clave «'+key+'». Elige otra.');
  const fresh={format:'trail/1',key,title,nodes:[],edges:[]};
  try{localStorage.setItem('trail-board:'+key,JSON.stringify(fresh))}
  catch{return fail('No se pudo guardar en este navegador. Revisa el almacenamiento.')}
  $('boardDialog').close();
  goBoard(key);
};
$('importBoard').onclick=()=>$('importFile').click();
// La importación nunca ocurre de golpe: primero se enseña qué entra y qué se
// pierde. Da igual que el tablero esté vacío o lleno, siempre se confirma.
let pendingImport=null;
function boardsInBrowser(){return localBoards().length}
$('importFile').onchange=async e=>{
  const file=e.target.files&&e.target.files[0];
  e.target.value='';
  if(!file)return;
  let data=null;
  try{data=JSON.parse(await file.text())}catch{return toast('El archivo no es un JSON válido.')}
  if(!validModel(data))return toast('El archivo no es un mapa trail/1 válido.');
  if(typeof validateRoute==='function'){
    const v=validateRoute(data);
    if(!v.ok)return toast('Mapa con problemas: '+v.problems[0]);
  }
  const key=/^[a-z0-9-]{2,64}$/.test(String(data.key||''))?data.key:slugKey(data.title||file.name.replace(/\.json$/i,''));
  if(!/^[a-z0-9-]{2,64}$/.test(key))return toast('No se pudo deducir una clave válida del archivo.');
  const clean=JSON.parse(JSON.stringify(data));
  clean.key=key;clean.format='trail/1';
  let existing=null;
  try{const raw=localStorage.getItem('trail-board:'+key);if(raw){const d=JSON.parse(raw);if(validModel(d))existing=d}}catch{}
  pendingImport={model:clean,key,file:file.name,existing};
  openImportDialog();
};
function openImportDialog(){
  if(!pendingImport)return;
  const {model:entra,key,file,existing}=pendingImport;
  const nEntra=entra.nodes.length,eEntra=entra.edges.length;
  const nActual=model.nodes.length,eActual=model.edges.length;
  const mismaClave=key===BOARD_KEY;
  const resumen=[];
  resumen.push('Archivo <b>'+file+'</b>: «'+entra.title+'» con <b>'+plural(nEntra,'casilla','casillas')+'</b> y <b>'+plural(eEntra,'conexión','conexiones')+'</b>.');
  if(mismaClave){
    if(nActual){resumen.push('Entra en el tablero abierto, «'+model.title+'», que ahora tiene <b>'+plural(nActual,'casilla','casillas')+'</b> y <b>'+plural(eActual,'conexión','conexiones')+'</b>: se reemplaza entero.')}
    else{resumen.push('Entra en el tablero abierto, «'+model.title+'», que está vacío: no se pierde nada.')}
  }else{
    resumen.push('Queda como tablero aparte con la clave <b>'+key+'</b>; el que está abierto no se toca.');
    if(nActual)resumen.push('El tablero abierto, «'+model.title+'», tiene <b>'+plural(nActual,'casilla','casillas')+'</b> y sigue como está.');
  }
  $('importSummary').innerHTML=resumen.join('<br>');
  const warn=[];
  if(mismaClave&&nActual)warn.push('Se pierden las '+plural(nActual,'casilla','casillas')+' y las '+plural(eActual,'conexión','conexiones')+' de «'+model.title+'» que no hayas exportado.');
  if(existing)warn.push('Ya existe un tablero guardado con la clave «'+key+'» ('+plural(existing.nodes.length,'casilla','casillas')+'): el archivo lo sustituye.');
  $('importWarn').hidden=!warn.length;
  $('importWarn').textContent=warn.join(' ');
  $('importConfirm').textContent=mismaClave&&nActual?'Reemplazar tablero':'Importar';
  $('importDialog').showModal();
}
$('importCancel').onclick=()=>{$('importDialog').close();pendingImport=null};
$('importConfirm').onclick=()=>{
  if(!pendingImport)return $('importDialog').close();
  const {model:clean,key}=pendingImport;
  try{localStorage.setItem('trail-board:'+key,JSON.stringify(clean))}
  catch{$('importDialog').close();return toast('No se pudo guardar en este navegador.')}
  $('importDialog').close();
  pendingImport=null;
  toast('Tablero «'+clean.title+'» importado');
  goBoard(key);
};

// ── Borrar un tablero ──
// Solo se puede borrar la copia que vive en este navegador: el archivo del
// repositorio no se toca (la web no escribe en él). Si el tablero también está
// en boards/, se avisa de que volverá a aparecer tal como está en el repo.
function openDeleteDialog(){
  const enRepo=repoBoardKeys.has(BOARD_KEY);
  const n=model.nodes.length,e=model.edges.length;
  $('deleteSummary').innerHTML='Se borrará <b>«'+model.title+'»</b> ('+plural(n,'casilla','casillas')+', '+plural(e,'conexión','conexiones')+') de <b>este navegador</b>.';
  const warn=[];
  if(enRepo)warn.push('Este tablero también está en el repositorio (`boards/'+BOARD_KEY+'.json`): al borrarlo aquí volverá a cargarse desde el repo tal como esté allí.');
  if(!enRepo&&!localBoards().some(b=>b.key===BOARD_KEY))warn.push('Este tablero no está guardado en el navegador: no hay nada que borrar.');
  warn.push('La acción no se puede deshacer desde la herramienta. Si quieres conservarlo, expórtalo antes.');
  $('deleteWarn').hidden=false;
  $('deleteWarn').textContent=warn.join(' ');
  $('deleteConfirm').disabled=!localBoards().some(b=>b.key===BOARD_KEY);
  $('deleteDialog').showModal();
}
$('boardMeta').onclick=abrirMaterias;
$('materiasForm').addEventListener('submit',guardarMaterias);
$('deleteBoard').onclick=openDeleteDialog;
$('deleteCancel').onclick=()=>$('deleteDialog').close();
$('deleteConfirm').onclick=()=>{
  try{localStorage.removeItem('trail-board:'+BOARD_KEY)}catch{}
  $('deleteDialog').close();
  const siguiente=[...repoBoardKeys][0]||localBoards()[0]?.key||'ejemplo';
  toast('Tablero borrado de este navegador');
  if(siguiente===BOARD_KEY){location.reload();return}
  goBoard(siguiente);
};
async function resetBoard(){
  try{localStorage.removeItem(LS_KEY)}catch{}
  try{
    const r=await fetch(BOARD_PATH,{cache:'no-store'});
    if(r.ok){const data=await r.json();if(validModel(data)){model=data}}
  }catch{}
  past=[];future=[];setMode('select');render();fitAll();save();toast('Tablero restablecido desde el repo.');
}
let saveTimer=null;
function save(){
  if(!cargado){marcarSinCargar();return}
  clearTimeout(saveTimer);
  saveTimer=setTimeout(async()=>{
    let localOk=true;
    try{localStorage.setItem(LS_KEY,JSON.stringify(model))}catch{localOk=false}
    if(trailChannel)trailChannel.postMessage({type:'board-updated',model});
    if(server.on){
      const r=await apiPut();
      if(r===true){syncLabel();return}
      if(r==='conflict'){syncLabel();toast('Otra persona guardó este tablero. Tus cambios siguen aquí; recarga para ver los del servidor.');return}
      syncLabel();
      if(!localOk)storageState(false);
      return;
    }
    if(localOk)storageState(true);else storageState(false);
  },500);
}

// ── Materias y tipo del curso ──
// Etiquetas libres, normalizadas a minúsculas y guiones, para poder filtrar.
function normalizarMaterias(txt){
  return [...new Set(String(txt||'').split(',').map(v=>v.trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,''))
    .filter(v=>v.length>0&&v.length<24))].slice(0,6);
}
function materiasDelCurso(){
  return normalizarMaterias((model.materia||[]).join(','));
}
function abrirMaterias(){
  const sel=$('cursoTipo'),txt=$('cursoMaterias');
  if(!sel||!txt)return;
  sel.value=model.tipo||'';
  txt.value=materiasDelCurso().join(', ');
  $('materiasDialog').showModal();
  txt.focus();
}
function guardarMaterias(ev){
  ev.preventDefault();
  const antes=JSON.stringify([model.materia||[],model.tipo||'']);
  model.materia=normalizarMaterias($('cursoMaterias').value);
  model.tipo=$('cursoTipo').value||'';
  if(JSON.stringify([model.materia,model.tipo])!==antes){
    save();render();toast('Materias guardadas.');
  }
  $('materiasDialog').close();
}
function snapshot(){return JSON.stringify(model)}
// ── Historial por casilla ──
// Cada cambio guarda cómo estaba antes la casilla que cambió. Vive en este
// navegador: el tablero sigue siendo un JSON pequeño y portable.
const HIST_KEY='trail-hist:'+BOARD_KEY;
function leerHistorial(){try{return JSON.parse(localStorage.getItem(HIST_KEY))||{}}catch{return {}}}
function guardarHistorial(h){try{localStorage.setItem(HIST_KEY,JSON.stringify(h))}catch{}}
function recordHistory(prevJson){
  if(!globalThis.Vistas)return;
  try{
    const prev=JSON.parse(prevJson),hist=leerHistorial();
    const antes={};for(const n of prev.nodes||[])antes[n.id]=n;
    const ahora={};for(const n of model.nodes||[])ahora[n.id]=n;
    let tocado=false;
    for(const id of Object.keys(antes)){
      if(!ahora[id]||JSON.stringify(antes[id])!==JSON.stringify(ahora[id])){
        Object.assign(hist,Vistas.historialAñadir(hist,id,antes[id],new Date().toISOString()));
        tocado=true;
      }
    }
    if(tocado)guardarHistorial(hist);
  }catch{}
}
function remember(previous){if(previous===snapshot())return;recordHistory(previous);past.push(previous);if(past.length>70)past.shift();future=[];save()}
function change(fn){const previous=snapshot();fn();remember(previous);render()}
function undoRedo(redo){const from=redo?future:past,to=redo?past:future;if(!from.length)return;to.push(snapshot());model=JSON.parse(from.pop());setMode('select');save();render()}
function toast(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,2700)}
function safeURL(value){let s=value.trim();if(!s)return '';if(!/^[a-z][\w+.-]*:/i.test(s))s='https://'+s;try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)&&u.hostname&&!u.username&&!u.password?u.href:null}catch{return null}}
function linkName(value){const u=new URL(value);const path=u.pathname.split('/').filter(Boolean);return u.hostname==='github.com'&&path.length>=2?path.slice(0,2).join('/'):u.hostname.replace(/^www\./,'')}
function anchor(value){const u=safeURL(value);if(!u)return null;const a=el('a',null,linkName(u));a.href=u;a.target='_blank';a.rel='noopener noreferrer';a.title=u;return a}
function plural(n,one,many){return n+' '+(n===1?one:many)}
function cameraDraw(){const c=camera;$('world').style.transform='translate('+c.x+'px,'+c.y+'px) scale('+c.z+')';$('board').style.backgroundSize=20*c.z+'px '+20*c.z+'px';$('board').style.backgroundPosition=c.x+'px '+c.y+'px';$('zoomNum').textContent=Math.round(c.z*100)+'%';$('minus').disabled=c.z<=.08;$('plus').disabled=c.z>=2}
const getNode=id=>model.nodes.find(n=>n.id===id);
const cards=new Map();
// Bloque compacto de subpasos para la casilla: reemplaza a las notas y ocupa
// su misma altura (dos líneas). Es solo lectura (pointer-events:none) para no
// pelearse con el arrastre; el detalle se edita en la ventana de la casilla.
function stepsBlock(n){
  const box=el('div','cardSteps');
  const first=n.steps[0];
  box.append(el('span','cardStep'+(first&&first.done?' done':''),String((first&&first.text)||'')));
  if(n.steps.length>1)box.append(el('span','cardStepMore','+'+(n.steps.length-1)+' subpaso'+(n.steps.length-1===1?'':'s')+' más'));
  return box;
}
// ── Árbol de tableros ─────────────────────────────────────────────────────
// Una casilla con `subboard` es la puerta a otro tablero. El padre no copia
// sus datos: los lee y resume aquí (cuántas casillas, cuántas hechas, cuántas
// bloqueadas), así que nunca se desincroniza.
const subs=new Map();
async function leerTablero(clave){
  try{
    const r=await fetch('api/boards/'+encodeURIComponent(clave),{cache:'no-store'});
    if(r.ok)return await r.json();
  }catch{}
  try{
    const r=await fetch('boards/'+encodeURIComponent(clave)+'.json',{cache:'no-store'});
    if(r.ok)return await r.json();
  }catch{}
  return null;
}
// Busca el tablero padre: el que tiene una casilla con subboard = este tablero.
async function buscarPadre(){
  let claves=[];
  try{const r=await fetch('api/boards',{cache:'no-store'});if(r.ok){const d=await r.json();claves=(d.boards||[]).map(b=>b.key)}}catch{}
  if(!claves.length){try{const r=await fetch('boards/index.json',{cache:'no-store'});if(r.ok){const d=await r.json();claves=(d.boards||[]).map(b=>b.key)}}catch{}}
  for(const k of claves){
    if(k===BOARD_KEY)continue;
    const d=await leerTablero(k);
    if(d&&(d.nodes||[]).some(x=>x&&x.subboard===BOARD_KEY))return {key:k,title:String(d.title||k)};
  }
  return null;
}
function pintarPadre(p){
  const sub=document.querySelector('.crumb .subcrumb');
  if(!sub)return;
  if(!p){sub.textContent='Tablero';return}
  sub.textContent='↑ '+p.title;
  sub.style.cursor='pointer';
  sub.classList.add('subcrumbLink');
  sub.title='Volver al tablero padre';
  sub.onclick=()=>irATablero(p.key);
}

async function cargarSubtableros(){
  const claves=[...new Set(model.nodes.filter(n=>n&&n.subboard).map(n=>n.subboard))];
  await Promise.all(claves.map(async clave=>{
    if(subs.has(clave))return;
    const d=await leerTablero(clave);
    if(!d)return;
    const nodes=Array.isArray(d.nodes)?d.nodes:[];
    const hechas=nodes.filter(n=>n.status==='hecho').length;
    let bloqueadas=0;
    if(globalThis.Vistas){try{bloqueadas=Vistas.hoy(d,'').bloqueadas.length}catch{}}
    subs.set(clave,{title:String(d.title||clave),total:nodes.length,hechas,bloqueadas,pct:nodes.length?Math.round(hechas*100/nodes.length):0});
  }));
}
function irATablero(clave){
  const u=new URL(location.href);
  u.searchParams.set('board',clave);
  u.searchParams.delete('node');
  // Mantener la vista en la que estabas (Zonas, Árbol, Ramas…).
  if(view&&view!=='board')u.searchParams.set('view',view);
  location.href=u.toString();
}

function renderCard(n){const c=el('article','card');c.dataset.id=n.id;c.dataset.type=n.type;c.tabIndex=0;c.setAttribute('aria-label','Editar '+n.title);c.style.transform='translate('+n.x+'px,'+n.y+'px)';if(Number.isFinite(n.w))c.style.width=Math.max(MINW,Math.min(MAXW,n.w))+'px';if(Number.isFinite(n.h))c.style.height=Math.max(MINH,Math.min(MAXH,n.h))+'px';
  const head=el('div','boxhead');head.append(badge(n.type),el('span',null,types[n.type]));const more=el('button','cardMenu');more.type='button';more.title='Opciones de la casilla';more.setAttribute('aria-label','Opciones de '+n.title);more.dataset.menu=n.id;more.append(icon('dots'));const openBtn=el('button','cardFocus');openBtn.type='button';openBtn.title='Abrir en ventana nueva con sus dependencias';openBtn.setAttribute('aria-label','Abrir '+n.title+' en ventana nueva');openBtn.dataset.focus=n.id;openBtn.append(icon('expand'));head.append(openBtn,more);
  if(n.subboard){
    const info=subs.get(n.subboard);
    const chip=el('button','subChip',(info?info.hechas+'/'+info.total+' · '+info.pct+'%':'tablero')+(info&&info.bloqueadas?' · '+info.bloqueadas+' b':''));
    chip.type='button';
    chip.title=info?('Abrir el tablero «'+info.title+'»'+(info.bloqueadas?' ('+info.bloqueadas+' bloqueadas)':'')):'Abrir el tablero «'+n.subboard+'»';
    chip.onclick=e=>{e.stopPropagation();irATablero(n.subboard)};
    head.insertBefore(chip,openBtn);
  }
  const stepsOn=showSteps&&Array.isArray(n.steps)&&n.steps.length>0;
  if(stepsOn){
    const done=n.steps.filter(s=>s&&s.done).length;
    const tag=el('span','stepsBadge',done+'/'+n.steps.length);
    tag.title=done+' de '+n.steps.length+' subpasos hechos';
    head.insertBefore(tag,openBtn);
  }
  const summary=el('p','summary',n.notes);const statusRow=el('div','statusRow');const pill=el('span','statusPill',statuses[n.status]||n.status);pill.dataset.status=n.status;statusRow.append(pill);if(Number.isFinite(n.progress)){const bar=el('span','progressBar');bar.append(el('span','progressFill'));bar.firstChild.style.width=Math.min(100,Math.max(0,n.progress))+'%';statusRow.append(bar,el('span','progressPct',Math.round(n.progress)+'%'))}const extra=[];if(n.next)extra.push(el('p','cardNext','→ '+n.next));if(Array.isArray(n.keywords)&&n.keywords.length)extra.push(el('p','cardKeys',n.keywords.slice(0,6).join(' · ')));if(stepsOn){c.classList.add('has-steps');c.append(head,el('h3',null,n.title),stepsBlock(n),...extra,statusRow)}else c.append(head,el('h3',null,n.title),summary,...extra,statusRow);
  const foot=el('div','foot');if(n.links.length){const a=anchor(n.links[0]);if(a){a.prepend(icon('link'));foot.append(a)}if(n.links.length>1)foot.append(el('span',null,'+'+(n.links.length-1)))}if(n.owner){const o=el('span',null,n.owner);o.prepend(icon('person'));foot.append(o)}c.append(foot);
  for(const side of ['in','out']){const b=el('button','port '+side);b.type='button';b.title='Conectar '+n.title;b.setAttribute('aria-label',b.title);c.append(b)}const grip=el('span','resizeGrip');grip.title='Redimensionar';grip.setAttribute('aria-hidden','true');c.append(grip);c.classList.toggle('source',source===n.id);cards.set(n.id,c);return c}
function nodeSize(n){const c=cards.get(n.id);const w=Number.isFinite(n.w)?n.w:(c?c.offsetWidth:W);const h=Number.isFinite(n.h)?n.h:(c?c.offsetHeight:H);return {w:w>0?w:W,h:h>0?h:H}}
function edgeEnd(n,S,tx,ty){const cx=n.x+S.w/2,cy=n.y+S.h/2,dx=tx-cx,dy=ty-cy;if(!dx&&!dy)return {x:n.x+S.w,y:cy,nx:1,ny:0};const sx=dx?S.w/2/Math.abs(dx):Infinity,sy=dy?S.h/2/Math.abs(dy):Infinity,s=Math.min(sx,sy);let nx=0,ny=0;if(s===sx)nx=dx>0?1:-1;else ny=dy>0?1:-1;return {x:cx+dx*s,y:cy+dy*s,nx,ny}}
function geometry(a,b,reciprocal){
 if(a.id===b.id){const A=nodeSize(a),x=a.x+A.w+1,y=a.y+A.h/2,h=Math.max(42,A.h*.4);
  return {d:'M '+x+' '+y+' C '+(x+38)+' '+(y-h)+' '+(x+38)+' '+(y+h)+' '+x+' '+(y+h),x:x+26,y:y-h*.4}}
 const A=nodeSize(a),B=nodeSize(b),ac={x:a.x+A.w/2,y:a.y+A.h/2},bc={x:b.x+B.w/2,y:b.y+B.h/2};
 const p1=edgeEnd(a,A,bc.x,bc.y),p2=edgeEnd(b,B,ac.x,ac.y);
 const dist=Math.hypot(p2.x-p1.x,p2.y-p1.y)||1,bend=Math.max(26,Math.min(200,dist*.42));
 let c1={x:p1.x+p1.nx*bend,y:p1.y+p1.ny*bend},c2={x:p2.x+p2.nx*bend,y:p2.y+p2.ny*bend};
 if(reciprocal){const ux=(p2.x-p1.x)/dist,uy=(p2.y-p1.y)/dist,off=a.id<b.id?26:-26;c1={x:c1.x-uy*off,y:c1.y+ux*off};c2={x:c2.x-uy*off,y:c2.y+ux*off}}
 const midX=(p1.x+3*c1.x+3*c2.x+p2.x)/8,midY=(p1.y+3*c1.y+3*c2.y+p2.y)/8;
 return {d:'M '+p1.x+' '+p1.y+' C '+c1.x+' '+c1.y+' '+c2.x+' '+c2.y+' '+p2.x+' '+p2.y,x:midX,y:midY}}
function drawWires(){const frag=document.createDocumentFragment();const byId=new Map(model.nodes.map(n=>[n.id,n]));const pairs=new Set(model.edges.map(e=>e.from+'>'+e.to));for(const e of model.edges){const a=byId.get(e.from),b=byId.get(e.to);if(!a||!b)continue;const p=geometry(a,b,pairs.has(e.to+'>'+e.from)),g=svgEl('g',{class:'wiregroup','data-edge':e.id});const hit=svgEl('path',{d:p.d,class:'wireHit'});g.append(svgEl('path',{d:p.d,class:'wire','marker-end':'url(#tip)'}),hit);if(e.label){const t=svgEl('text',{x:p.x,y:p.y-7,'text-anchor':'middle',class:'wireText'});t.textContent=e.label.length>32?e.label.slice(0,30)+'…':e.label;g.append(t)}const title=svgEl('title');title.textContent=a.title+' → '+b.title+(e.label?' · '+e.label:'');hit.append(title);frag.append(g)}$('wires').replaceChildren(frag)}
function indexDraw(){const list=$('indexList');list.replaceChildren();$('indexCount').textContent=model.nodes.length;if(!model.nodes.length)list.append(el('p','indexempty','Tus casillas aparecerán aquí.'));for(const n of model.nodes){const b=el('button','indexbtn');b.append(badge(n.type),el('span',null,n.title));b.onclick=()=>{closeSide();if(view==='board')centerOn(n);editNode(n)};list.append(b)}}
function analysisDraw(){const body=$('analysisBody');if(!body)return;if(typeof analyzeRoute!=='function'){body.replaceChildren(el('p','analysisEmpty','Carga analyze.js para ver el análisis.'));return}const a=analyzeRoute(model);$('analysisPill').textContent=a.progress.mean===null?'—':a.progress.mean+'%';const rows=[];rows.push(el('p','analysisLine','Avance medio: '+(a.progress.mean===null?'sin datos':a.progress.mean+'%')+' · Hechas: '+a.progress.done+'/'+a.progress.total+' ('+a.progress.pctDone+'%)'));rows.push(el('p','analysisLine','Por estado: '+Object.entries(a.byStatus).map(([k,v])=>statuses[k]+' '+v).join(' · ')));if(a.nextStep)rows.push(el('p','analysisLine','Próximo paso: '+a.nextStep.title+' — '+a.nextStep.reason));if(a.blocked.length)rows.push(el('p','analysisLine','Bloqueadas: '+a.blocked.map(b=>b.title).join(', ')));if(a.waiting.length)rows.push(el('p','analysisLine','En espera: '+a.waiting.map(w=>w.title+' (espera a '+w.waitsOn.join(', ')+')').join('; ')));if(a.orphans.length)rows.push(el('p','analysisLine','Sin conexiones: '+a.orphans.map(o=>o.title).join(', ')));if(a.cycles.length)rows.push(el('p','analysisLine','Ciclos de dependencia: '+a.cycles.map(c=>c.join(' → ')).join('; ')));if(a.problems.length)rows.push(el('p','analysisLine','Problemas: '+a.problems.join('; ')));body.replaceChildren(...rows)}
function tableDraw(){const body=$('tableBody');body.replaceChildren();for(const n of model.nodes){const tr=el('tr'),name=el('td'),titleRow=el('div','tdTitleRow'),b=el('button','tableTitle',n.title);b.onclick=()=>editNode(n);const fo=el('button','tableFocus');fo.type='button';fo.title='Abrir esta casilla en una ventana nueva';fo.setAttribute('aria-label','Abrir '+n.title+' en una ventana nueva');fo.append(icon('expand'));fo.onclick=()=>openFocus(n.id);titleRow.append(b,fo);name.append(titleRow);if(n.notes)name.append(el('p','tdNotes',n.notes));if(Array.isArray(n.steps)&&n.steps.length){const sd=n.steps.filter(s=>s&&s.done).length;name.append(el('p','tdSteps','Subpasos: '+sd+'/'+n.steps.length))}const kind=el('td'),tag=el('span','typeTag',types[n.type]);tag.dataset.type=n.type;tag.prepend(icon(n.type));kind.append(tag);const st=el('td'),sp=el('span','statusPill',statuses[n.status]||n.status);sp.dataset.status=n.status;st.append(sp);const av=el('td',null,(n.progress===null||n.progress===undefined)?'—':Math.round(n.progress)+'%');const links=el('td','tdLinks');for(const l of n.links){const a=anchor(l);if(a)links.append(a)}const rel=el('td','tdLinks');for(const e of model.edges.filter(e=>e.from===n.id)){const dest=getNode(e.to);if(dest){const r=el('button',null,(e.label?e.label+' → ':'')+dest.title);r.onclick=()=>openEdge(e.id);rel.append(r)}}if(!links.childElementCount)links.textContent='—';if(!rel.childElementCount)rel.textContent='—';tr.append(name,kind,st,av,el('td',null,n.owner||'—'),links,rel);body.append(tr)}}
// ── Menú de casilla: pulsación larga, tres puntos o clic derecho ──
let menuNodeId=null;
function closeNodeMenu(){const m=$('nodeMenu');if(m)m.hidden=true;menuNodeId=null}
function dependentsOf(id){const out=[],seen=new Set([id]),queue=[id];while(queue.length){const cur=queue.shift();for(const e of model.edges){if(e.to===cur&&!seen.has(e.from)){seen.add(e.from);out.push(e.from);queue.push(e.from)}}}return out.map(getNode).filter(Boolean)}
function menuItem(m,label,name,fn,danger){const b=el('button','menuItem'+(danger?' danger':''));b.type='button';b.setAttribute('role','menuitem');b.append(icon(name),el('span',null,label));b.onclick=()=>{closeNodeMenu();fn()};m.append(b);return b}
function openNodeMenu(id,x,y){
 const n=getNode(id);if(!n)return;menuNodeId=id;const m=$('nodeMenu');m.replaceChildren();
 const head=el('div','menuHead');head.append(el('strong',null,n.title),el('span','menuKind',types[n.type]+' · '+(statuses[n.status]||n.status)));m.append(head);
 m.append(el('p','menuLabel','Estado'));
 const row=el('div','menuStatus');
 for(const [k,label] of Object.entries(statuses)){const b=el('button','chip'+(n.status===k?' active':''),label);b.type='button';b.dataset.status=k;b.onclick=()=>{closeNodeMenu();change(()=>{n.status=k;if(k==='hecho'&&(n.progress===null||n.progress===undefined))n.progress=100});toast('Estado: '+label)};row.append(b)}
 m.append(row);
 const deps=dependentsOf(n.id).length;
 menuItem(m,'Editar casilla','edit',()=>editNode(n));
 menuItem(m,'Conectar desde esta casilla','connect',()=>{setMode('connect',n.id);toast('Toca la casilla de destino.')});
 menuItem(m,(deps?plural(deps,'dependiente','dependientes')+' · ':'')+'abrir en ventana nueva','expand',()=>openFocus(n.id));
 menuItem(m,'Proyectar futuro','future',()=>startProjection(n.id));
 const slug=githubSlug(n);
 if(slug)menuItem(m,'Verificar en GitHub','refresh',()=>verificarEnGitHub(n,slug));
 if(Array.isArray(n.steps)&&n.steps.length)menuItem(m,(showSteps?'Ocultar':'Ver')+' los '+plural(n.steps.length,'subpaso','subpasos'),'checklist',toggleSteps);
 menuItem(m,'Duplicar casilla','copy',()=>{const copy={...n,id:uid(),title:n.title+' (copia)',x:n.x+30,y:n.y+30};change(()=>model.nodes.push(copy));toast('Casilla duplicada')});
 menuItem(m,'Eliminar casilla','trash',()=>{change(()=>{model.nodes=model.nodes.filter(x=>x.id!==n.id);model.edges=model.edges.filter(e=>e.from!==n.id&&e.to!==n.id)});toast('Casilla eliminada. Puedes deshacer.')},true);
 m.hidden=false;
 const r=m.getBoundingClientRect(),vw=innerWidth,vh=innerHeight;
 m.style.left=Math.min(Math.max(8,x),Math.max(8,vw-r.width-8))+'px';
 m.style.top=Math.min(Math.max(8,y),Math.max(8,vh-r.height-8))+'px';
}

// ── Procesos del negocio ──
// Procedimientos guardados en processes/ como JSON: título, cuándo se repite y
// la lista de pasos. Se aplican a una casilla y sus pasos entran como subpasos.
// Un proceso puede venir en v2 (fases con pasos marcables como comprobación) o
// en v1 (lista plana). Se normaliza a una lista de pasos con su fase, sin perder
// el orden: es lo único que se copia a la casilla.
function normalizarProceso(p){
  if(!p||typeof p!=='object')return null;
  const fases=Array.isArray(p.phases)&&p.phases.length?p.phases:[{name:'',steps:Array.isArray(p.steps)?p.steps:[]}];
  const pasos=[];
  for(const f of fases){
    const lista=Array.isArray(f.steps)?f.steps:[];
    for(const st of lista){
      const texto=typeof st==='string'?st:String((st&&st.text)||'').trim();
      if(!texto)continue;
      pasos.push({texto,fase:f.name||'',check:!!(st&&st.check)});
    }
  }
  return {key:p.key,title:p.title,description:p.description||'',owner:p.owner||'',every:p.every||'',
    input:p.input||'',output:p.output||'',requires:Array.isArray(p.requires)?p.requires:[],pasos,_local:!!p._local};
}

let processesLoaded=null;
function localProcesses(){
  const out=[];
  try{
    for(let i=0;i<localStorage.length;i++){
      const name=localStorage.key(i);
      if(!name||!name.startsWith('trail-process:'))continue;
      try{const p=JSON.parse(localStorage.getItem(name));const n=p&&normalizarProceso({...p,_local:true});if(n&&n.pasos.length)out.push(n)}catch{}
    }
  }catch{}
  return out;
}
async function loadProcesses(){
  if(processesLoaded)return processesLoaded;
  const out=[];
  try{
    const idx=await (await fetch('processes/index.json',{cache:'no-store'})).json();
    for(const p of idx.processes||[]){
      try{
        const full=await (await fetch('processes/'+encodeURIComponent(p.key)+'.json',{cache:'no-store'})).json();
        const n=normalizarProceso(full);if(n&&n.pasos.length)out.push(n);
      }catch{}
    }
  }catch{}
  processesLoaded=out.concat(localProcesses());
  return processesLoaded;
}
function processDraw(list){
  const cont=$('processList');
  if(!list.length){cont.replaceChildren(el('p','analysisEmpty','No hay procesos en la carpeta processes/.'));return}
  cont.replaceChildren(...list.map(pr=>{
    const card=el('article','processCard');
    card.append(el('h3',null,pr.title));
    if(pr.description)card.append(el('p','processDesc',pr.description));
    const meta=[];
    if(pr.every)meta.push('Se repite: '+pr.every);
    if(pr.owner)meta.push('Responsable: '+pr.owner);
    meta.push(plural(pr.pasos.length,'paso','pasos'));
    if(pr.requires.length)meta.push('Requiere: '+pr.requires.join(', '));
    card.append(el('p','processMeta',meta.join(' · ')));

    if(pr.input||pr.output){
      const io=el('dl','processIO');
      if(pr.input){io.append(el('dt',null,'Entra'),el('dd',null,pr.input))}
      if(pr.output){io.append(el('dt',null,'Sale'),el('dd',null,pr.output))}
      card.append(io);
    }

    // Pasos agrupados por fase, en orden
    const fases=[];
    for(const p of pr.pasos){
      const ultima=fases[fases.length-1];
      if(!ultima||(ultima.nombre!==p.fase))fases.push({nombre:p.fase,items:[p]});
      else ultima.items.push(p);
    }
    for(const f of fases){
      if(f.nombre)card.append(el('p','processPhase',f.nombre));
      const ol=el('ol','processSteps');
      for(const st of f.items){
        const li=el('li',null,st.texto);
        if(st.check){li.classList.add('isCheck');li.title='Comprobación de calidad: si falla, el servicio no está terminado.'}
        ol.append(li);
      }
      card.append(ol);
    }

    const acciones=el('div','processActions');
    const b=el('button','btn','Aplicar a una casilla');
    b.type='button';
    b.onclick=()=>aplicarProceso(pr);
    acciones.append(b);
    if(pr._local){
      const dl=el('button','btn','Descargar JSON');
      dl.type='button';
      dl.onclick=()=>download(JSON.stringify(pr,null,2),'application/json;charset=utf-8','.json',pr.key);
      const del=el('button','btn danger','Quitar');
      del.type='button';
      del.onclick=()=>{
        if(!confirm('¿Quitar el proceso «'+pr.title+'» de este navegador?'))return;
        try{localStorage.removeItem('trail-process:'+pr.key)}catch{}
        processesLoaded=null;
        showProcesses();
      };
      acciones.append(dl,del);
      card.append(el('p','processMeta','Creado aquí · no está en processes/'));
    }
    card.append(acciones);
    return card;
  }));
}
function aplicarProceso(pr){
  if(!model.nodes.length){toast('El tablero está vacío: crea una casilla primero.');return}
  const dlg=$('processDialog');
  const sel=$('processNode');
  sel.replaceChildren(...model.nodes.map(n=>{const o=document.createElement('option');o.value=n.id;o.textContent=n.title;return o}));
  $('processName').textContent=pr.title+' · '+plural(pr.pasos.length,'paso','pasos')+(pr.input?' · entra: '+pr.input:'');
  dlg.dataset.proceso=pr.key;
  dlg.showModal();
}
async function showProcesses(){
  switchView('processes');
  const cont=$('processList');
  cont.replaceChildren(el('p','analysisEmpty','Cargando procesos…'));
  try{processDraw(await loadProcesses())}
  catch{cont.replaceChildren(el('p','analysisEmpty','No se pudieron cargar los procesos. Comprueba que exista processes/index.json.'))}
}
$('viewProcesses').onclick=showProcesses;
$('processCancel').onclick=()=>$('processDialog').close();
$('processOk').onclick=()=>{
  const pr=(processesLoaded||[]).find(x=>x.key===$('processDialog').dataset.proceso);
  const n=getNode($('processNode').value);
  if(!pr||!n)return $('processDialog').close();
  const hechos=new Set((n.steps||[]).map(s=>String((s&&s.text)||'').trim()));
  const nuevos=(pr.pasos||[]).filter(x=>!hechos.has(String(x.texto).trim()))
    .map(x=>({text:String(x.texto).trim(),done:false,...(x.check?{check:true}:{})}));
  if(!nuevos.length&&n.proc&&n.proc.key===pr.key){$('processDialog').close();toast('Esa casilla ya tiene todos los pasos del proceso');return}
  change(()=>{
    n.steps=(n.steps||[]).concat(nuevos);
    // Vínculo con el estándar: la casilla sigue siendo la ejecución, no el proceso.
    n.proc={key:pr.key,updated:new Date().toISOString().slice(0,10)};
  });
  $('processDialog').close();
  toast('Proceso «'+pr.title+'» aplicado: '+nuevos.length+' subpasos nuevos en «'+n.title+'»');
  switchView('board');editNode(n);
};

// ── Verificación contra GitHub ──
// Solo casillas de tipo repositorio con un enlace de github.com. Consulta la API
// pública sin credenciales: nada sale del navegador salvo el nombre del repo, y
// no se escribe ni en GitHub ni en el tablero.
function githubSlug(n){
  if(!n||n.type!=='repo')return null;
  const links=Array.isArray(n.links)?n.links:[];
  for(const l of [ ...links, n.notes || '' ]){
    const m=/github\.com[/:]([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/.exec(String(l||''));
    if(m)return m[1]+'/'+m[2].replace(/\.git$/,'');
  }
  return null;
}
async function verificarEnGitHub(n,slug){
  $('ghSummary').textContent='Consultando '+slug+'…';
  $('ghWarn').hidden=true;
  $('ghOpen').hidden=true;
  $('ghOpen').onclick=null;
  $('ghDialog').showModal();
  const pide=(url)=>fetch(url,{headers:{Accept:'application/vnd.github+json'}});
  try{
    const r=await pide('https://api.github.com/repos/'+slug);
    if(r.status===404){$('ghSummary').innerHTML='<b>'+slug+'</b> no existe o es privado: la API pública no lo muestra.';$('ghWarn').hidden=false;$('ghWarn').textContent='Para repositorios privados hay que verificarlos desde el servidor, con gh (tools/verificar-github.mjs).';return}
    if(r.status===403){$('ghSummary').textContent='GitHub limitó las consultas desde esta red.';$('ghWarn').hidden=false;$('ghWarn').textContent='Espera unos minutos o usa la verificación del servidor. Sin credenciales, GitHub permite 60 consultas por hora.';return}
    if(!r.ok)throw new Error('HTTP '+r.status);
    const d=await r.json();
    let ci='sin ejecuciones';
    try{
      const rr=await pide('https://api.github.com/repos/'+slug+'/actions/runs?per_page=1');
      if(rr.ok){const j=await rr.json();const run=(j.workflow_runs||[])[0];
        if(run)ci=run.status==='completed'?(run.conclusion==='success'?'verde':'rojo ('+run.conclusion+')'):'en curso';
        else ci='sin ejecuciones';}
    }catch{}
    const filas=[];
    filas.push('<b>'+d.full_name+'</b>'+(d.private?' · privado':' · público')+(d.archived?' · archivado':''));
    filas.push('Último cambio: '+(d.pushed_at||'').slice(0,10)+' · rama '+d.default_branch+' · '+d.open_issues_count+' avisos abiertos');
    filas.push('CI de la última ejecución: <b>'+ci+'</b>');
    if(d.description)filas.push(d.description);
    $('ghSummary').innerHTML=filas.join('<br>');
    const rojo=/rojo/.test(ci);
    if(rojo){$('ghWarn').hidden=false;$('ghWarn').textContent='La última ejecución del CI falló: la casilla no debería darse por terminada.'}
    else if(!d.archived&&/verde/.test(ci)){$('ghWarn').hidden=false;$('ghWarn').textContent='CI en verde. Si el trabajo está terminado, marca la casilla como hecha.'}
    $('ghOpen').hidden=false;
    $('ghOpen').onclick=()=>window.open(d.html_url,'_blank','noopener');
  }catch(err){
    $('ghSummary').textContent='No se pudo consultar GitHub desde este navegador.';
    $('ghWarn').hidden=false;
    $('ghWarn').textContent='Puede ser falta de conexión o una red que bloquea api.github.com. La verificación del servidor sí funciona y además alcanza repositorios privados: node tools/verificar-github.mjs';
  }
}
$('ghClose').onclick=()=>$('ghDialog').close();

// ── Proyección del futuro ──
// Se elige una casilla y la pizarra muestra el camino: lo que hay que terminar
// antes, lo que se desbloquea después y la cadena crítica. El cálculo es
// determinista (projectPath de analyze.js): sin IA y sin azar.
let projectionId=null;
function projectionData(id){
  if(typeof projectPath!=='function')return null;
  const p=projectPath(model,id);
  return p&&p.ok?p:null;
}
function paintProjection(){
  const boardEl=$('board');
  for(const card of boardEl.querySelectorAll('.card'))card.classList.remove('proj-target','proj-before','proj-after','proj-critical');
  for(const g of boardEl.querySelectorAll('.wiregroup'))g.classList.remove('proj-wire');
  if(!projectionId){boardEl.classList.remove('projecting');$('futureBar').hidden=true;return}
  const p=projectionData(projectionId);
  const target=getNode(projectionId);
  if(!p||!target){closeProjection();return}
  boardEl.classList.add('projecting');
  const set=(cls,list)=>list.forEach(n=>{const c=cards.get(n.id);if(c)c.classList.add(cls)});
  set('proj-before',p.prerequisites);
  set('proj-after',p.unlocks);
  set('proj-critical',p.criticalPath);
  const tc=cards.get(target.id);if(tc)tc.classList.add('proj-target');
  const critical=new Set(p.criticalPath.map(n=>n.id));
  const before=new Set(p.prerequisites.map(n=>n.id)),after=new Set(p.unlocks.map(n=>n.id));
  for(const e of model.edges){
    const group=boardEl.querySelector('.wiregroup[data-edge="'+e.id+'"]');
    if(!group)continue;
    const connected=(before.has(e.from)||e.from===target.id)&&(before.has(e.to)||e.to===target.id)||
                    (after.has(e.from)||e.from===target.id)&&(after.has(e.to)||e.to===target.id);
    if(connected)group.classList.add('proj-wire');
  }
  $('futureBarTitle').textContent=target.title;
  const bits=[];
  bits.push(p.stats.pending?p.stats.pending+' por terminar antes':(p.stats.prerequisites?'todo lo previo está hecho':'no depende de nada'));
  bits.push(p.stats.unlocks?p.stats.unlocks+' se desbloquean después':'nada depende de ella todavía');
  if(p.stats.blocked)bits.push(p.stats.blocked+' bloqueadas en el camino');
  if(p.nextAction&&p.nextAction.id!==target.id)bits.push('siguiente: '+p.nextAction.title);
  $('futureBarMeta').textContent=bits.join(' · ')+(p.warnings.length?' · '+p.warnings[0]:'');
  $('futurePhase').hidden=target.status!=='hecho';
  $('futureBar').hidden=false;
}
function startProjection(id){
  projectionId=id;paintProjection();
  const n=getNode(id);
  if(n)toast('Futuro de «'+n.title+'»: '+projectionData(id)?.stats.unlocks+' después');
}
function closeProjection(){projectionId=null;paintProjection()}
function nextPhase(){
  const n=getNode(projectionId);
  if(!n)return;
  const fresh={id:uid(),type:'idea',status:'idea',progress:null,title:'Siguiente fase: '+n.title,notes:'Continuidad de «'+n.title+'», que ya está hecha. Define aquí la etapa siguiente.',owner:'',links:[],x:n.x,y:n.y+(Number.isFinite(n.h)?n.h:134)+70};
  change(()=>{model.nodes.push(fresh);model.edges.push({id:uid(),from:fresh.id,to:n.id,label:'siguiente ciclo'})});
  render();startProjection(fresh.id);
  toast('Fase nueva creada y conectada a «'+n.title+'»');
}
$('futureClose').onclick=closeProjection;
$('futureOpen').onclick=()=>{if(projectionId)openFocus(projectionId)};
$('futurePhase').onclick=nextPhase;

function openFocus(id){
 const url=new URL('focus.html',location.href);
 url.searchParams.set('board',BOARD_KEY);url.searchParams.set('node',id);
 const w=window.open(url.toString(),'trail-focus-'+BOARD_KEY+'-'+id,'popup,width=980,height=720');
 if(w){try{w.focus()}catch{}}else toast('El navegador bloqueó la ventana. Permite las ventanas emergentes para Trail.')
}
// ── Guía integrada: lee guide.md y la muestra dentro de la herramienta ──
let guideCache=null;
function inlineMd(text){
 const frag=document.createDocumentFragment();
 const re=/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;let last=0,m;
 while((m=re.exec(text))){if(m.index>last)frag.append(document.createTextNode(text.slice(last,m.index)));const tok=m[0];
  if(tok.startsWith('**')){frag.append(el('strong',null,tok.slice(2,-2)))}
  else if(tok.startsWith('`')){frag.append(el('code',null,tok.slice(1,-1)))}
  else{const mm=/\[([^\]]+)\]\(([^)]+)\)/.exec(tok),a=el('a',null,mm[1]);a.href=mm[2];a.target='_blank';a.rel='noopener noreferrer';frag.append(a)}
  last=m.index+tok.length}
 if(last<text.length)frag.append(document.createTextNode(text.slice(last)));
 return frag
}
function renderGuide(md){
 const doc=$('guideDoc'),nav=$('guideNav');if(!doc)return;
 doc.replaceChildren();nav.replaceChildren();
 const meta=el('p','guideMeta',PRODUCT.name+' '+(PRODUCT.version||'')+' · '+plural(model.nodes.length,'casilla','casillas')+' en este mapa');
 doc.append(meta);
 const lines=md.replace(/\r/g,'').split('\n');let i=0,list=null,inFence=false,fence=[];
 const flush=()=>{list=null};
 while(i<lines.length){
  const line=lines[i];
  if(/^```/.test(line)){if(inFence){const pre=el('pre','guideCode');pre.textContent=fence.join('\n');doc.append(pre);fence=[];inFence=false}else inFence=true;i++;continue}
  if(inFence){fence.push(line);i++;continue}
  if(!line.trim()){flush();i++;continue}
  let m;
  if((m=/^(#{1,3})\s+(.*)$/.exec(line))){flush();const level=m[1].length,h=el('h'+level,null,m[2]);if(level===2){const id='g'+nav.childElementCount;h.id=id;const a=el('a',null,m[2]);a.href='#'+id;nav.append(a)}doc.append(h);i++;continue}
  if(/^---+$/.test(line)){flush();doc.append(el('hr'));i++;continue}
  if((m=/^>\s?(.*)$/.exec(line))){flush();const q=el('blockquote');q.append(inlineMd(m[1]));doc.append(q);i++;continue}
  if((m=/^[-*]\s+(.*)$/.exec(line))){if(!list||list.tagName!=='UL'){list=el('ul','guideList');doc.append(list)}const li=el('li');li.append(inlineMd(m[1]));list.append(li);i++;continue}
  if((m=/^(\d+)[.)]\s+(.*)$/.exec(line))){if(!list||list.tagName!=='OL'){list=el('ol','guideList');doc.append(list)}const li=el('li');li.append(inlineMd(m[2]));list.append(li);i++;continue}
  flush();const p=el('p');p.append(inlineMd(line));doc.append(p);i++;
 }
 if(Array.isArray(PRODUCT.features)&&PRODUCT.features.length){
  doc.append(el('h2',null,'Funcionalidades de esta versión'));
  doc.append(el('p',null,'Esta lista la genera la propia herramienta desde config.json: cada función nueva se declara allí y aparece aquí sin editar la guía a mano.'));
  const ul=el('ul','guideList');
  for(const f of PRODUCT.features){const li=el('li');li.append(inlineMd('**'+(f.label||f.id)+'**'+(f.since?' · desde '+'`'+f.since+'`':'')));ul.append(li)}
  doc.append(ul);
 }
 if(Array.isArray(PRODUCT.changelog)&&PRODUCT.changelog.length){
  doc.append(el('h2',null,'Novedades de esta versión'));
  for(const rel of PRODUCT.changelog.slice(0,3)){
   doc.append(el('h3',null,PRODUCT.name+' '+rel.version));
   const ul=el('ul','guideList');
   for(const item of (rel.items||[])){const li=el('li');li.append(inlineMd(item));ul.append(li)}
   doc.append(ul);
  }
 }
}
async function guideDraw(){
 const doc=$('guideDoc');if(!doc)return;
 if(!guideCache){
  let text='';
  try{const r=await fetch('guide.md',{cache:'no-store'});if(r.ok)text=await r.text()}catch{}
  if(!text){const s=document.getElementById('guideSeed');if(s)text=s.textContent.trim()}
  if(!text)text='# Guía de Trail\n\nNo se pudo cargar `guide.md`. Comprueba que el archivo esté junto a la aplicación.';
  guideCache=text;
 }
 renderGuide(guideCache);
}
// ── Vista «Hoy» ───────────────────────────────────────────────────────────
// La pregunta que responde: ¿qué puedo hacer ahora y qué me está frenando?
// Todo lo calcula Vistas.hoy sobre el propio tablero: sin red, sin IA.
function todayItem(n,extra){
  const b=el('button','todayItem');
  b.type='button';
  b.append(badge(n.type),el('span','todayTitle',n.title));
  const meta=[];
  if(n.owner)meta.push(n.owner);
  if(n.progress!==null&&n.progress!==undefined)meta.push(n.progress+'%');
  if(extra)meta.push(extra);
  if(meta.length)b.append(el('span','todayMeta',meta.join(' · ')));
  b.onclick=()=>editNode(n);
  return b;
}
function todayDraw(){
  if(!$('todayGrid')||!globalThis.Vistas)return;
  const h=Vistas.hoy(model,new Date().toISOString());
  const grid=$('todayGrid');
  const cols=[];
  const col=(titulo,nota,items,vacia)=>{
    const c=el('section','todayCol');
    const head=el('div','todayColHead');
    head.append(el('h2',null,titulo),el('span','todayCount',String(items.length)));
    c.append(head);
    if(nota)c.append(el('p','todayNote',nota));
    if(items.length)items.forEach(x=>c.append(x));
    else c.append(el('p','todayEmpty',vacia));
    cols.push(c);
  };
  col('En curso','Lo que ya está en marcha.',h.enCurso.map(n=>todayItem(n)),'Nada en marcha. Empieza por lo de abajo.');
  col('Puedes empezar','Sin nada que lo frene.',h.listas.map(n=>todayItem(n)),'No queda nada suelto.');
  col('Bloqueado','Espera a que se termine otra casilla.',h.bloqueadas.map(x=>todayItem(x.node,'espera '+x.espera.join(', '))),'Nada bloqueado.');
  grid.replaceChildren(...cols);
  const pie=$('todayPie');
  if(pie)pie.textContent=h.total?h.hechas+' de '+h.total+' hechas':'Tablero vacío';
}

// ── Árbol de tableros: tres formas de verlo ─────────────────────────────
// Las tres comparten los mismos datos: las casillas con `subboard` del tablero
// abierto y el contenido del tablero hijo, leído al vuelo.
const cacheTableros=new Map();
async function tableroDe(clave){
  if(cacheTableros.has(clave))return cacheTableros.get(clave);
  const d=await leerTablero(clave);
  cacheTableros.set(clave,d||null);
  return d||null;
}
function hijosDe(){
  return model.nodes.filter(n=>n&&n.subboard);
}
function medirTablero(d){
  const nodes=(d&&Array.isArray(d.nodes))?d.nodes:[];
  const hechas=nodes.filter(n=>n.status==='hecho').length;
  let bloqueadas=0;
  if(globalThis.Vistas){try{bloqueadas=Vistas.hoy(d,'').bloqueadas.length}catch{}}
  return {title:String((d&&d.title)||'tablero'),total:nodes.length,hechas,bloqueadas,pct:nodes.length?Math.round(hechas*100/nodes.length):0,nodes};
}

// Curva continua que pasa por todos los puntos (Catmull-Rom convertido a Bézier).
// Garantiza que el trazo no tenga tramos rectos ni esquinas.
function curvaSuave(pts){
  if(pts.length<2)return '';
  let d='M '+pts[0].x.toFixed(1)+' '+pts[0].y.toFixed(1);
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
    const t=0.22;
    const c1={x:p1.x+(p2.x-p0.x)*t,y:p1.y+(p2.y-p0.y)*t};
    const c2={x:p2.x-(p3.x-p1.x)*t,y:p2.y-(p3.y-p1.y)*t};
    d+=' C '+c1.x.toFixed(1)+' '+c1.y.toFixed(1)+', '+c2.x.toFixed(1)+' '+c2.y.toFixed(1)+', '+p2.x.toFixed(1)+' '+p2.y.toFixed(1);
  }
  return d;
}

// ── Vista Curso: módulos, prácticas y verificación ────────────────────────
// Un curso es el mismo trail/1 con mode:"course". Cada casilla puede declarar
// cómo se comprueba su final: archivo, IA, cuestionario o a mano.
function verifyInfo(n){
  const v=String(n.verify||'').trim();
  if(!v)return null;
  if(v.startsWith('file:'))return{tipo:'archivo',etiqueta:'Auto · archivo',detalle:v.slice(5)};
  if(v.startsWith('ai:'))return{tipo:'ia',etiqueta:'Auto · IA',detalle:v.slice(3)};
  if(v.startsWith('quiz:'))return{tipo:'quiz',etiqueta:'Auto · cuestionario',detalle:v.slice(5)};
  if(v==='manual')return{tipo:'manual',etiqueta:'Manual',detalle:''};
  return{tipo:'otro',etiqueta:v,detalle:''};
}
// Catálogo: la puerta a los cursos cuando hay más de uno.
async function cursoCatalogo(cont,conConversion){
  let cursos=[],aviso='',origen='cursos.json';
  try{
    const r=await fetch('cursos.json',{cache:'no-store'});
    if(r.ok)cursos=(await r.json()).cursos||[];
    else aviso='cursos.json respondió '+r.status;
  }catch(e){aviso='no se pudo leer cursos.json ('+e.message+')'}
  // Siguiente intento: el manifiesto en la raíz del panel (mismo host, otra ruta).
  if(!cursos.length){
    try{
      const r=await fetch('../cursos.json',{cache:'no-store'});
      if(r.ok){const d=await r.json();cursos=d.cursos||[];if(cursos.length)origen='/cursos.json';}
    }catch{}
  }
  // Sin manifiesto al lado (la web puede venir de otra copia): lo sirve la API.
  if(!cursos.length){
    try{
      const r=await fetch('api/cursos',{cache:'no-store'});
      if(r.ok){const d=await r.json();cursos=d.cursos||[];if(cursos.length)origen='api/cursos';}
      else aviso+=' · api/cursos respondió '+r.status;
    }catch(e){aviso+=' · api/cursos: '+e.message}
  }
  // Último recurso: la lista de tableros, que no trae estructura.
  if(!cursos.length){
    try{
      const r=await fetch('api/boards',{cache:'no-store'});
      if(r.ok){
        const d=await r.json();
        cursos=(d.boards||[]).filter(b=>b.mode==='course').map(b=>({key:b.key,title:b.title,modulos:0,practicas:b.nodes,hechas:0,pct:0,parcial:true}));
        if(cursos.length)origen='api/boards';
      }
    }catch{}
  }
  const cab=el('header','cursoCab');
  const izq=el('div','cursoCabTxt');
  izq.append(el('span','cursoChip','Cursos'));
  izq.append(el('h1',null,'Tus cursos'));
  izq.append(el('p',null,cursos.length?(cursos.length+(cursos.length===1?' curso':' cursos')+' en el servidor. Elige uno para seguir.'):('No hay ningún curso disponible.'+(aviso?' · '+aviso:''))));
  // De dónde salió la lista: sirve para saber qué copia del sitio estás viendo.
  izq.append(el('span','cursoFuente',(cursos.some(c=>c.parcial)?'fuente: '+origen:'fuente: '+origen)+' · '+cursos.length));
  cab.append(izq);
  const cuerpo=el('div','cursoCuerpo');
  if(!cursos.length){
    const vacio=el('section','modulo');
    vacio.append(el('p','moduloVacio','Para que un tablero sea curso, añade \"mode\": \"course\" a su JSON y marca cada práctica con kind y verify.'));
    cuerpo.append(vacio);
  }
  for(const c of cursos){
    const card=el('article','cursoCard');
    const top=el('div','cursoCardTop');
    top.append(el('strong',null,c.title),el('span','cursoCardPct',c.pct+'%'));
    card.append(top);
    if(c.description)card.append(el('p','cursoCardDesc',c.description));
    const meta=el('span','cursoCardMeta',c.parcial?(c.practicas+' casillas · sin manifiesto'):[c.modulos+' módulos',c.practicas+' prácticas',c.laboratorios+' laboratorios',c.hechas+' hechas'].join(' · '));
    card.append(meta);
    const barra=el('div','cursoBar');const rell=el('span');rell.style.width=c.pct+'%';barra.append(rell);
    card.append(barra);
    card.onclick=()=>{location.href='?board='+encodeURIComponent(c.key)+'&view=curso'};
    cuerpo.append(card);
  }
  if(conConversion){
    const caja=el('section','modulo');
    const t=el('div','moduloTit');
    t.append(el('h2',null,'¿Este tablero es un curso?'));
    t.append(el('span','moduloMeta','Se marca con \"mode\": \"course\" en su JSON; después cada práctica lleva kind y verify.'));
    caja.append(t);
    const btn=el('button','btn','Convertir «'+model.title+'» en curso');btn.type='button';
    btn.onclick=()=>{change(()=>{model.mode='course'});toast('Modo curso activado.');switchView('curso')};
    caja.append(btn);
    cuerpo.append(caja);
  }
  cont.replaceChildren(cab,cuerpo);
}


// El visor del curso, a prueba de páginas viejas: si la página no lo trae,
// se pide al panel (mismo host, raíz) junto con sus estilos.
let visorPedido=false;
function cargarVisor(alTerminar){
  if(window.Curso){alTerminar();return}
  if(!document.querySelector('link[data-visor]')){
    const l=document.createElement('link');
    l.rel='stylesheet';l.href='/shared/curso.css?v='+Date.now();l.dataset.visor='1';
    document.head.appendChild(l);
  }
  if(visorPedido){setTimeout(()=>{if(window.Curso)alTerminar()},1500);return}
  visorPedido=true;
  const s=document.createElement('script');
  s.src='/shared/curso.js?v='+Date.now();
  s.onload=()=>{visorPedido=false;alTerminar()};
  s.onerror=()=>{visorPedido=false;const p=document.querySelector('#courseWrap .pend');
    if(p)p.textContent='No se pudo cargar el visor del curso. Recarga con Ctrl+Shift+R.'};
  document.head.appendChild(s);
}
function courseDraw(){
  const cont=$('courseWrap');if(!cont)return;
  if(model.mode!=='course'){
    // Si se pidió un tablero y lo que hay cargado es otro, no se disfraza de
    // catálogo: se dice, porque eso significa que ese tablero no se pudo leer.
    if(BOARD_KEY&&model.key&&model.key!==BOARD_KEY){
      cont.replaceChildren(el('div','pend','No se pudo leer «'+BOARD_KEY+'» en esta copia del sitio; se ve el último tablero cargado ('+model.key+'). Recarga o ábrelo desde el panel.'));
      return;
    }
    // Una dirección, un significado: si no es curso, esto es el catálogo.
    try{history.replaceState(null,'','?view=cursos')}catch{}
    cursoCatalogo(cont,true);return;
  }
  if(!window.Curso){
    // Una copia vieja de la página puede no traer el visor. En vez de dejarlo
    // en blanco, se pide al panel: /shared/curso.js vive en la raíz del mismo host.
    cargarVisor(()=>courseDraw());
    cont.replaceChildren(el('div','pend','Cargando el visor del curso…'));
    return;
  }
  // El dibujo vive en curso.js, compartido con el panel.
  Curso.pintar(cont,model,{onEditar:editNode,onTodos:()=>{
    // Cada cosa en su dirección: el catálogo tiene la suya (?view=cursos).
    try{history.replaceState(null,'','?view=cursos')}catch{}
    cursoCatalogo(cont,false);
  }});
}

// Niveles del camino: 0 = se puede empezar hoy; n+1 = espera a la etapa n.
function nivelesDelCamino(){
  const nodes=(model.nodes||[]).filter(n=>n.status!=='hecho');
  const porId=new Map(nodes.map(n=>[n.id,n]));
  const deps=new Map(nodes.map(n=>[n.id,[]]));
  for(const e of (model.edges||[])){
    if(porId.has(e.from)&&porId.has(e.to))deps.get(e.from).push(e.to);
  }
  const nivel=new Map();
  const calc=(id,viendo)=>{
    if(nivel.has(id))return nivel.get(id);
    if(viendo.has(id))return 0;
    viendo.add(id);
    const ds=deps.get(id)||[];
    const n=ds.length?1+Math.max(...ds.map(d=>calc(d,viendo))):0;
    viendo.delete(id);
    nivel.set(id,n);return n;
  };
  for(const n of nodes)calc(n.id,new Set());
  const grupos=new Map();
  for(const n of nodes){
    const k=nivel.get(n.id)||0;
    if(!grupos.has(k))grupos.set(k,[]);
    grupos.get(k).push(n);
  }
  const porFecha=(a,b)=>String(a.created||'').localeCompare(String(b.created||''))||a.title.localeCompare(b.title,'es');
  return [...grupos.keys()].sort((a,b)=>a-b).map(k=>({nivel:k,casillas:grupos.get(k).sort(porFecha)}));
}

// ── Roadmap: hitos de ruta con expansión interactiva en árbol ─────────────
// Línea redondeada: tramos rectos con las esquinas suaves, como una línea de tiempo.
function lineaRedondeada(pts,r){
  if(pts.length<2)return '';
  let d='M '+pts[0].x.toFixed(1)+' '+pts[0].y.toFixed(1);
  for(let i=1;i<pts.length-1;i++){
    const p0=pts[i-1],p1=pts[i],p2=pts[i+1];
    const v1={x:p1.x-p0.x,y:p1.y-p0.y},v2={x:p2.x-p1.x,y:p2.y-p1.y};
    const l1=Math.hypot(v1.x,v1.y)||1,l2=Math.hypot(v2.x,v2.y)||1;
    const rr=Math.min(r,l1/2,l2/2);
    const a={x:p1.x-v1.x/l1*rr,y:p1.y-v1.y/l1*rr};
    const b={x:p1.x+v2.x/l2*rr,y:p1.y+v2.y/l2*rr};
    d+=' L '+a.x.toFixed(1)+' '+a.y.toFixed(1)+' Q '+p1.x.toFixed(1)+' '+p1.y.toFixed(1)+' '+b.x.toFixed(1)+' '+b.y.toFixed(1);
  }
  const last=pts[pts.length-1];
  d+=' L '+last.x.toFixed(1)+' '+last.y.toFixed(1);
  return d;
}

function roadmapDraw(){
  const cont=$('roadmapWrap');if(!cont)return;
  const niveles=nivelesDelCamino();
  if(!niveles.length){
    cont.replaceChildren(el('p','rmVacia','No hay tareas pendientes en este mapa.'));
    return;
  }
  const lienzo=el('div','lineaTiempo');
  const svg=svgEl('svg',{class:'lineaTrazo'});
  lienzo.append(svg);
  const detalle=el('div','lineaDetalle');
  const paradas=[];

  const paleta=['#4d4a6b','#9a6410','#b04a52','#3f5478','#2f7350','#6a4b96','#266f72'];

  const pintarDetalle=(g,titulo,color)=>{
    detalle.replaceChildren();
    const cab=el('div','detalleCab');
    const punto=el('span','detallePunto');
    punto.style.background=color;
    cab.append(punto,el('strong',null,titulo),el('span','detalleCuenta',g.casillas.length+(g.casillas.length===1?' casilla':' casillas')));
    detalle.append(cab);
    const pila=el('div','detalleLista');
    if(!g.casillas.length)pila.append(el('p','rmVacia','Nada pendiente en esta etapa.'));
    for(const n of g.casillas){
      const c=el('button','detalleItem');
      c.type='button';
      const meta=[statuses[n.status]||n.status];
      if(n.progress!==null&&n.progress!==undefined)meta.push(n.progress+'%');
      if(n.created)meta.push('creada '+n.created);
      c.append(el('span','detalleTitulo',n.title),el('span','detalleMeta',meta.join(' · ')));
      c.onclick=()=>editNode(n);
      pila.append(c);
    }
    detalle.append(pila);
  };

  const crear=(numero,titulo,meta,color,g,esDestino)=>{
    const p=el('div','paradaPunto'+(esDestino?' destino':''));
    const badge_=el('span','puntoNumero',numero);
    badge_.style.background=color;
    const nombre=el('span','puntoTitulo',titulo);
    const sub=el('span','puntoMeta',meta);
    p.append(badge_,nombre,sub);
    if(g)p.onclick=()=>{
      [...lienzo.querySelectorAll('.paradaPunto')].forEach(x=>x.classList.remove('activa'));
      p.classList.add('activa');
      pintarDetalle(g,titulo,color);
    };
    lienzo.append(p);
    paradas.push({el:p,color});
    return p;
  };

  niveles.forEach((g,idx)=>{
    const total=g.casillas.length;
    const pct=total?Math.round(g.casillas.reduce((a,c)=>a+(Number(c.progress)||0),0)/total):0;
    crear(String(idx+1),
      idx===0?'Ahora':'Etapa '+(idx+1),
      total+' · '+pct+'%',
      paleta[idx%paleta.length],g,false);
  });
  crear('✓','Destino','todas cerradas',paleta[(niveles.length)%paleta.length],null,true);
  cont.replaceChildren(lienzo,detalle);

  function recolocar(){
    const angosto=cont.clientWidth<620;
    const W=Math.min(190,Math.max(120,Math.round(cont.clientWidth/5)));
    const GX=angosto?18:26,GY=52,PAD=angosto?16:40;
    const avail=cont.clientWidth-PAD*2;
    const cols=Math.max(1,Math.floor((avail+GX)/(W+GX)));
    const filas=[];
    for(let i=0;i<paradas.length;i+=cols)filas.push(paradas.slice(i,i+cols));
    let y=PAD;
    filas.forEach((fila,r)=>{
      const izq=r%2===0;
      fila.forEach((p,k)=>{
        const orden=izq?k:(fila.length-1-k);
        p.el.style.left=(PAD+orden*(W+GX))+'px';
        p.el.style.top=y+'px';
        p.el.style.width=W+'px';
      });
      y+=96+GY;
    });
    lienzo.style.height=(y-GY+(angosto?54:70))+'px';

    // Camino: recto entre paradas de la misma fila y vuelta redondeada al borde.
    const camino=[];
    filas.forEach((fila,r)=>{
      const izq=r%2===0;
      const orden=izq?fila:[...fila].reverse();
      const puntos=orden.map(p=>({
        x:parseFloat(p.el.style.left)+parseFloat(p.el.style.width)/2,
        y:parseFloat(p.el.style.top)+22
      }));
      if(r>0&&camino.length){
        // La vuelta se hace en el extremo donde terminó la fila anterior.
        const prev=camino[camino.length-1];
        const izqPrev=(r-1)%2===0;
        const borde=izqPrev?Math.min(cont.clientWidth-12,prev.x+36):Math.max(12,prev.x-36);
        camino.push({x:borde,y:prev.y});
        camino.push({x:borde,y:puntos[0].y});
      }
      puntos.forEach(q=>camino.push(q));
    });
    svg.innerHTML='<path d="'+lineaRedondeada(camino,20)+'" fill="none" stroke="#cfc6e2" stroke-width="2.5" stroke-linecap="round"/>';
    const w=cont.clientWidth,h=lienzo.offsetHeight;
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    svg.style.width=w+'px';svg.style.height=h+'px';
  }
  recolocar();
  // Abrir la primera etapa por defecto
  const primero=lienzo.querySelector('.paradaPunto');
  if(primero)primero.click();
  window.addEventListener('resize',()=>{if($('roadmapView')&&!$('roadmapView').hidden)recolocar()});
}

// 1) Árbol expansible: el hijo se abre dentro de su padre, en el mismo lienzo.
async function arbolDraw(){
  const cont=$('arbolWrap');if(!cont)return;
  const hijas=hijosDe();
  const raiz=el('div','arbolRaiz');
  const tronco=el('div','arbolTronco');
  tronco.append(el('span','arbolDot'),el('h2',null,model.title));
  raiz.append(tronco);
  if(!hijas.length){
    raiz.append(el('p','arbolVacio','Este tablero no abre otros tableros. Añade una casilla con un tablero hijo desde su menú.'));
    cont.replaceChildren(raiz);return;
  }
  for(const n of hijas){
    const d=await tableroDe(n.subboard);
    const m=d?medirTablero(d):null;
    const rama=el('div','arbolRama');
    const caja=el('div','arbolNodo'+(d?'':' faltante'));
    const head=el('button','arbolHead');head.type='button';
    head.append(el('span','arbolCar','▸'),el('h3',null,n.title));
    if(m){
      const barra=el('span','arbolBar');const relleno=el('i');relleno.style.width=m.pct+'%';barra.append(relleno);
      head.append(el('span','arbolMeta',m.hechas+'/'+m.total),barra,el('span','pill',m.pct+'%'));
      if(m.bloqueadas)head.append(el('span','pill bloq',m.bloqueadas+' b'));
    }else head.append(el('span','pill bloq','no encontrado'));
    head.onclick=()=>caja.classList.toggle('abierto');
    const kids=el('div','arbolHijos');
    if(m){
      for(const hijo of m.nodes.slice(0,12)){
        const fila=el('div','arbolHijo');
        fila.append(el('span',null,hijo.title),el('span','pill '+(hijo.status==='hecho'?'hecho':''),statuses[hijo.status]||hijo.status));
        kids.append(fila);
      }
      if(m.nodes.length>12)kids.append(el('p','arbolMas','+'+(m.nodes.length-12)+' más'));
      const abrir=el('button','smallAction','Abrir este tablero en la app');
      abrir.type='button';abrir.onclick=e=>{e.stopPropagation();irATablero(n.subboard)};
      kids.append(abrir);
    }
    caja.append(head,kids);rama.append(caja);raiz.append(rama);
  }
  cont.replaceChildren(raiz);
}

// 2) Lienzo por zonas: cada tablero hijo es un territorio; la cámara entra y sale.
let zonasZoom=null;
// Avance medio: lo que de verdad ha crecido el conjunto, no solo lo terminado.
function avanceMedio(nodes){
  const ns=nodes||[];
  if(!ns.length)return 0;
  return Math.round(ns.reduce((a,n)=>a+(n.status==='hecho'?100:(Number(n.progress)||0)),0)/ns.length);
}
// Etapas de crecimiento: el avance real decide en qué punto está la planta.
function etapaPlanta(pct){
  if(pct>=91)return{clave:'fruto',nombre:'Con fruto'};
  if(pct>=61)return{clave:'arbol',nombre:'Árbol'};
  if(pct>=31)return{clave:'planta',nombre:'Planta'};
  if(pct>=11)return{clave:'brote',nombre:'Brote'};
  return{clave:'semilla',nombre:'Semilla'};
}
function plantaSVG(clave){
  const svg=svgEl('svg',{viewBox:'0 0 48 48','aria-hidden':'true'});
  const add=(tag,attrs)=>{const e=svgEl(tag,attrs);svg.append(e);return e};
  if(clave==='semilla'){
    add('ellipse',{cx:'24',cy:'34',rx:'13',ry:'4',fill:'#d8ccbb',opacity:'.55'});
    add('ellipse',{cx:'24',cy:'31',rx:'5.5',ry:'4.2',fill:'#a5764a'});
    add('path',{d:'M24 27.5c0-3 2-5 4.5-5.5',stroke:'#8fbf95','stroke-width':'2','fill':'none','stroke-linecap':'round'});
    return svg;
  }
  if(clave==='brote'){
    add('ellipse',{cx:'24',cy:'38',rx:'12',ry:'3.5',fill:'#d8ccbb',opacity:'.5'});
    add('path',{d:'M24 38V25',stroke:'#7aa87f','stroke-width':'2.4','stroke-linecap':'round'});
    add('path',{d:'M24 29c-5 0-8-2.5-8-6.5 4.5 0 8 2.4 8 6.5Z',fill:'#8fbf95'});
    add('path',{d:'M24 33c4.4 0 7-2.2 7-5.8-3.9 0-7 2.1-7 5.8Z',fill:'#a3cba8'});
    return svg;
  }
  if(clave==='planta'){
    add('ellipse',{cx:'24',cy:'40',rx:'12',ry:'3.5',fill:'#d8ccbb',opacity:'.5'});
    add('path',{d:'M24 40V16',stroke:'#7aa87f','stroke-width':'2.6','stroke-linecap':'round'});
    add('path',{d:'M24 30c-6.5 0-10.5-3.2-10.5-8.4 6 0 10.5 3 10.5 8.4Z',fill:'#8fbf95'});
    add('path',{d:'M24 25c5.8 0 9.4-2.9 9.4-7.5-5.4 0-9.4 2.7-9.4 7.5Z',fill:'#a3cba8'});
    add('path',{d:'M24 20c-4.6 0-7.4-2.2-7.4-5.9 4.3 0 7.4 2.1 7.4 5.9Z',fill:'#8fbf95'});
    return svg;
  }
  const copa=clave==='fruto';
  add('ellipse',{cx:'24',cy:'42',rx:'13',ry:'3.5',fill:'#d8ccbb',opacity:'.5'});
  add('path',{d:'M24 42V28',stroke:'#a9855f','stroke-width':'3','stroke-linecap':'round'});
  add('circle',{cx:'24',cy:'20',r:'11',fill:'#8fbf95'});
  add('circle',{cx:'16',cy:'23',r:'6.5',fill:'#a3cba8'});
  add('circle',{cx:'32',cy:'23',r:'6.5',fill:'#7fb488'});
  if(copa){
    add('circle',{cx:'19',cy:'18',r:'2.1',fill:'#d4695f'});
    add('circle',{cx:'27',cy:'22',r:'2.1',fill:'#d4695f'});
    add('circle',{cx:'24',cy:'14',r:'2.1',fill:'#d4695f'});
  }
  return svg;
}

async function zonasDraw(){
  const stage=$('zonasStage'),world=$('zonasWorld'),lines=$('zonasLines');
  if(!stage||!world)return;
  world.replaceChildren(lines);
  const hijas=hijosDe();
  const lista=[];
  if(!hijas.length){
    // Sin tableros hijos: las zonas son los grupos de este tablero por estado.
    const estados=[['idea','Ideas'],['en-curso','En curso'],['bloqueado','Bloqueadas'],['hecho','Hechas']];
    for(const [clave,etiqueta] of estados){
      const grupo=model.nodes.filter(n=>n.status===clave);
      if(!grupo.length)continue;
      const pctGrupo=grupo.length?Math.round(grupo.reduce((a,g)=>a+(g.status==='hecho'?100:(Number(g.progress)||0)),0)/grupo.length):0;
      lista.push({n:{title:etiqueta,subboard:null,grupo},m:{title:etiqueta,total:grupo.length,hechas:grupo.filter(g=>g.status==='hecho').length,bloqueadas:clave==='bloqueado'?grupo.length:0,pct:pctGrupo,medio:pctGrupo,nodes:grupo}});
    }
  }else{
    for(const n of hijas){
      const d=await tableroDe(n.subboard);
      const mm=d?medirTablero(d):null;if(mm)mm.medio=avanceMedio(d.nodes);
      lista.push({n,m:mm});
    }
  }
  const W=320;
  // Columnas según el ancho real del lienzo: así no se sale ninguna zona.
  const disp=stage.clientWidth-60;
  const cols=Math.max(1,Math.min(lista.length,Math.floor((disp+40)/(W+40))));
  const anchoTotal=cols*W+(cols-1)*40;
  const xIni=Math.max(30,(stage.clientWidth-anchoTotal)/2);
  lista.forEach((item,i)=>{
    const x=xIni+(i%cols)*(W+40);
    const z=el('section','zona');
    z.style.cssText='left:'+x+'px;top:200px;width:'+W+'px';
    const h2=el('h2',null,item.n.title);
    const nota=el('small',null,item.n.grupo?item.m.total+' casillas':(item.m?item.m.hechas+'/'+item.m.total+' casillas · '+(item.m.medio!==undefined?item.m.medio:item.m.pct)+'% de avance':'tablero no encontrado'));
    const chips=el('div','chips');
    if(item.m)for(const c of item.m.nodes.slice(0,8)){
      const chip=el('span','chip '+(c.status==='hecho'?'hecho':(c.status==='en-curso'?'curso':'')),c.title);
      if(item.n.grupo){chip.style.cursor='pointer';chip.onclick=e=>{e.stopPropagation();editNode(c)}}
      chips.append(chip);
    }
    const abrir=el('button','zonaAbrir','Abrir →');
    abrir.type='button';
    abrir.title='Abrir '+item.n.title;
    abrir.onclick=e=>{e.stopPropagation();if(item.n.subboard)irATablero(item.n.subboard)};
    const cab=el('div','zonaHead');
    const pctZ=item.m?(item.m.medio!==undefined?item.m.medio:item.m.pct||0):0;
    const etapa=etapaPlanta(pctZ);
    const planta=el('div','zonaPlanta '+etapa.clave);
    planta.append(plantaSVG(etapa.clave));
    planta.title=etapa.nombre+' · '+pctZ+'%';
    cab.append(planta,h2);
    if(item.n.subboard)cab.append(abrir);else z.style.cursor='default';
    const etapaTxt=el('span','zonaEtapa',etapa.nombre);
    z.append(cab,nota,chips);
    z.append(etapaTxt);
    z.onclick=()=>{
      const r=z.getBoundingClientRect(),sr=stage.getBoundingClientRect();
      const esc=Math.min(stage.clientWidth/(r.width+80),stage.clientHeight/(r.height+100),1.8);
      world.style.transform='translate('+(stage.clientWidth/2-(r.left-sr.left+r.width/2)*esc)+'px,'+(stage.clientHeight/2-(r.top-sr.top+r.height/2)*esc)+'px) scale('+esc+')';
      zonasZoom=item.n.subboard||null;
      if($('zonasUp'))$('zonasUp').hidden=false;
      if($('zoomLabel'))$('zoomLabel').textContent='dentro de '+item.n.title;
    };
    world.append(z);
    item.el=z;
  });
  // Reparto por filas con la altura real: ni huecos ni solapes.
  let yFila=200;
  for(let i=0;i<lista.length;i+=cols){
    const fila=lista.slice(i,i+cols);
    const alto=Math.max(...fila.map(it=>it.el.offsetHeight));
    fila.forEach(it=>{it.el.style.top=yFila+'px'});
    yFila+=alto+56;
  }
  world.style.height=(yFila+20)+'px';
  const tronco=el('div','zonasTronco');
  tronco.append(el('span','arbolDot'),el('h1',null,model.title),el('p',null,'de aquí salen las ramas'));
  world.append(tronco);
  // Ramas: un tronco corto y, desde la horquilla, una curva hacia cada zona.
  requestAnimationFrame(()=>{
    const ancho=world.offsetWidth, alto=world.offsetHeight;
    const troncoX=ancho/2, yTronco=150, yHorquilla=182;
    let d='M '+troncoX+' '+yTronco+' L '+troncoX+' '+yHorquilla+' ';
    for(const item of lista){
      const x2=item.el.offsetLeft+item.el.offsetWidth/2, y2=item.el.offsetTop;
      d+='M '+troncoX+' '+yHorquilla+' C '+troncoX+' '+(yHorquilla+(y2-yHorquilla)*0.6)+', '+x2+' '+(y2-40)+', '+x2+' '+y2+' ';
    }
    lines.innerHTML='<path d="'+d+'" fill="none" stroke="#cfc3e8" stroke-width="2" stroke-linecap="round"/>';
    lines.setAttribute('viewBox','0 0 '+ancho+' '+alto);
    lines.style.width=ancho+'px';lines.style.height=alto+'px';
  });
  world.style.transform='';if($('zonasUp'))$('zonasUp').hidden=true;if($('zoomLabel'))$('zoomLabel').textContent='vista general';
}

// 3) Árbol lateral: la jerarquía a la izquierda, el tablero abierto a la derecha.
// ── Mapa de tableros: cada nodo es un tablero, no una lista ────────────────
async function ramasDraw(){
  const cont=$('mapaWrap');if(!cont)return;
  let claves=[];
  try{const r=await fetch('api/boards',{cache:'no-store'});if(r.ok){const d=await r.json();claves=(d.boards||[]).map(b=>b.key)}}catch{}
  if(!claves.length){try{const r=await fetch('boards/index.json',{cache:'no-store'});if(r.ok){const d=await r.json();claves=(d.boards||[]).map(b=>b.key)}}catch{}}
  if(!claves.includes(BOARD_KEY))claves.push(BOARD_KEY);

  const mapa=new Map();
  for(const k of claves){
    const d=k===BOARD_KEY?model:await tableroDe(k);
    if(!d)continue;
    const m=medirTablero(d);m.medio=avanceMedio(d.nodes);
    mapa.set(k,{key:k,title:String(d.title||k),padre:null,m});
  }
  for(const [k,t] of mapa){
    const d=k===BOARD_KEY?model:await tableroDe(k);
    for(const n of (d?.nodes||[]))if(n&&n.subboard&&mapa.has(n.subboard)&&n.subboard!==k)mapa.get(n.subboard).padre=k;
  }
  const visibles=[...mapa.values()].filter(t=>t.key!=='ejemplo'||t.key===BOARD_KEY);
  const hijosDeK=(k)=>visibles.filter(t=>t.padre===k);
  const raices=visibles.filter(t=>!t.padre);

  // En pantallas estrechas el mapa sería ilegible: se dibuja como esquema
  // sangrado, que es la misma jerarquía en vertical.
  if(cont.clientWidth<560){
    const lista=el('div','mapaEsquema');
    const pintar=(t,depth)=>{
      const fila=el('div','mapaFila');
      fila.style.paddingLeft=(depth*16)+'px';
      const etapa=etapaPlanta(t.m.medio);
      const pl=el('span','mapaFilaIcono');
      pl.append(plantaSVG(etapa.clave));
      const txt=el('div','mapaFilaTxt');
      txt.append(el('strong',null,t.title),el('span',null,t.m.total+' casillas · '+t.m.medio+'%'));
      fila.append(pl,txt);
      if(t.key===BOARD_KEY)fila.classList.add('actual');
      fila.onclick=()=>{if(t.key!==BOARD_KEY)irATablero(t.key)};
      lista.append(fila);
      for(const h of hijosDeK(t.key))pintar(h,depth+1);
    };
    (raices.length?raices:visibles).forEach(r=>pintar(r,0));
    cont.replaceChildren(lista);
    return;
  }
  // Disposición de árbol: la raíz arriba y las ramas colgando hacia abajo.
  const W=250,H=70,COL=W+38,ROW=H+76;
  const pos=new Map();
  let cursor=0;
  const medirAncho=(t)=>{
    const hs=hijosDeK(t.key);
    if(!hs.length)return COL;
    return Math.max(COL,hs.reduce((a,h)=>a+medirAncho(h),0));
  };
  const colocar=(t,depth)=>{
    const hs=hijosDeK(t.key);
    const ancho=medirAncho(t);
    const x0=cursor;
    if(!hs.length){
      pos.set(t.key,{x0:x0+ancho/2,y:20+depth*ROW,depth});
      cursor=x0+ancho;
      return;
    }
    for(const h of hs)colocar(h,depth+1);
    const hijosX=hs.map(h=>pos.get(h.key).x0);
    const centro=(Math.min(...hijosX)+Math.max(...hijosX))/2;
    pos.set(t.key,{x0:centro,y:20+depth*ROW,depth});
  };
  if(raices.length)for(const r of raices)colocar(r,0);
  else for(const t of visibles)colocar(t,0);

  const maxDepth=Math.max(...[...pos.values()].map(p=>p.depth));
  const altoTotal=20+(maxDepth+1)*ROW;
  const anchoTotal=Math.max(cursor,COL)+40;

  const lienzo=el('div','mapa');
  lienzo.style.height=altoTotal+'px';
  lienzo.style.width=anchoTotal+'px';
  const svg=svgEl('svg',{class:'mapaLineas'});
  svg.setAttribute('viewBox','0 0 '+anchoTotal+' '+altoTotal);
  svg.style.width=anchoTotal+'px';svg.style.height=altoTotal+'px';
  lienzo.append(svg);

  // Enlaces: una curva por padre-hijo, todas del mismo estilo.
  let d='';
  for(const t of visibles){
    const p=pos.get(t.key);if(!p)continue;
    for(const h of hijosDeK(t.key)){
      const c=pos.get(h.key);if(!c)continue;
      const x1=p.x0,y1=p.y+H,x2=c.x0,y2=c.y;
      const my=(y1+y2)/2;
      d+='M '+x1+' '+y1+' C '+x1+' '+my+', '+x2+' '+my+', '+x2+' '+y2+' ';
    }
  }
  svg.innerHTML='<path d="'+d+'" fill="none" stroke="#cbbce8" stroke-width="2" stroke-linecap="round"/>';

  for(const t of visibles){
    const p=pos.get(t.key);if(!p)continue;
    const etapa=etapaPlanta(t.m.medio);
    const nodo=el('article','mapaNodo '+etapa.clave+(t.key===BOARD_KEY?' actual':''));
    nodo.style.left=Math.round(p.x0-W/2)+'px';
    nodo.style.top=p.y+'px';
    nodo.style.width=W+'px';
    nodo.style.height=H+'px';
    const planta=el('div','mapaPlanta');
    planta.append(plantaSVG(etapa.clave));
    const txt=el('div','mapaTxt');
    txt.append(el('strong',null,t.title));
    txt.append(el('span',null,t.m.total+' casillas · '+t.m.medio+'%'));
    nodo.append(planta,txt);
    nodo.title=t.title+' · '+etapa.nombre;
    nodo.onclick=()=>{if(t.key!==BOARD_KEY)irATablero(t.key)};
    lienzo.append(nodo);
  }
  // Si el mapa no cabe a lo ancho (móvil), se reduce en bloque en vez de cortarse.
  const dispW=cont.clientWidth-28;
  const k=dispW>0&&anchoTotal>dispW?dispW/anchoTotal:1;
  if(k<1){
    const marco=el('div','mapaMarco');
    marco.style.width=Math.round(anchoTotal*k)+'px';
    marco.style.height=Math.round(altoTotal*k)+'px';
    lienzo.style.transformOrigin='top left';
    lienzo.style.transform='scale('+k.toFixed(3)+')';
    marco.append(lienzo);
    cont.replaceChildren(marco);
  }else{
    cont.replaceChildren(lienzo);
  }
}

// ── Vista Kanban ──────────────────────────────────────────────────────────
function kanbanDraw(){
  if(!$('kanbanWrap')||!globalThis.Vistas)return;
  const g=Vistas.agrupar(model.nodes);
  const wrap=$('kanbanWrap');
  const cols=Vistas.ESTADOS.map(estado=>{
    const col=el('section','kanbanCol');
    const head=el('div','kanbanHead');
    head.append(el('span','kanbanDot'),el('h2',null,Vistas.ETIQUETAS[estado]),el('span','kanbanCount',String(g[estado].length)));
    col.append(head);
    const cuerpo=el('div','kanbanBody');
    for(const n of g[estado]){
      const card=el('article','kanbanCard');
      const top=el('div','kanbanCardTop');
      top.append(badge(n.type),el('strong',null,n.title));
      card.append(top);
      const meta=[];
      if(n.owner)meta.push(n.owner);
      if(n.progress!==null&&n.progress!==undefined)meta.push(n.progress+'%');
      if(n.proc)meta.push('proceso');
      if(meta.length)card.append(el('p','kanbanMeta',meta.join(' · ')));
      const mover=el('div','kanbanMove');
      const i=Vistas.ESTADOS.indexOf(estado);
      const prev=el('button','iconbtn','‹');prev.type='button';prev.title=i>0?'Mover a '+Vistas.ETIQUETAS[Vistas.ESTADOS[i-1]]:'Ya es la primera columna';prev.disabled=i===0;
      prev.onclick=e=>{e.stopPropagation();moverEstado(n,Vistas.ESTADOS[i-1])};
      const next=el('button','iconbtn','›');next.type='button';next.title=i<Vistas.ESTADOS.length-1?'Mover a '+Vistas.ETIQUETAS[Vistas.ESTADOS[i+1]]:'Ya es la última columna';next.disabled=i===Vistas.ESTADOS.length-1;
      next.onclick=e=>{e.stopPropagation();moverEstado(n,Vistas.ESTADOS[i+1])};
      mover.append(prev,next);
      card.append(mover);
      card.onclick=()=>editNode(n);
      cuerpo.append(card);
    }
    if(!g[estado].length)cuerpo.append(el('p','kanbanEmpty','Vacío'));
    col.append(cuerpo);
    return col;
  });
  wrap.replaceChildren(...cols);
}
function moverEstado(n,nuevo){
  if(!nuevo)return;
  change(()=>{n.status=nuevo;if(nuevo==='hecho'&&(n.progress===null||n.progress===undefined))n.progress=100;if(nuevo==='idea'&&n.progress===100)n.progress=null});
  toast('«'+n.title+'» → '+statuses[nuevo]);
}

// ── Papelera ──────────────────────────────────────────────────────────────
function aPapeleraUno(id){
  const n=getNode(id);if(!n)return;
  change(()=>{const r=Vistas.aPapelera(model,[id],new Date().toISOString(),'interfaz');model.nodes=r.nodes;model.edges=r.edges;model.trash=r.trash});
  toast('«'+n.title+'» a la papelera. Puedes recuperarla desde ahí.');
}
// Punto rojo: hay algo en la papelera o en las variantes que no se ha revisado.
function marcarPapelera(){
  const btn=$('trashOpen');if(!btn)return;
  let visto='';try{visto=localStorage.getItem('trail-trash-visto:'+BOARD_KEY)||''}catch{}
  const t=Array.isArray(model.trash)?model.trash:[];
  const v=Array.isArray(model.variants)?model.variants:[];
  const nuevos=t.filter(e=>!visto||String(e.deletedAt||'')>visto).length
             +v.filter(e=>!visto||String(e.archivedAt||'')>visto).length;
  let dot=btn.querySelector('.trashDot');
  if(nuevos){
    if(!dot){dot=el('span','trashDot');dot.setAttribute('aria-hidden','false');btn.append(dot)}
    dot.textContent=nuevos>9?'9+':String(nuevos);
    dot.title=nuevos+(nuevos===1?' elemento sin revisar':' elementos sin revisar');
    btn.setAttribute('aria-label',btn.getAttribute('aria-label').replace(/ · \d+ sin revisar$/,'')+' · '+nuevos+' sin revisar');
  }else{
    if(dot)dot.remove();
    btn.setAttribute('aria-label',btn.getAttribute('aria-label').replace(/ · \d+ sin revisar$/,''));
  }
}

function abrirPapelera(){
  const t=Array.isArray(model.trash)?model.trash:[];
  const lista=$('trashList');
  const titulos=new Map();
  for(const n of model.nodes)titulos.set(n.id,n.title);
  for(const e of t)if(e.node)titulos.set(e.node.id,e.node.title);
  const hayVariantes=Array.isArray(model.variants)&&model.variants.length;
  if(!t.length&&!hayVariantes){lista.replaceChildren(el('p','importSummary','La papelera está vacía.'))}
  else if(t.length){
    lista.replaceChildren(...t.slice().reverse().map(ent=>{
      const row=el('div','trashRow');
      const info=el('div','trashInfo');
      const fecha=String(ent.deletedAt||'').slice(0,10);
      const autor=ent.deletedBy?(' · por '+ent.deletedBy):'';
      if(ent.edge&&!ent.node){
        const a=titulos.get(ent.edge.from)||ent.edge.from, b=titulos.get(ent.edge.to)||ent.edge.to;
        info.append(el('strong',null,'Conexión: '+a+' → '+b),el('small',null,'Borrada el '+fecha+autor));
        const btn=el('button','btn','Recuperar');btn.type='button';
        btn.disabled=!titulos.has(ent.edge.from)||!titulos.has(ent.edge.to);
        btn.title=btn.disabled?'Falta una de las dos casillas':'Volver a unir las casillas';
        btn.onclick=()=>{change(()=>{model.edges=model.edges.concat([ent.edge]);model.trash=model.trash.filter(x=>x!==ent)});abrirPapelera();toast('Conexión recuperada.')};
        const del=el('button','btn danger','Borrar del todo');del.type='button';
        del.onclick=()=>{if(!confirm('¿Borrar esta conexión para siempre?'))return;change(()=>{model.trash=model.trash.filter(x=>x!==ent)});abrirPapelera();toast('Conexión eliminada.')};
        row.append(info,btn,del);
        return row;
      }
      info.append(el('strong',null,ent.node.title),el('small',null,'Borrada el '+fecha+autor+(ent.edges&&ent.edges.length?' · '+ent.edges.length+' conexiones':'')));
      const btn=el('button','btn','Recuperar');btn.type='button';
      btn.onclick=()=>{const r=Vistas.restaurar(model,ent.node.id);if(!r)return;change(()=>{model.nodes=r.nodes;model.edges=r.edges;model.trash=r.trash});toast('Recuperada «'+ent.node.title+'»'+(r.recuperadas?' con '+r.recuperadas+' conexiones':''))};
      const varBtn=el('button','btn','Como variante');varBtn.type='button';
      varBtn.title='Sacarla de la papelera y guardarla como camino aparcado, con sus conexiones';
      varBtn.onclick=()=>{
        const r=Vistas.aVariantes(model,ent.node.id,new Date().toISOString());
        if(!r)return;
        change(()=>{model.trash=r.trash;model.variants=r.variants});
        abrirPapelera();
        toast('«'+ent.node.title+'» queda como variante: no cuenta, pero no se pierde.');
      };
      const del=el('button','btn danger','Borrar del todo');del.type='button';
      del.onclick=()=>{if(!confirm('¿Borrar «'+ent.node.title+'» para siempre?'))return;change(()=>{model.trash=model.trash.filter(x=>x.node!==ent.node)});abrirPapelera();toast('Borrada del todo.')};
      row.append(info,btn,varBtn,del);
      return row;
    }));
  }
  // Caminos aparcados: fuera del tablero, con sus conexiones intactas.
  const vs=Array.isArray(model.variants)?model.variants:[];
  if(vs.length){
    lista.append(el('p','trashSection','Variantes · '+vs.length+' camino'+(vs.length===1?'':'s')+' aparcado'+(vs.length===1?'':'s')));
    for(const v of vs.slice().reverse()){
      const n=v.node||v;
      const row=el('div','trashRow variante');
      const info=el('div','trashInfo');
      info.append(el('strong',null,n.title),el('small',null,'Aparcada el '+String(v.archivedAt||v.deletedAt||'').slice(0,10)+(v.edges&&v.edges.length?' · '+v.edges.length+' conexiones guardadas':'')));
      const b=el('button','btn','Devolver al tablero');b.type='button';
      b.onclick=()=>{const r=Vistas.restaurarVariante(model,n.id);if(!r)return;change(()=>{model.nodes=r.nodes;model.edges=r.edges;model.variants=r.variants});abrirPapelera();toast('«'+n.title+'» vuelve al tablero'+(r.recuperadas?' con '+r.recuperadas+' conexiones':''))};
      row.append(info,b);
      lista.append(row);
    }
  }
  // Al abrirla, queda revisada: se apaga el punto rojo.
  try{localStorage.setItem('trail-trash-visto:'+BOARD_KEY,new Date().toISOString())}catch{}
  marcarPapelera();
  $('trashDialog').showModal();
}

function render(){marcarPapelera();const bm=$('boardMeta');if(bm)bm.hidden=model.mode!=='course';document.title=PRODUCT.name+' · '+model.title;$('boardTitle').textContent=model.title;const ct=$('crumbTitle');if(ct)ct.textContent=model.title;$('counts').replaceChildren(el('span',null,plural(model.nodes.length,'casilla','casillas')),el('span','sepDot'),el('span',null,plural(model.edges.length,'conexión','conexiones')));cards.clear();$('cards').replaceChildren(...model.nodes.map(renderCard));drawWires();indexDraw();analysisDraw();drawView(view);$('empty').hidden=model.nodes.length>0;if(projectionId)paintProjection();$('undo').disabled=!past.length;$('redo').disabled=!future.length;$('connectTool').disabled=model.nodes.length<2;cameraDraw()}
function closeSide(){$('side').classList.remove('open');$('shade').classList.remove('open');$('openSide').setAttribute('aria-expanded','false')}
$('openSide').onclick=()=>{$('side').classList.add('open');$('shade').classList.add('open');$('openSide').setAttribute('aria-expanded','true')};$('closeSide').onclick=closeSide;$('shade').onclick=closeSide;
// ── Panel lateral plegable (escritorio) ──
// En pantallas anchas el panel ocupa sitio fijo; este botón lo esconde para
// dejar todo el ancho al lienzo. El estado se recuerda en este navegador.
const SIDE_KEY='trail-side-collapsed';
function applySideCollapsed(collapsed){const app=document.querySelector('.app');if(app)app.classList.toggle('side-collapsed',collapsed);const b=$('sideToggle');if(!b)return;const label=collapsed?'Mostrar el panel lateral':'Ocultar el panel lateral';b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-expanded',String(!collapsed))}
let sideCollapsed=false;try{sideCollapsed=localStorage.getItem(SIDE_KEY)==='1'}catch{}
applySideCollapsed(sideCollapsed);
$('sideToggle').onclick=()=>{sideCollapsed=!sideCollapsed;try{localStorage.setItem(SIDE_KEY,sideCollapsed?'1':'0')}catch{}applySideCollapsed(sideCollapsed);if(view==='board')drawWires()};

// ── Ver u ocultar los subpasos en las casillas ──
// La lista completa vive en la ventana de la casilla; en la pizarra es opcional
// para no cargar el lienzo. El estado se recuerda por tablero.
function applyStepsToggle(){
  const b=$('stepsToggle');
  if(!b)return;
  const label=showSteps?'Ocultar los subpasos de las casillas':'Ver los subpasos de las casillas';
  b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(showSteps));
  b.classList.toggle('active',showSteps);
}
function toggleSteps(){
  showSteps=!showSteps;
  try{localStorage.setItem(STEPS_KEY,showSteps?'1':'0')}catch{}
  applyStepsToggle();
  render();
  toast(showSteps?'Subpasos visibles en las casillas':'Subpasos ocultos: siguen en la ventana de cada casilla');
}
applyStepsToggle();
for(const type of Object.keys(types)){const b=el('button','item');b.append(badge(type),el('span','name',types[type]));const plus=el('span','plus');plus.append(icon('plus'));b.append(plus);b.onclick=()=>newNode(type);$('types').append(b)}
function localPoint(clientX,clientY){const r=$('board').getBoundingClientRect();return {x:(clientX-r.left-camera.x)/camera.z,y:(clientY-r.top-camera.y)/camera.z}}
function center(){const r=document.querySelector('.workspace').getBoundingClientRect(),head=document.querySelector('.workspaceHead').offsetHeight;return {x:r.width/2,y:(r.height-head)/2}}
function newPosition(){
 const c=center(),base={x:(c.x-camera.x)/camera.z-W/2,y:(c.y-camera.y)/camera.z-H/2};
 const free=p=>model.nodes.every(n=>{const s=nodeSize(n);return p.x+s.w+12<=n.x||n.x+s.w+12<=p.x||p.y+s.h+12<=n.y||n.y+s.h+12<=p.y});
 if(free(base))return base;
 const directions=c.x>c.y?[[1,0],[0,1],[-1,0],[0,-1]]:[[0,1],[0,-1],[1,0],[-1,0]];
 let fallback=null;
 for(let r=1;r<=model.nodes.length+1;r++){
  for(const [dx,dy] of directions){const p={x:base.x+dx*r*(W+55),y:base.y+dy*r*(H+40)};
   if(!free(p))continue;
   if(!fallback)fallback=p;
   const left=p.x*camera.z+camera.x,top=p.y*camera.z+camera.y;
   if(left>=12&&top>=12&&left+W*camera.z<=c.x*2-12&&top+H*camera.z<=c.y*2-58)return p;
  }
  if(fallback)return fallback;
 }
 return base
}
function hasOffscreenNode(){const r=board.getBoundingClientRect();return model.nodes.some(n=>{const s=nodeSize(n);
 const x=n.x*camera.z+camera.x,y=n.y*camera.z+camera.y;
 return x+s.w*camera.z<20||x>r.width-20||y+s.h*camera.z<16||y>r.height-48
})}
// Al abrir: si para verlo todo hay que alejarse hasta que el texto no se lee,
// se prefiere una escala legible centrada en el próximo paso del análisis.
function readableFit(){
  const z=fitAll();
  if(z>=.55||!model.nodes.length)return z;
  let anchorId=null;
  try{const a=analyzeRoute(model);anchorId=a&&a.nextStep?a.nextStep.id:null}catch{}
  const n=(anchorId&&getNode(anchorId))||model.nodes.reduce((x,y)=>(x.x<y.x||(x.x===y.x&&x.y<y.y))?x:y);
  const r=$('board').getBoundingClientRect(),s=nodeSize(n);
  camera.z=.55;
  camera.x=r.width/2-(n.x+s.w/2)*camera.z;
  camera.y=r.height/2-(n.y+s.h/2)*camera.z;
  cameraDraw();save();
  return z;
}
function centerOn(n){const c=center(),s=nodeSize(n);camera.x=c.x-(n.x+s.w/2)*camera.z;camera.y=c.y-(n.y+s.h/2)*camera.z;cameraDraw();save()}
function fitAll(){const r=$('board').getBoundingClientRect();if(!r.width)return camera.z;if(!model.nodes.length){camera={x:0,y:0,z:1}}else{const boxes=model.nodes.map(n=>{const s=nodeSize(n);return {x:n.x,y:n.y,w:s.w,h:s.h}}),left=Math.min(...boxes.map(b=>b.x)),top=Math.min(...boxes.map(b=>b.y)),right=Math.max(...boxes.map(b=>b.x+b.w)),bottom=Math.max(...boxes.map(b=>b.y+b.h)),width=right-left,height=bottom-top;camera.z=Math.min(1.2,Math.max(.08,Math.min((r.width-64)/width,(r.height-110)/height)));camera.x=r.width/2-(left+width/2)*camera.z;camera.y=(r.height-35)/2-(top+height/2)*camera.z}cameraDraw();save();return camera.z}
// ── Organizar el espacio: columnas por dependencias, casillas del mismo tamaño ──
// La columna 0 son las casillas que no dependen de nada; cada columna siguiente
// agrupa a quienes dependen de la anterior, así el recorrido se lee de izquierda
// a derecha. Un nivel con muchas casillas se parte en sub-columnas del mismo
// alto para que el bloque no acabe siendo una torre de veinte pisos: el número
// de filas se elige según la forma del área visible. Dentro de cada columna se
// conserva el orden vertical que ya tenía, para que repetir la acción no
// descoloque nada que ya estuviera colocado a mano.
const GAPX=96,GAPY=44;
// Filas por columna que dejan un bloque parecido a la forma de la pantalla.
function rowsForViewport(count){
  const r=$('board').getBoundingClientRect();
  const ratio=(r.width>0?r.width:900)/(r.height>0?r.height:600);
  let best=Math.min(count,4),bestScore=Infinity;
  const max=Math.max(2,Math.min(count,12));
  for(let rows=2;rows<=max;rows++){
    const cols=Math.ceil(count/rows);
    const w=cols*(W+GAPX)-GAPX,h=rows*(H+GAPY)-GAPY;
    const score=Math.abs(Math.log((w/h)/ratio));
    if(score<bestScore){bestScore=score;best=rows}
  }
  return best;
}
function organize(){
  if(!model.nodes.length){toast('No hay casillas que organizar.');return}
  if(model.nodes.length===1){change(()=>{delete model.nodes[0].w;delete model.nodes[0].h});fitAll();toast('Casilla centrada.');return}
  if(typeof layoutLevels!=='function'){toast('Falta analyze.js: no se puede calcular el orden.');return}
  const levels=layoutLevels(model);
  const byId=new Map(model.nodes.map(n=>[n.id,n]));
  const rows=rowsForViewport(model.nodes.length);
  // Cada nivel, en columnas de `rows` casillas como máximo.
  const cols=[];
  for(const ids of levels.columns){
    const list=ids.map(id=>byId.get(id)).filter(Boolean)
      .sort((a,b)=>(a.y-b.y)||(a.x-b.x)||String(a.id).localeCompare(String(b.id)));
    for(let i=0;i<list.length;i+=rows)cols.push(list.slice(i,i+rows));
  }
  const tallest=Math.max(...cols.map(c=>c.length),1);
  change(()=>{
    for(const n of model.nodes){delete n.w;delete n.h}
    const innerH=tallest*H+(tallest-1)*GAPY;
    cols.forEach((list,ci)=>{
      const colH=list.length*H+(list.length-1)*GAPY;
      let y=Math.round((innerH-colH)/2);
      for(const n of list){n.x=ci*(W+GAPX);n.y=y;y+=H+GAPY}
    });
  });
  // Si para verlo todo habría que alejarse hasta hacer ilegible el texto, se
  // prefiere una escala legible y dejar que se desplace: primero lo que se lee.
  const z=fitAll();
  if(z<.55){camera.z=.55;camera.x=56;camera.y=56;cameraDraw();save()}
  toast('Espacio organizado: '+cols.length+' columnas de '+tallest+' casillas como máximo');
}
function zoomTo(z,x,y){const old=camera.z;z=Math.max(.08,Math.min(2,z));camera.x=x-(x-camera.x)*z/old;camera.y=y-(y-camera.y)*z/old;camera.z=z;cameraDraw();save()}
function centerZoom(z){const p=center();zoomTo(z,p.x,p.y)}
function setMode(m,id=null){mode=m;source=id;$('board').classList.toggle('hand',m==='hand');$('board').classList.toggle('connecting',m==='connect');for(const [b,value] of [['selectTool','select'],['handTool','hand'],['connectTool','connect']]){$(b).classList.toggle('active',m===value);$(b).setAttribute('aria-pressed',String(m===value))}$('hint').hidden=m!=='connect';$('hintText').textContent=id?'Toca la casilla de destino.':'Toca la casilla de origen.';for(const [i,c] of cards)c.classList.toggle('source',i===source);$('draftWire').setAttribute('visibility','hidden')}
function linkNode(id){if(!source){setMode('connect',id);return}if(id===source){toast('Elige otra casilla como destino.');return}if(model.edges.some(e=>e.from===source&&e.to===id)){toast('Esta conexión ya existe.');return}const from=source;setMode('select');change(()=>model.edges.push({id:uid(),from,to:id,label:''}));toast('Conexión creada')}
function switchView(v){
  // Alias y red de seguridad: una vista que no existe dejaba la pantalla vacía.
  const ALIAS={mapa:'ramas',tableros:'ramas',hoy:'hoy'};
  v=ALIAS[v]||v;
  const VALIDAS=['board','hoy','table','kanban','curso','cursos','roadmap','arbol','zonas','ramas','guide','processes'];
  if(!VALIDAS.includes(v))v='hoy';
  view=v;setMode('select');closeNodeMenu();
  $('canvasArea').hidden=v!=='board';
  $('tableView').hidden=v!=='table';
  $('guideView').hidden=v!=='guide';
  if($('todayView'))$('todayView').hidden=v!=='hoy';
  if($('kanbanView'))$('kanbanView').hidden=v!=='kanban';
  if($('courseView'))$('courseView').hidden=!(v==='curso'||v==='cursos');
  if($('roadmapView'))$('roadmapView').hidden=v!=='roadmap';
  if($('arbolView'))$('arbolView').hidden=v!=='arbol';
  if($('zonasView'))$('zonasView').hidden=v!=='zonas';
  if($('mapaView'))$('mapaView').hidden=v!=='ramas';
  if($('processView'))$('processView').hidden=v!=='processes';
  for(const [b,t] of [['viewToday','hoy'],['viewBoard','board'],['viewTable','table'],['viewKanban','kanban'],['viewCurso','curso'],['viewRoadmap','roadmap'],['viewArbol','arbol'],['viewZonas','zonas'],['viewRamas','ramas'],['guiaBtn','guide'],['viewProcesses','processes']]){
    const btn=$(b);if(!btn)continue;btn.classList.toggle('active',t===v);btn.setAttribute('aria-pressed',String(t===v));
  }
  const enMenu=['table','kanban','curso','cursos','roadmap','arbol','zonas','ramas','guide','processes'].includes(v);
  if($('viewsBtn')){
    $('viewsBtn').classList.toggle('active',enMenu);
    const nombre={table:'Tabla',kanban:'Kanban',curso:'Curso',cursos:'Cursos',roadmap:'Roadmap',arbol:'Árbol',zonas:'Zonas',ramas:'Mapa',guide:'Guía',processes:'Procesos'}[v];
    const et=$('viewsBtn').querySelector('.viewsNombre');
    if(et)et.textContent=nombre||'Vistas';
  }
  drawView(v);
}
function drawView(v){
  if(v==='table')tableDraw();
  else if(v==='guide')guideDraw();
  else if(v==='hoy')todayDraw();
  else if(v==='kanban')kanbanDraw();
  else if(v==='curso')courseDraw();
  else if(v==='cursos')cursoCatalogo($('courseWrap'),false);
  else if(v==='roadmap')roadmapDraw();
  else if(v==='arbol')arbolDraw();
  else if(v==='zonas')zonasDraw();
  else if(v==='ramas')ramasDraw();
  else if(v==='processes'){ (async()=>{ const cont=$('processList'); if(!cont)return;
    if(!processesLoaded)cont.replaceChildren(el('p','analysisEmpty','Cargando procesos…'));
    try{ processDraw(await loadProcesses()); }
    catch{ cont.replaceChildren(el('p','analysisEmpty','No se pudieron cargar los procesos. Comprueba que exista processes/index.json.')); }
  })(); }
  else cameraDraw();
}
function addLinkRow(value=''){const row=el('div','linkEntry'),input=el('input');input.type='text';input.inputMode='url';input.autocapitalize='none';input.spellcheck=false;input.placeholder='https://github.com/…';input.value=value;input.setAttribute('aria-label','URL del repositorio o recurso');const b=el('button','iconbtn');b.type='button';b.title='Quitar enlace';b.setAttribute('aria-label',b.title);b.append(icon('close'));b.onclick=()=>{row.remove();if(!$('linkRows').childElementCount)addLinkRow()};row.append(input,b);$('linkRows').append(row);return input}
function fillEditor(n){closeSide();$('nodeName').value=n.title;$('nodeNotes').value=n.notes;$('nodeType').value=n.type;$('nodeStatus').value=n.status||'idea';$('nodeProgress').value=(n.progress===null||n.progress===undefined)?'':n.progress;$('nodeOwner').value=n.owner;$('linkRows').replaceChildren();(n.links.length?n.links:['']).forEach(l=>addLinkRow(l));$('nodeError').hidden=true;$('deleteNode').hidden=!editing;$('nodeRelation').hidden=!editing||model.nodes.length<2;$('relationList').replaceChildren();if(editing){for(const e of model.edges.filter(e=>e.from===editing||e.to===editing)){const outward=e.from===editing;const other=getNode(outward?e.to:e.from);const b=el('button','smallAction',(outward?'→ ':'← ')+other.title+(e.label?' · '+e.label:''));b.type='button';b.onclick=()=>{if(commitDraft()){openEdge(e.id)}};$('relationList').append(b)}}$('saveNode').textContent=editing?'Guardar cambios':'Crear casilla';$('editTitle').textContent=editing?'Editar casilla':'Nueva casilla';$('openFocusFromEditor').hidden=!editing;$('editor').showModal();$('editor').querySelector('.fields').scrollTop=0;$('nodeName').focus()}
function newNode(type='idea',pos=null){setMode('select');editing=null;pendingPosition=pos||newPosition();fillEditor({title:'',notes:'',owner:'',type,status:'idea',progress:null,links:[]})}
function editNode(n){editing=n.id;pendingPosition=null;fillEditor(n)}
function nodeError(msg,control){$('nodeError').hidden=false;$('nodeError').textContent=msg;control.focus();return null}
function commitDraft(){const title=$('nodeName').value.trim();if(!title)return nodeError('Escribe un título para la casilla.',$('nodeName'));const links=[];for(const input of $('linkRows').querySelectorAll('input')){const url=safeURL(input.value);if(url===null)return nodeError('Escribe un enlace web válido que empiece por https:// o http://.',input);if(url&&!links.includes(url))links.push(url)}
 const pv=$('nodeProgress').value.trim();const progress=pv===''?null:Math.min(100,Math.max(0,Number(pv)||0));if(pv!==''&&(isNaN(Number(pv))||Number(pv)<0||Number(pv)>100))return nodeError('El avance es un número entre 0 y 100, o vacío.', $('nodeProgress'));
 const data={title,notes:$('nodeNotes').value.trim(),owner:$('nodeOwner').value.trim(),type:$('nodeType').value,status:$('nodeStatus').value,progress,links};const existing=editing?getNode(editing):null,n=existing||{id:uid(),created:hoyISO(),...pendingPosition};change(()=>{Object.assign(n,data);if(!existing)model.nodes.push(n)});$('editor').close();if(!existing&&view==='board'){const r=$('board').getBoundingClientRect(),left=n.x*camera.z+camera.x,top=n.y*camera.z+camera.y;if(left<12||top<8||left+W*camera.z>r.width-12||top+H*camera.z>r.height-45)centerOn(n)}return n}
$('nodeForm').onsubmit=e=>{e.preventDefault();commitDraft()};$('openFocusFromEditor').onclick=()=>{const n=commitDraft();if(n)openFocus(n.id)};$('deleteNode').onclick=()=>{const id=editing;$('editor').close();setMode('select');aPapeleraUno(id)};
$('addLink').onclick=()=>addLinkRow().focus();$('linkFromEditor').onclick=()=>{const n=commitDraft();if(n){switchView('board');fitAll();setMode('connect',n.id)}};
function edgeError(msg){const p=$('edgeError');p.hidden=!msg;p.textContent=msg||'';return !msg}
function fillEdgeSelects(){const pairs=[[$('edgeFrom'),''],[$('edgeTo'),'']];for(const [sel] of pairs){const current=sel.value;sel.replaceChildren(...model.nodes.map(n=>{const o=document.createElement('option');o.value=n.id;o.textContent=n.title;return o}));if(current&&model.nodes.some(n=>n.id===current))sel.value=current}}
function syncEdgeType(label){const sel=$('edgeTypeSelect');if(!sel)return;const known=[...sel.options].map(o=>o.value);sel.value=known.includes(label)?label:''}
function openEdge(id){const e=model.edges.find(e=>e.id===id);if(!e)return;editEdgeId=id;fillEdgeSelects();$('edgeFrom').value=e.from;$('edgeTo').value=e.to;$('edgeLabel').value=e.label;syncEdgeType(e.label);edgeError('');$('edgeDialog').showModal();$('edgeLabel').focus({preventScroll:true})}
$('edgeTypeSelect').onchange=()=>{const v=$('edgeTypeSelect').value;if(v)$('edgeLabel').value=v};
$('swapEdge').onclick=()=>{const a=$('edgeFrom').value;$('edgeFrom').value=$('edgeTo').value;$('edgeTo').value=a;edgeError('')};
$('edgeForm').onsubmit=e=>{e.preventDefault();const from=$('edgeFrom').value,to=$('edgeTo').value;
 if(from===to)return edgeError('El origen y el destino tienen que ser casillas distintas.');
 if(model.edges.some(x=>x.id!==editEdgeId&&x.from===from&&x.to===to))return edgeError('Esa conexión ya existe.');
 edgeError('');change(()=>{const ed=model.edges.find(x=>x.id===editEdgeId);ed.from=from;ed.to=to;ed.label=$('edgeLabel').value.trim()});$('edgeDialog').close();toast('Conexión actualizada')};
$('deleteEdge').onclick=()=>{change(()=>{model.edges=model.edges.filter(e=>e.id!==editEdgeId)});$('edgeDialog').close();toast('Conexión eliminada.')};
$('rename').onclick=()=>{$('guideName').value=model.title;$('nameDialog').showModal();$('guideName').select()};$('nameForm').onsubmit=e=>{e.preventDefault();const title=$('guideName').value.trim();if(!title){$('guideName').focus();return}change(()=>{model.title=title});$('nameDialog').close()};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());$('help').onclick=()=>{closeSide();$('helpDialog').showModal()};
const board=$('board');
const pointers=new Map();
let pressTimer=null;
function clearPress(){clearTimeout(pressTimer);pressTimer=null}
function previewWire(clientX,clientY){const n=getNode(source);if(!n)return;const p=localPoint(clientX,clientY),dir=p.x>n.x+W/2?1:-1;const size=nodeSize(n);const sx=n.x+(dir>0?size.w:0),sy=n.y+size.h/2;const bend=Math.max(36,Math.abs(p.x-sx)*.45);$('draftWire').setAttribute('d','M '+sx+' '+sy+' C '+(sx+dir*bend)+' '+sy+' '+(p.x-dir*bend)+' '+p.y+' '+p.x+' '+p.y);$('draftWire').removeAttribute('hidden');$('draftWire').removeAttribute('visibility');$('draftWire').style.pointerEvents='none'}
board.addEventListener('pointerdown',e=>{
 closeNodeMenu();clearPress();
 if(e.button!==0&&e.button!==1||e.target.closest('a'))return;
 const menuBtn=e.target.closest('.cardMenu');
 if(menuBtn&&e.button===0){e.preventDefault();e.stopPropagation();const r=menuBtn.getBoundingClientRect();openNodeMenu(menuBtn.dataset.menu,r.left,r.bottom+6);return}
 const focusBtn=e.target.closest('.cardFocus');
 if(focusBtn&&e.button===0){e.preventDefault();e.stopPropagation();openFocus(focusBtn.dataset.focus);return}
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){const [a,b]=[...pointers.values()],r=board.getBoundingClientRect(),cx=(a.x+b.x)/2-r.left,cy=(a.y+b.y)/2-r.top;
 if(gesture&&(gesture.kind==='card'||gesture.kind==='resize')&&gesture.moved){remember(gesture.before);render()}
 clearPress();
 gesture={kind:'pinch',distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),z:camera.z,wx:(cx-camera.x)/camera.z,wy:(cy-camera.y)/camera.z};board.setPointerCapture(e.pointerId);return}
 if(pointers.size>2||gesture)return;const card=e.target.closest('.card'),port=e.target.closest('.port'),edge=e.target.closest('[data-edge]'),grip=e.target.closest('.resizeGrip');
 const pan=e.button===1||mode==='hand';const kind=pan?'pan':(grip&&card&&mode!=='connect')?'resize':port?'port':card?(mode==='connect'?'target':'card'):edge?'edge':'pan';
 const n=card?getNode(card.dataset.id):null;const size=n?nodeSize(n):null;
 gesture={kind,id:e.pointerId,startX:e.clientX,startY:e.clientY,cx:camera.x,cy:camera.y,n,from:source,edge:edge?.dataset.edge,nx:n?.x,ny:n?.y,nw:size?.w,nh:size?.h,before:(kind==='card'||kind==='resize')?snapshot():null,moved:false,pressFired:false};
 if(kind==='card'&&n){pressTimer=setTimeout(()=>{if(gesture&&gesture.id===e.pointerId&&!gesture.moved&&!gesture.pressFired){gesture.pressFired=true;try{navigator.vibrate?.(12)}catch{};openNodeMenu(n.id,e.clientX,e.clientY)}},460)}
 if(kind==='port'&&model.nodes.length>=2&&!source)setMode('connect',n.id);
 board.setPointerCapture(e.pointerId);e.preventDefault();
});
board.addEventListener('pointermove',e=>{
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 const g=gesture;if(!g){if(mode==='connect'&&source&&e.pointerType==='mouse')previewWire(e.clientX,e.clientY);return}
 if(g.kind==='pinch'){if(pointers.size!==2)return;const [a,b]=[...pointers.values()],r=board.getBoundingClientRect();camera.z=Math.max(.08,Math.min(2,g.z*Math.hypot(a.x-b.x,a.y-b.y)/g.distance));camera.x=(a.x+b.x)/2-r.left-g.wx*camera.z;camera.y=(a.y+b.y)/2-r.top-g.wy*camera.z;cameraDraw();return}
 if(g.id!==e.pointerId)return;const dx=e.clientX-g.startX,dy=e.clientY-g.startY;
 if(!g.moved&&Math.hypot(dx,dy)<4)return;g.moved=true;clearPress();
 if(g.kind==='card'){g.n.x=Math.round(g.nx+dx/camera.z);g.n.y=Math.round(g.ny+dy/camera.z);cards.get(g.n.id).style.transform='translate('+g.n.x+'px,'+g.n.y+'px)';drawWires()}
 else if(g.kind==='resize'&&g.n){g.n.w=Math.round(Math.max(MINW,Math.min(MAXW,g.nw+dx/camera.z)));g.n.h=Math.round(Math.max(MINH,Math.min(MAXH,g.nh+dy/camera.z)));const c=cards.get(g.n.id);if(c){c.style.width=g.n.w+'px';c.style.height=g.n.h+'px'}drawWires()}
 else if(g.kind==='pan'){camera.x=g.cx+dx;camera.y=g.cy+dy;cameraDraw();board.classList.add('moving')}
 else if(g.kind==='port'&&source)previewWire(e.clientX,e.clientY)
});
function finishPointer(e,cancel=false){pointers.delete(e.pointerId);clearPress();const g=gesture;if(!g)return;
 if(g.kind==='pinch'){if(pointers.size<2){gesture=null;save()}return}if(g.id!==e.pointerId)return;gesture=null;board.classList.remove('moving');
 if((g.kind==='card'||g.kind==='resize')&&g.moved){remember(g.before);render();return}
 if(g.kind==='pan'&&g.moved){save();return}
 if(cancel)return;
 if(g.kind==='card'&&!g.moved&&!g.pressFired)editNode(g.n);
 if(g.kind==='edge'&&!g.moved)openEdge(g.edge);
 if(g.kind==='target'&&!g.moved)linkNode(g.n.id);
 if(g.kind==='port'){
 if(model.nodes.length<2){toast('Añade una segunda casilla para conectarlas.');return}
 if(g.moved){const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.card');if(target&&target.dataset.id!==source)linkNode(target.dataset.id)}
 else if(g.from&&g.n.id!==g.from)linkNode(g.n.id);
 }
}
board.addEventListener('pointerup',e=>finishPointer(e));board.addEventListener('pointercancel',e=>finishPointer(e,true));
board.addEventListener('contextmenu',e=>{const card=e.target.closest('.card');if(!card||mode!=='select')return;e.preventDefault();closeNodeMenu();openNodeMenu(card.dataset.id,e.clientX,e.clientY)});
addEventListener('pointerdown',e=>{if(!e.target.closest('.nodeMenu')&&!e.target.closest('.cardMenu'))closeNodeMenu()},{capture:true});
addEventListener('keydown',e=>{if(e.key==='Escape')closeNodeMenu()});
addEventListener('resize',()=>{if(view==='board')drawWires()});
// ── Recoger cambios hechos fuera de esta pestaña ──
// Cada pocos segundos se pregunta por la versión del servidor. Si cambió y no
// hay ediciones pendientes, se adopta sin molestar; si las hay, se avisa.
async function refrescarDesdeServidor(){
  if(!server.on||document.hidden||server.busy)return;
  try{
    const r=await apiGet();
    if(!r||r.etag===server.etag)return;
    if(saveTimer||server.conflict){server.conflict=true;syncLabel();return}
    model=r.model;server.etag=r.etag;server.conflict=false;
    try{localStorage.setItem(LS_KEY,JSON.stringify(model))}catch{}
    render();syncLabel();toast('Tablero actualizado desde el servidor');
  }catch{}
}
setInterval(refrescarDesdeServidor,5000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refrescarDesdeServidor()});
// ── Captura en una línea: escribir, Enter y ya está ──
if($('quickForm'))$('quickForm').onsubmit=e=>{
  e.preventDefault();
  const input=$('quickAdd'),title=input.value.trim();
  if(!title){input.focus();return}
  const n={id:uid(),created:hoyISO(),type:'task',status:'idea',progress:null,title,notes:'',owner:'',links:[],...newPosition()};
  change(()=>model.nodes.push(n));
  input.value='';input.focus();
  toast('Casilla añadida: '+title);
};
// ── Atajos: n nueva, / buscar, 1-6 vistas, p papelera ──
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const t=e.target;const escribiendo=t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable);
  if(escribiendo||document.querySelector('dialog[open]'))return;
  const k=e.key.toLowerCase();
  if(k==='n'){e.preventDefault();newNode()}
  else if(k==='/'){e.preventDefault();const b=$('searchBtn');if(b)b.click()}
  else if(k==='p'&&e.shiftKey){e.preventDefault();abrirPapelera()}
  else if(k==='?'){e.preventDefault();toast('n nueva · / buscar · 1 hoy · 2 pizarra · 3 tabla · 4 kanban · 5 guía · 6 procesos · Mayús+P papelera')}
  else if('123456'.includes(e.key)){const v=['hoy','board','table','kanban','guide','processes'][Number(e.key)-1];if(v)switchView(v)}
});
board.addEventListener('dblclick',e=>{if(mode==='select'&&!e.target.closest('.card,[data-edge]')){const p=localPoint(e.clientX,e.clientY);newNode('idea',{x:p.x-W/2,y:p.y-H/2})}});
board.addEventListener('wheel',e=>{e.preventDefault();const r=board.getBoundingClientRect();if(e.ctrlKey||e.metaKey){zoomTo(camera.z*Math.exp(-e.deltaY*.008),e.clientX-r.left,e.clientY-r.top)}else{const factor=e.deltaMode===1?16:1;camera.x-=(e.shiftKey?e.deltaY:e.deltaX)*factor;camera.y-=(e.shiftKey?0:e.deltaY)*factor;cameraDraw();save()}},{passive:false});
board.addEventListener('click',e=>{if(e.detail!==0)return;const p=e.target.closest('.port');if(p&&model.nodes.length>=2)linkNode(p.closest('.card').dataset.id)});
board.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.card')){e.preventDefault();const n=getNode(e.target.dataset.id);if(mode==='connect')linkNode(n.id);else editNode(n)}});
$('selectTool').onclick=()=>setMode('select');$('handTool').onclick=()=>setMode('hand');$('connectTool').onclick=()=>{if(mode!=='connect'&&hasOffscreenNode())fitAll();setMode(mode==='connect'?'select':'connect')};$('cancelConnect').onclick=()=>setMode('select');
$('first').onclick=$('mobileAdd').onclick=$('addRow').onclick=()=>newNode();$('viewBoard').onclick=()=>switchView('board');
if($('viewCurso'))$('viewCurso').onclick=()=>switchView('curso');
if($('viewRoadmap'))$('viewRoadmap').onclick=()=>switchView('roadmap');
// El menú no puede vivir dentro de `.seg` (tiene scroll propio y lo recortaría):
// se mueve junto a la barra, en el contenedor de la cabecera.
if($('viewsMenu')&&$('viewsBtn')){
  const wrap=document.querySelector('.viewsWrap'),segSearch=document.querySelector('.segSearch');
  if(wrap&&segSearch&&wrap.parentElement.classList.contains('seg'))segSearch.append(wrap);
}
// Menú de vistas
if($('viewsBtn')){
  $('viewsBtn').onclick=e=>{e.stopPropagation();const abierto=!$('viewsMenu').hidden;$('viewsMenu').hidden=abierto;$('viewsBtn').setAttribute('aria-expanded',String(!abierto))};
  document.addEventListener('click',e=>{if(!e.target.closest('.viewsWrap')){$('viewsMenu').hidden=true;$('viewsBtn').setAttribute('aria-expanded','false')}});
  $('viewsMenu').addEventListener('click',()=>{$('viewsMenu').hidden=true;$('viewsBtn').setAttribute('aria-expanded','false')});
}
// Tema claro / oscuro
function aplicarTema(t){
  document.documentElement.dataset.theme=t;
  try{localStorage.setItem('trail-theme',t)}catch{}
  const b=$('themeBtn');
  if(b){b.dataset.i=t==='dark'?'sun':'moon';b.replaceChildren(icon(t==='dark'?'sun':'moon'))}
}
if($('themeBtn')){
  let tema='light';try{tema=localStorage.getItem('trail-theme')||'light'}catch{}
  aplicarTema(tema);
  $('themeBtn').onclick=()=>aplicarTema(document.documentElement.dataset.theme==='dark'?'light':'dark');
}
if($('viewArbol'))$('viewArbol').onclick=()=>switchView('arbol');
if($('viewZonas'))$('viewZonas').onclick=()=>switchView('zonas');
if($('viewRamas'))$('viewRamas').onclick=()=>switchView('ramas');
if($('zonasUp'))$('zonasUp').onclick=()=>{const w=$('zonasWorld');w.style.transform='';$('zonasUp').hidden=true;if($('zoomLabel'))$('zoomLabel').textContent='vista general'};$('viewTable').onclick=()=>switchView('table');if($('viewGuide'))$('viewGuide').onclick=()=>switchView('guide');if($('viewToday'))$('viewToday').onclick=()=>switchView('hoy');if($('viewKanban'))$('viewKanban').onclick=()=>switchView('kanban');if($('guiaBtn'))$('guiaBtn').onclick=()=>switchView('guide');if($('incubadoraBtn'))$('incubadoraBtn').onclick=()=>goBoard('incubadora');if($('trashOpen'))$('trashOpen').onclick=abrirPapelera;if($('trashClose'))$('trashClose').onclick=()=>$('trashDialog').close();
$('fit').onclick=fitAll;$('organize').onclick=organize;$('stepsToggle').onclick=toggleSteps;$('plus').onclick=()=>centerZoom(camera.z*1.25);$('minus').onclick=()=>centerZoom(camera.z/1.25);$('zoomNum').onclick=()=>centerZoom(1);
$('undo').onclick=()=>undoRedo(false);$('redo').onclick=()=>undoRedo(true);

// ── Guardar (un solo botón) ───────────────────────────────────────────────
// Decide solo: si el panel ofrece la API, guarda en el servidor; si no, en este
// navegador. La etiqueta de estado dice siempre dónde quedó la última copia.
$('saveNow').onclick=async()=>{
  if(!cargado){toast('Este tablero no se cargó: no se guarda para no pisar la copia real.');return}
  if(sinSesion){
    try{localStorage.setItem(LS_KEY,JSON.stringify(model));storageState(true);toast('Guardado en este navegador. Entra en el panel para guardarlo en el servidor.')}catch{storageState(false);toast('No se pudo guardar')}
    return;
  }
  if(server.on){
    const r=await apiPut();
    if(r===true){syncLabel();toast('Guardado en el servidor')}
    else if(r==='conflict'){syncLabel();toast('Otra persona guardó antes. Recarga para ver su versión.')}
    else{
      try{localStorage.setItem(LS_KEY,JSON.stringify(model));storageState(true);toast('No hubo servidor: guardado en este navegador')}catch{storageState(false);toast('No se pudo guardar')}
    }
    return;
  }
  try{localStorage.setItem(LS_KEY,JSON.stringify(model));storageState(true);toast('Guardado en este navegador')}catch{storageState(false);toast('No se pudo guardar')}
};

function closeExport(){$('exportMenu').hidden=true;$('export').setAttribute('aria-expanded','false')}
$('export').onclick=()=>{const show=$('exportMenu').hidden;$('exportMenu').hidden=!show;$('export').setAttribute('aria-expanded',String(show))};document.addEventListener('click',e=>{if(!e.target.closest('.exportWrap'))closeExport()});
function filename(){return model.title.trim().replace(/[^\p{L}\p{N}_-]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,75)||'Mi-guia'}
function download(content,type,ext,name){const url=URL.createObjectURL(new Blob([content],{type}));const a=el('a');a.href=url;a.download=(name||filename())+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);closeExport()}
$('exportHtml').onclick=()=>{const doc=new DOMParser().parseFromString(originalPage,'text/html');doc.getElementById('seed').textContent=JSON.stringify({key:uid(),...model,fit:true}).replace(/</g,'\\u003c');doc.title=PRODUCT.name+' · '+model.title;download('<!doctype html>\n'+doc.documentElement.outerHTML,'text/html;charset=utf-8','.html');toast('Copia editable preparada.')};
$('exportJson').onclick=()=>{download(JSON.stringify(model,null,2),'application/json;charset=utf-8','.json',BOARD_KEY);toast('JSON del tablero descargado.')};
$('resetBoard').onclick=async()=>{closeExport();if(!confirm('Descartar los cambios locales y volver a cargar el tablero desde el repo?'))return;try{localStorage.removeItem(LS_KEY)}catch{}model={title:seed.title,nodes:seed.nodes,edges:seed.edges};await loadBoard();toast('Tablero restablecido desde el repo.')};
$('exportMd').onclick=()=>{const lines=['# '+model.title,''];for(const [i,n] of model.nodes.entries()){lines.push('## '+(i+1)+'. '+n.title,'','Tipo: '+types[n.type]+' · Estado: '+n.status+((n.progress===null||n.progress===undefined)?'':' · Avance: '+Math.round(n.progress)+'%'));if(n.owner)lines.push('Responsable: '+n.owner);if(n.notes)lines.push('',n.notes);if(Array.isArray(n.steps)&&n.steps.length)lines.push('','### Subpasos','',...n.steps.map(s=>(s.done?'- [x] ':'- [ ] ')+s.text));if(n.links.length)lines.push('','### Repositorios y enlaces','',...n.links.map(l=>'- <'+l+'>'));const out=model.edges.filter(e=>e.from===n.id);if(out.length)lines.push('','### Conecta con','',...out.map(e=>'- '+(e.label?e.label+' → ':'')+getNode(e.to).title));lines.push('')}download(lines.join('\n'),'text/markdown;charset=utf-8','.md');toast('Guía de texto preparada.')};
document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable]'))return;if(e.key==='Escape'){closeExport();closeSide();closeProjection();setMode('select');return}if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();undoRedo(e.shiftKey||e.key.toLowerCase()==='y')}if(e.key===']'){$('sideToggle').click()}});
$('helpOpenGuide').onclick=()=>{$('helpDialog').close();switchView('guide')};
render();setMode('select');readableFit();
loadConfig();loadBoardList();loadBoard().then(async()=>{
  await cargarSubtableros();render();
  buscarPadre().then(pintarPadre);const q=new URLSearchParams(location.search);switchView(q.get('view')||'hoy');const focus=q.get('node');if(focus&&view==='board'){const n=getNode(focus);if(n){centerOn(n);toast('Casilla centrada: '+n.title)}}});
