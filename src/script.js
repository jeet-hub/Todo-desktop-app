/* ==============================
   STICKY TODO — Electron Renderer
   script.js
============================== */

// ── Storage helpers (uses Electron IPC or localStorage fallback) ──
const isElectron = typeof window.electronAPI !== 'undefined';

async function storeGet(key) {
  if (isElectron) return await window.electronAPI.getStore(key);
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

async function storeSet(key, val) {
  if (isElectron) await window.electronAPI.setStore(key, val);
  else localStorage.setItem(key, JSON.stringify(val));
}

// ── State ──────────────────────────────────────────────────────────
let tasks       = [];
let filter      = 'all';
let searchQuery = '';
let alwaysOnTop = true;
let dragTaskId  = null;

// ── DOM refs ───────────────────────────────────────────────────────
const taskInput      = document.getElementById('taskInput');
const addBtn         = document.getElementById('addBtn');
const taskList       = document.getElementById('taskList');
const emptyState     = document.getElementById('emptyState');
const searchInput    = document.getElementById('searchInput');
const prioritySel    = document.getElementById('prioritySelect');
const dueDateInput   = document.getElementById('dueDateInput');
const clearDoneBtn   = document.getElementById('clearDone');
const themeToggle    = document.getElementById('themeToggle');
const themeIcon      = document.getElementById('themeIcon');
const btnClose       = document.getElementById('btnClose');
const btnMinimize    = document.getElementById('btnMinimize');
const btnAlwaysTop   = document.getElementById('btnAlwaysTop');
const filterBtns     = document.querySelectorAll('.f-btn');
const totalEl        = document.getElementById('totalCount');
const pendingEl      = document.getElementById('pendingCount');
const completedEl    = document.getElementById('completedCount');

// ── Init ───────────────────────────────────────────────────────────
(async function init() {
  const savedTasks  = await storeGet('tasks');
  const savedTheme  = await storeGet('theme') || 'dark';
  const savedFilter = await storeGet('filter') || 'all';

  tasks  = Array.isArray(savedTasks) ? savedTasks : [];
  filter = savedFilter;

  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);

  // Mark correct filter button
  filterBtns.forEach(b => b.classList.toggle('active', b.dataset.filter === filter));

  render();
})();

// ── Title Bar ──────────────────────────────────────────────────────
btnClose.addEventListener('click', () => {
  if (isElectron) window.electronAPI.close();
});

btnMinimize.addEventListener('click', () => {
  if (isElectron) window.electronAPI.minimize();
});

btnAlwaysTop.addEventListener('click', () => {
  alwaysOnTop = !alwaysOnTop;
  btnAlwaysTop.classList.toggle('pinned', alwaysOnTop);
  if (isElectron) window.electronAPI.toggleTop(alwaysOnTop);
});

// ── Theme ──────────────────────────────────────────────────────────
themeToggle.addEventListener('click', async () => {
  const cur  = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  updateThemeIcon(next);
  await storeSet('theme', next);
});

function updateThemeIcon(theme) {
  if (theme === 'dark') {
    themeIcon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
  } else {
    themeIcon.innerHTML = `
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/>
      <line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/>
      <line x1="21" y1="12" x2="23" y2="12"/>
    `;
  }
}

// ── Add Task ───────────────────────────────────────────────────────
addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });

async function addTask() {
  const text = taskInput.value.trim();
  if (!text) { flashError(taskInput); return; }

  tasks.unshift({
    id:        Date.now(),
    text,
    completed: false,
    priority:  prioritySel.value,
    dueDate:   dueDateInput.value || null,
    createdAt: new Date().toISOString()
  });

  await save();
  render();

  taskInput.value     = '';
  dueDateInput.value  = '';
  prioritySel.value   = 'medium';
  taskInput.focus();
}

function flashError(el) {
  el.style.borderColor = 'var(--red)';
  el.style.boxShadow   = '0 0 0 3px rgba(248,113,113,0.2)';
  setTimeout(() => { el.style.borderColor = ''; el.style.boxShadow = ''; }, 700);
}

// ── Toggle ─────────────────────────────────────────────────────────
async function toggleDone(id) {
  const t = tasks.find(t => t.id === id);
  if (t) { t.completed = !t.completed; await save(); render(); }
}

// ── Delete ─────────────────────────────────────────────────────────
async function deleteTask(id) {
  const el = document.querySelector(`[data-id="${id}"]`);
  if (!el) return;
  el.classList.add('removing');
  el.addEventListener('animationend', async () => {
    tasks = tasks.filter(t => t.id !== id);
    await save();
    render();
  }, { once: true });
}

// ── Edit ───────────────────────────────────────────────────────────
async function editTask(id) {
  const t  = tasks.find(t => t.id === id);
  const el = document.querySelector(`[data-id="${id}"] .task-text`);
  if (!t || !el) return;

  const inp = document.createElement('input');
  inp.type = 'text';
  inp.value = t.text;
  inp.className = 'edit-input';
  el.replaceWith(inp);
  inp.focus(); inp.select();

  async function commit() {
    const v = inp.value.trim();
    if (v) t.text = v;
    await save();
    render();
  }

  inp.addEventListener('blur',    commit);
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter')  inp.blur();
    if (e.key === 'Escape') render();
  });
}

// ── Clear Done ─────────────────────────────────────────────────────
clearDoneBtn.addEventListener('click', async () => {
  tasks = tasks.filter(t => !t.completed);
  await save();
  render();
});

// ── Filters ────────────────────────────────────────────────────────
filterBtns.forEach(btn => {
  btn.addEventListener('click', async () => {
    filter = btn.dataset.filter;
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    await storeSet('filter', filter);
    render();
  });
});

// ── Search ─────────────────────────────────────────────────────────
searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value.toLowerCase().trim();
  render();
});

// ── Render ─────────────────────────────────────────────────────────
function render() {
  const visible = tasks.filter(t => {
    if (filter === 'active'    &&  t.completed) return false;
    if (filter === 'completed' && !t.completed) return false;
    if (searchQuery && !t.text.toLowerCase().includes(searchQuery)) return false;
    return true;
  });

  taskList.innerHTML = '';

  visible.forEach(t => {
    const li = document.createElement('li');
    li.className       = `task-item${t.completed ? ' completed' : ''}`;
    li.dataset.id      = t.id;
    li.dataset.priority = t.priority;
    li.draggable       = true;

    const isOver = t.dueDate && !t.completed && new Date(t.dueDate + 'T00:00:00') < new Date();
    const dueStr = t.dueDate ? formatDate(t.dueDate) : '';

    li.innerHTML = `
      <input type="checkbox" class="chk" ${t.completed ? 'checked' : ''}/>
      <div class="task-content">
        <span class="task-text">${esc(t.text)}</span>
        <div class="task-meta">
          <span class="badge ${t.priority}">${t.priority}</span>
          ${dueStr ? `<span class="due${isOver ? ' over' : ''}">${isOver ? '⚠️ ' : '📅 '}${dueStr}</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="act-btn edit" title="Edit">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button class="act-btn del" title="Delete">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
          </svg>
        </button>
      </div>
    `;

    li.querySelector('.chk').addEventListener('change', () => toggleDone(t.id));
    li.querySelector('.edit').addEventListener('click',  () => editTask(t.id));
    li.querySelector('.del').addEventListener('click',   () => deleteTask(t.id));

    // Drag to reorder
    li.addEventListener('dragstart', () => {
      dragTaskId = t.id;
      setTimeout(() => li.style.opacity = '0.4', 0);
    });
    li.addEventListener('dragend', () => {
      dragTaskId = null;
      li.style.opacity = '1';
    });
    li.addEventListener('dragover',  e => { e.preventDefault(); li.classList.add('drag-over'); });
    li.addEventListener('dragleave', () => li.classList.remove('drag-over'));
    li.addEventListener('drop', async e => {
      e.preventDefault();
      li.classList.remove('drag-over');
      if (!dragTaskId || dragTaskId === t.id) return;
      const fi = tasks.findIndex(x => x.id === dragTaskId);
      const ti = tasks.findIndex(x => x.id === t.id);
      if (fi < 0 || ti < 0) return;
      tasks.splice(ti, 0, tasks.splice(fi, 1)[0]);
      await save();
      render();
    });

    taskList.appendChild(li);
  });

  // Empty state
  emptyState.classList.toggle('show', visible.length === 0);

  // Counters
  const total     = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  totalEl.textContent     = total;
  pendingEl.textContent   = total - completed;
  completedEl.textContent = completed;
}

// ── Helpers ────────────────────────────────────────────────────────
async function save() {
  await storeSet('tasks', tasks);
}

function esc(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function formatDate(d) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day:'numeric', month:'short' });
}
