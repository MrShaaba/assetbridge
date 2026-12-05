const $=id=>document.getElementById(id);let current=null,revision=0;const kind=document.body.dataset.app;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
function invalidate(){revision++;current=null;$('json').disabled=true;$('csv').disabled=true;$('results').replaceChildren(el('p','Input changed. Run to refresh the result.','muted'));$('metrics').replaceChildren();$('status').textContent='Edited input — results are stale.'}
function download(name,text,type='application/json'){const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
async function request(url,input){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});if(!r.ok)throw Error((await r.json()).error);return r}
function details(label,data){const d=el('details');d.append(el('summary',label),el('pre',JSON.stringify(data,null,2)));return d}
function show(result){$('metrics').replaceChildren();for(const[k,v]of Object.entries(result.metrics)){const card=el('div',undefined,'metric');card.append(el('strong',String(v)),el('span',k));$('metrics').append(card)}$('results').replaceChildren();render(result);$('results').append(details('Complete result and model evidence',result));$('json').disabled=false;$('csv').disabled=false}
$('run').onclick=async()=>{const ticket=++revision;$('status').className='';$('status').textContent='Running…';current=null;$('json').disabled=true;$('csv').disabled=true;$('results').replaceChildren();$('metrics').replaceChildren();try{const input=JSON.parse($('input').value);const result=await(await request('/api/run',input)).json();if(ticket!==revision)return;current={input,result};show(result);$('status').textContent='Run complete. Input and result saved locally.'}catch(e){if(ticket!==revision)return;$('status').textContent=e.message;$('status').className='error'}};
$('input').addEventListener('input',invalidate);
$('import').onchange=async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return;
 invalidate();const ticket=revision;$('status').className='';$('status').textContent='Reading imported input…';
 try{
  if(file.size>1000000)throw Error('Input exceeds 1 MB');
  const text=await file.text();if(ticket!==revision)return;
  const data=JSON.parse(text);if(data===null||typeof data!=='object')throw Error('Imported input must be a JSON object');
  $('input').value=JSON.stringify(data.input??data.snapshot?.input??data,null,2);
  $('status').textContent='Imported input. Run to compute results.';
 }catch(error){if(ticket!==revision)return;$('status').textContent=error.message;$('status').className='error'}
};
$('json').onclick=()=>current&&download(kind+'-result.json',JSON.stringify(current,null,2));$('csv').onclick=async()=>{try{if(!current)return;const input=current.input;const response=await request('/api/export.csv',input);download(kind+'-report.csv',await response.text(),'text/csv')}catch(e){$('status').textContent=e.message}};
$('saved').onclick=async()=>{
 invalidate();const ticket=revision;$('status').className='';$('status').textContent='Loading saved input…';
 try{
  const response=await fetch('/api/saved');const saved=await response.json();if(ticket!==revision)return;
  if(!response.ok)throw Error(saved.error??'Unable to load saved input');
  if(!saved.input||typeof saved.input!=='object')throw Error('Saved input is invalid');
  $('input').value=JSON.stringify(saved.input,null,2);
  $('status').textContent='Saved input restored. Run to recompute.';
 }catch(error){if(ticket!==revision)return;$('status').textContent=error.message;$('status').className='error'}
};
fetch('/api/presets').then(r=>r.json()).then(presets=>{for(const p of presets){const option=el('option',p.name);option.value=p.name;$('preset').append(option)}const select=()=>{$('input').value=JSON.stringify(presets.find(p=>p.name===$('preset').value).input,null,2);invalidate()};$('preset').onchange=select;select()}).catch(e=>{$('status').textContent=e.message});
function render(result){$('results').append(el('h2','Reconciliation diff tree'));for(const row of result.rows){const d=el('details');d.open=row.status!=='matched';const summary=el('summary');summary.append(el('span',row.status,row.status==='matched'?'badge good':'badge bad'),document.createTextNode(row.key));d.append(summary);for(const field of row.fields){const box=el('div');box.append(el('h3',field.name+' · '+field.status));const table=el('table'),header=el('tr');for(const s of result.sources)header.append(el('th',s));table.append(header);const cells=el('tr');for(const cell of field.cells){const td=el('td');td.append(el('span',cell.kind,cell.kind==='value'||cell.kind==='null'?'badge':'badge bad'),el('pre',cell.kind==='value'?JSON.stringify(cell.value):cell.kind==='duplicate'?JSON.stringify(cell.candidates,null,2):cell.kind),el('div',cell.explanation??cell.reason??'','muted'));cells.append(td)}table.append(cells);box.append(table);for(const c of field.comparisons)box.append(el('p',`${c.left} ↔ ${c.right}: ${c.equal?'match':'exception'} — ${c.reason}`,'muted'));d.append(box)}$('results').append(d)}}

document.querySelector('label.file').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('import').click()}});
