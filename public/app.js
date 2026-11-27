async function loadTasks(){
  const r = await fetch('/api/tasks'); const list = await r.json();
  const ul = document.getElementById('tasks'); ul.innerHTML='';
  list.forEach(t=>{
    const li=document.createElement('li'); if(t.done) li.className='done';
    li.innerHTML=`<span><b>${t.title}</b> <small>— ${t.owner}</small></span>`;
    const b1=document.createElement('button'); b1.className='t'; b1.textContent=t.done?'Undo':'Done';
    b1.onclick=async()=>{await fetch('/api/tasks/'+t.id,{method:'PUT'});loadTasks();};
    const b2=document.createElement('button'); b2.className='x'; b2.textContent='X';
    b2.onclick=async()=>{await fetch('/api/tasks/'+t.id,{method:'DELETE'});loadTasks();};
    li.append(b1,b2); ul.append(li);
  });
}
async function addTask(){
  const title=document.getElementById('title').value.trim();
  const owner=document.getElementById('owner').value.trim()||'Team';
  if(!title) return alert('Enter task title');
  await fetch('/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,owner})});
  document.getElementById('title').value=''; loadTasks();
}
async function loadFiles(){
  const r=await fetch('/api/files'); const list=await r.json();
  const d=document.getElementById('files'); d.innerHTML='';
  list.slice().reverse().forEach(f=>{
    const a=document.createElement('a'); a.href=f.url; a.target='_blank';
    a.textContent='📁 '+f.original; d.append(a);
  });
}
async function uploadFile(){
  const inp=document.getElementById('file');
  if(!inp.files[0]) return alert('Choose a file first');
  const fd=new FormData(); fd.append('file',inp.files[0]);
  const r=await fetch('/api/upload',{method:'POST',body:fd});
  if(r.ok){inp.value='';loadFiles();} else alert('Upload failed');
}
async function checkHealth(){
  try{const r=await fetch('/api/health');const j=await r.json();
    document.getElementById('health').textContent='● Backend: '+j.status+' ✅';
  }catch(e){document.getElementById('health').textContent='● Backend: offline ❌';}
}
loadTasks();loadFiles();checkHealth();setInterval(checkHealth,10000);
