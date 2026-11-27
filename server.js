const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// For EBS persistence - tasks saved to file
const DATA_FILE = path.join(__dirname, 'tasks.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOAD_DIR));

// Multer for file uploads (S3 in AWS, local folder for now)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// Load / save tasks
let tasks = [];
if (fs.existsSync(DATA_FILE)) {
  try { tasks = JSON.parse(fs.readFileSync(DATA_FILE)); } catch (e) { tasks = []; }
}
function saveTasks() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
}

// --- Health check for ELB / AutoScaling ---
app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));
app.get('/api/health', (req, res) => res.status(200).json({ status: 'ok' }));

// --- Task APIs ---
app.get('/api/tasks', (req, res) => res.json(tasks));

app.post('/api/tasks', (req, res) => {
  const { title, description } = req.body;
  if (!title) return res.status(400).json({ error: 'title is required' });
  const task = {
    id: Date.now().toString(),
    title,
    description: description || '',
    completed: false,
    createdAt: new Date().toISOString()
  };
  tasks.push(task);
  saveTasks();
  res.status(201).json(task);
});

app.put('/api/tasks/:id', (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'not found' });
  Object.assign(task, req.body);
  saveTasks();
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  tasks = tasks.filter(t => t.id !== req.params.id);
  saveTasks();
  res.json({ message: 'deleted' });
});

// File upload (use S3 when on AWS, local uploads/ for testing)
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'no file' });
  res.json({ filename: req.file.filename, url: `/uploads/${req.file.filename}` });
});

// --- Simple frontend ---
app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Task Manager - AWS Capstone</title>
<style>body{font-family:Arial;max-width:700px;margin:30px auto;padding:0 15px;background:#f4f6f8}h1{color:#232f3e}.card{background:#fff;padding:15px;border-radius:8px;margin:10px 0;box-shadow:0 1px 3px rgba(0,0,0,.1)}input,textarea{width:100%;padding:8px;margin:5px 0}button{background:#ff9900;border:0;padding:8px 15px;border-radius:5px;cursor:pointer;font-weight:bold}button:hover{background:#e88b00}.done{text-decoration:line-through;color:gray}</style></head>
<body><h1>AWS Task Manager</h1><p>EC2 + S3 + ELB + AutoScaling Capstone</p>
<div class="card"><input id="title" placeholder="Task title"><textarea id="desc" placeholder="Description"></textarea><button onclick="addTask()">Add Task</button></div>
<div id="list"></div>
<script>
async function load(){const r=await fetch('/api/tasks');const t=await r.json();document.getElementById('list').innerHTML=t.map(x=>'<div class="card"><b class="'+(x.completed?'done':'')+'">'+x.title+'</b><p>'+(x.description||'')+'</p><button onclick="toggleTask(\\''+x.id+'\\','+( !x.completed )+')">'+(x.completed?'Undo':'Done')+'</button> <button onclick="delTask(\\''+x.id+'\\')">Delete</button></div>').join('')||'<p>No tasks yet</p>'}
async function addTask(){const title=document.getElementById('title').value;const description=document.getElementById('desc').value;await fetch('/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,description})});document.getElementById('title').value='';document.getElementById('desc').value='';load()}
async function toggleTask(id,completed){await fetch('/api/tasks/'+id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({completed})});load()}
async function delTask(id){await fetch('/api/tasks/'+id,{method:'DELETE'});load()}
load();
</script></body></html>`);
});

app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));