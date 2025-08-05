// ---------- Utilities ----------
const $ = (s, r=document)=>r.querySelector(s);
const LS_KEY = "grid_notes_multi_v1";
const nowISO = () => new Date().toISOString();
const fmt = iso => new Date(iso).toLocaleString();
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));

function load() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; }
  catch { return []; }
}
function save(notes){ localStorage.setItem(LS_KEY, JSON.stringify(notes)); }

let notes = load(); // [{id,title,content,pinned,updatedAt,createdAt}]

// ---------- Elements ----------
const grid = $("#notesGrid");
const addBtn = $("#addNote");
const clearBtn = $("#clearAll");
const searchEl = $("#search");
const exportBtn = $("#exportBtn");
const importFile = $("#importFile");

// ---------- Rendering ----------
function render() {
  const term = (searchEl.value || "").toLowerCase();
  grid.innerHTML = "";

  const sorted = [...notes]
    .filter(n =>
      (n.title||"").toLowerCase().includes(term) ||
      (n.content||"").toLowerCase().includes(term)
    )
    .sort((a,b) => (b.pinned - a.pinned) || (new Date(b.updatedAt) - new Date(a.updatedAt)));

  const tpl = $("#note-tpl");

  sorted.forEach(n => {
    const frag = tpl.content.cloneNode(true);
    const card = frag.querySelector(".note");
    const title = frag.querySelector(".title");
    const content = frag.querySelector(".content");
    const time = frag.querySelector(".time");
    const pinBtn = frag.querySelector(".pin");
    const delBtn = frag.querySelector(".del");

    title.value = n.title || "";
    content.value = n.content || "";
    time.textContent = fmt(n.updatedAt);
    if(n.pinned) card.classList.add("pinned");

    // Autosave with debounce
    const queueSave = debounce(() => {
      n.title = title.value.trim();
      n.content = content.value.trim();
      n.updatedAt = nowISO();
      save(notes);
      time.textContent = fmt(n.updatedAt);
    }, 400);

    title.addEventListener("input", queueSave);
    content.addEventListener("input", queueSave);

    pinBtn.onclick = () => {
      n.pinned = !n.pinned;
      n.updatedAt = nowISO();
      save(notes);
      render();
    };

    delBtn.onclick = () => {
      notes = notes.filter(x => x.id !== n.id);
      save(notes);
      render();
    };

    grid.appendChild(frag);
  });
}

function debounce(fn, wait=300){
  let t; return (...args)=>{ clearTimeout(t); t=setTimeout(()=>fn(...args), wait); };
}

// ---------- Actions ----------
function addNote() {
  const n = {
    id: uid(),
    title: "",
    content: "",
    pinned: false,
    createdAt: nowISO(),
    updatedAt: nowISO()
  };
  notes.unshift(n);
  save(notes);
  render();
}

function clearAll(){
  if(!notes.length) return;
  if(confirm("Delete ALL notes? This cannot be undone.")){
    notes = [];
    save(notes);
    render();
  }
}

function exportNotes(){
  const blob = new Blob([JSON.stringify(notes, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "grid-notes.json"; a.click();
  URL.revokeObjectURL(url);
}

function importNotes(file){
  const reader = new FileReader();
  reader.onload = e => {
    try{
      const data = JSON.parse(e.target.result);
      if(Array.isArray(data)){
        notes = data.map(n => ({
          id: n.id || uid(),
          title: n.title || "",
          content: n.content || "",
          pinned: !!n.pinned,
          createdAt: n.createdAt || nowISO(),
          updatedAt: n.updatedAt || nowISO()
        }));
        save(notes);
        render();
      }else{
        alert("Invalid file.");
      }
    }catch(err){
      alert("Could not import file.");
    }
  };
  reader.readAsText(file);
}

// ---------- Events ----------
addBtn.onclick = addNote;
clearBtn.onclick = clearAll;
searchEl.oninput = render;
exportBtn.onclick = exportNotes;
importFile.onchange = e => {
  const file = e.target.files[0];
  if(file) importNotes(file);
  e.target.value = "";
};

// ---------- Init ----------
if(notes.length === 0){ addNote(); } // start with one blank
render();
