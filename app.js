// ===== STATE =====
let events = JSON.parse(localStorage.getItem('eventify_events') || '[]');

// ===== SAVE TO LOCAL STORAGE =====
function persist() {
  localStorage.setItem('eventify_events', JSON.stringify(events));
}

// ===== VIEW NAVIGATION =====
function showView(id) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(id).classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const btnMap = { dashboard: 0, create: 1 };
  document.querySelectorAll('.nav-btn')[btnMap[id]]?.classList.add('active');

  if (id === 'create') {
    const editId = document.getElementById('editId').value;
    if (!editId) resetForm();
  }
  if (id === 'dashboard') {
    renderEvents();
    updateStats();
  }
}

// ===== RESET FORM =====
function resetForm() {
  document.getElementById('editId').value = '';
  document.getElementById('formTitle').textContent = 'Create New Event';
  document.getElementById('eventTitle').value = '';
  document.getElementById('eventDate').value = '';
  document.getElementById('eventTime').value = '';
  document.getElementById('eventLocation').value = '';
  document.getElementById('eventCategory').value = 'Conference';
  document.getElementById('eventAttendees').value = '';
  document.getElementById('eventDesc').value = '';
}

// ===== SAVE EVENT =====
function saveEvent() {
  const title    = document.getElementById('eventTitle').value.trim();
  const date     = document.getElementById('eventDate').value;
  const time     = document.getElementById('eventTime').value;
  const location = document.getElementById('eventLocation').value.trim();
  const category = document.getElementById('eventCategory').value;
  const attendees= document.getElementById('eventAttendees').value;
  const desc     = document.getElementById('eventDesc').value.trim();
  const editId   = document.getElementById('editId').value;

  if (!title) { showToast('Please enter an event title.', 'error'); return; }
  if (!date)  { showToast('Please pick a date.', 'error'); return; }

  if (editId) {
    const idx = events.findIndex(e => e.id === editId);
    if (idx !== -1) {
      events[idx] = { ...events[idx], title, date, time, location, category, attendees, desc };
      showToast('✓ Event updated!', 'success');
    }
  } else {
    const newEvent = {
      id: 'ev_' + Date.now(),
      title, date, time, location, category, attendees, desc,
      createdAt: new Date().toISOString()
    };
    events.unshift(newEvent);
    showToast('✓ Event created!', 'success');
  }

  persist();
  resetForm();
  showView('dashboard');
}

// ===== DELETE EVENT =====
function deleteEvent(id) {
  events = events.filter(e => e.id !== id);
  persist();
  renderEvents();
  updateStats();
  showToast('Event deleted.', 'error');
}

// ===== EDIT EVENT =====
function editEvent(id) {
  const ev = events.find(e => e.id === id);
  if (!ev) return;
  closeModal();

  document.getElementById('editId').value    = ev.id;
  document.getElementById('formTitle').textContent = 'Edit Event';
  document.getElementById('eventTitle').value    = ev.title;
  document.getElementById('eventDate').value     = ev.date;
  document.getElementById('eventTime').value     = ev.time || '';
  document.getElementById('eventLocation').value = ev.location || '';
  document.getElementById('eventCategory').value = ev.category || 'Conference';
  document.getElementById('eventAttendees').value= ev.attendees || '';
  document.getElementById('eventDesc').value     = ev.desc || '';

  showView('create');
}

// ===== GET STATUS =====
function getStatus(dateStr) {
  const today = new Date();
  today.setHours(0,0,0,0);
  const evDate = new Date(dateStr);
  evDate.setHours(0,0,0,0);
  return evDate >= today ? 'upcoming' : 'past';
}

// ===== FORMAT DATE =====
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ===== RENDER EVENTS =====
function renderEvents() {
  const grid   = document.getElementById('eventGrid');
  const search = document.getElementById('searchInput').value.toLowerCase();
  const catF   = document.getElementById('filterCategory').value;
  const statF  = document.getElementById('filterStatus').value;

  let filtered = events.filter(ev => {
    const matchSearch = ev.title.toLowerCase().includes(search) ||
                        (ev.location || '').toLowerCase().includes(search) ||
                        (ev.desc || '').toLowerCase().includes(search);
    const matchCat    = !catF  || ev.category === catF;
    const matchStat   = !statF || getStatus(ev.date) === statF;
    return matchSearch && matchCat && matchStat;
  });

  // clear cards (keep empty state in DOM)
  grid.querySelectorAll('.event-card').forEach(c => c.remove());

  const emptyState = document.getElementById('emptyState');

  if (filtered.length === 0) {
    emptyState.style.display = 'flex';
    return;
  }
  emptyState.style.display = 'none';

  filtered.forEach(ev => {
    const status = getStatus(ev.date);
    const card = document.createElement('div');
    card.className = 'event-card';
    card.innerHTML = `
      <div class="card-top">
        <span class="card-category">${ev.category || 'Other'}</span>
        <span class="card-status status-${status}">${status === 'upcoming' ? '● Upcoming' : '◯ Past'}</span>
      </div>
      <div class="card-title">${escHtml(ev.title)}</div>
      <div class="card-meta">
        <span>📅 ${formatDate(ev.date)}${ev.time ? ' · ' + ev.time : ''}</span>
        ${ev.location ? `<span>📍 ${escHtml(ev.location)}</span>` : ''}
        ${ev.attendees ? `<span>👥 Up to ${ev.attendees} attendees</span>` : ''}
      </div>
      <div class="card-actions">
        <button class="btn-edit" onclick="event.stopPropagation(); editEvent('${ev.id}')">✎ Edit</button>
        <button class="btn-delete" onclick="event.stopPropagation(); deleteEvent('${ev.id}')">✕ Delete</button>
      </div>
    `;
    card.addEventListener('click', () => openModal(ev.id));
    grid.appendChild(card);
  });

  updateStats();
}

// ===== UPDATE STATS =====
function updateStats() {
  document.querySelector('#stat-total .stat-num').textContent = events.length;
  document.querySelector('#stat-upcoming .stat-num').textContent =
    events.filter(e => getStatus(e.date) === 'upcoming').length;
  document.querySelector('#stat-past .stat-num').textContent =
    events.filter(e => getStatus(e.date) === 'past').length;
}

// ===== MODAL =====
function openModal(id) {
  const ev = events.find(e => e.id === id);
  if (!ev) return;
  const status = getStatus(ev.date);

  document.getElementById('modalContent').innerHTML = `
    <span class="modal-category">${ev.category || 'Other'}</span>
    <div class="modal-title">${escHtml(ev.title)}</div>
    <div class="modal-details">
      <div class="modal-detail">📅 <strong>${formatDate(ev.date)}${ev.time ? ' at ' + ev.time : ''}</strong></div>
      ${ev.location  ? `<div class="modal-detail">📍 <strong>${escHtml(ev.location)}</strong></div>` : ''}
      ${ev.attendees ? `<div class="modal-detail">👥 <strong>Up to ${ev.attendees} attendees</strong></div>` : ''}
      <div class="modal-detail">
        🔖 Status: <span class="card-status status-${status}" style="margin-left:4px">
          ${status === 'upcoming' ? '● Upcoming' : '◯ Past'}
        </span>
      </div>
    </div>
    ${ev.desc ? `<div class="modal-desc">${escHtml(ev.desc)}</div>` : ''}
    <div class="card-actions" style="margin-top:24px; border-top:1px solid var(--border); padding-top:16px;">
      <button class="btn-edit" onclick="editEvent('${ev.id}')">✎ Edit Event</button>
      <button class="btn-delete" onclick="deleteEvent('${ev.id}'); closeModal()">✕ Delete</button>
    </div>
  `;

  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
}

// ===== TOAST =====
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.className = 'toast'; }, 2800);
}

// ===== ESCAPE HTML =====
function escHtml(str) {
  return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ===== INIT =====
(function init() {
  // Add sample data if empty
  if (events.length === 0) {
    events = [
      {
        id: 'ev_sample1',
        title: 'Annual Tech Summit 2026',
        date: '2026-05-15',
        time: '10:00',
        location: 'Pragati Maidan, New Delhi',
        category: 'Conference',
        attendees: '500',
        desc: 'A grand gathering of technology leaders and innovators from across India.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'ev_sample2',
        title: 'UX Design Workshop',
        date: '2026-04-20',
        time: '14:00',
        location: 'Online (Zoom)',
        category: 'Workshop',
        attendees: '50',
        desc: 'A hands-on workshop exploring modern UX principles and design systems.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'ev_sample3',
        title: 'Startup Founders Meetup',
        date: '2026-03-10',
        time: '18:30',
        location: 'Hauz Khas Village, Delhi',
        category: 'Meetup',
        attendees: '80',
        desc: 'Informal networking evening for founders and aspiring entrepreneurs.',
        createdAt: new Date().toISOString()
      }
    ];
    persist();
  }

  renderEvents();
  updateStats();
})();
