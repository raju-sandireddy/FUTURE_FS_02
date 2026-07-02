(function () {
  // ===== STORAGE KEYS =====
  const STORAGE_KEYS = {
    LEADS: 'leadflow_leads',
    ADMIN_SESSION: 'leadflow_admin_session'
  };

  // ===== STATE =====
  let leads = [];
  let currentFilter = 'all';

  // ===== DOM ELEMENTS =====
  const views = {
    landing: document.getElementById('landing-view'),
    login: document.getElementById('login-view'),
    dashboard: document.getElementById('dashboard-view')
  };

  const forms = {
    login: document.getElementById('login-form'),
    contact: document.getElementById('contact-form'),
    note: document.getElementById('note-form')
  };

  const buttons = {
    navLogin: document.getElementById('nav-login-btn'),
    heroLogin: document.getElementById('hero-login-btn'),
    loginBack: document.getElementById('login-back'),
    logout: document.getElementById('logout-btn'),
    modalClose: document.getElementById('modal-close')
  };

  const elements = {
    loginError: document.getElementById('login-error'),
    contactSuccess: document.getElementById('contact-success'),
    leadsTbody: document.getElementById('leads-tbody'),
    emptyState: document.getElementById('empty-state'),
    searchInput: document.getElementById('search-input'),
    panelTitle: document.getElementById('panel-title'),
    notesModal: document.getElementById('notes-modal'),
    notesList: document.getElementById('notes-list'),
    modalLeadName: document.getElementById('modal-lead-name'),
    modalLeadEmail: document.getElementById('modal-lead-email'),
    modalLeadSource: document.getElementById('modal-lead-source'),
    noteText: document.getElementById('note-text'),
    toast: document.getElementById('toast'),
    statTotal: document.getElementById('stat-total'),
    statNew: document.getElementById('stat-new'),
    statContacted: document.getElementById('stat-contacted'),
    statConverted: document.getElementById('stat-converted')
  };

  const navItems = document.querySelectorAll('.nav-item');

  // ===== STORAGE FUNCTIONS =====
  function getLeads() {
    const stored = localStorage.getItem(STORAGE_KEYS.LEADS);
    return stored ? JSON.parse(stored) : [];
  }

  function saveLeads(leadsData) {
    localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(leadsData));
  }

  function getAdminSession() {
    return localStorage.getItem(STORAGE_KEYS.ADMIN_SESSION);
  }

  function setAdminSession(username) {
    localStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, username);
  }

  function clearAdminSession() {
    localStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
  }

  // ===== VIEW MANAGEMENT =====
  function showView(viewName) {
    Object.values(views).forEach(view => {
      view.classList.remove('active');
    });
    views[viewName].classList.add('active');
  }

  // ===== ADMIN LOGIN =====
  function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    if (username === 'admin' && password === 'admin123') {
      setAdminSession(username);
      elements.loginError.classList.add('hidden');
      showView('dashboard');
      loadDashboard();
      forms.login.reset();
    } else {
      elements.loginError.textContent = 'Invalid username or password';
      elements.loginError.classList.remove('hidden');
    }
  }

  // ===== LEAD SUBMISSION =====
  function handleLeadSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('contact-name').value;
    const email = document.getElementById('contact-email').value;
    const source = document.getElementById('contact-source').value;

    const newLead = {
      id: Date.now().toString(),
      name,
      email,
      source,
      status: 'New',
      date: new Date().toISOString(),
      notes: []
    };

    leads.push(newLead);
    saveLeads(leads);

    elements.contactSuccess.classList.remove('hidden');
    forms.contact.reset();

    setTimeout(() => {
      elements.contactSuccess.classList.add('hidden');
    }, 3000);
  }

  // ===== DASHBOARD FUNCTIONS =====
  function loadDashboard() {
    leads = getLeads();
    updateStats();
    renderLeads();
  }

  function updateStats() {
    const total = leads.length;
    const newLeads = leads.filter(l => l.status === 'New').length;
    const contacted = leads.filter(l => l.status === 'Contacted').length;
    const converted = leads.filter(l => l.status === 'Converted').length;

    elements.statTotal.textContent = total;
    elements.statNew.textContent = newLeads;
    elements.statContacted.textContent = contacted;
    elements.statConverted.textContent = converted;
  }

  function renderLeads() {
    const searchTerm = elements.searchInput.value.toLowerCase();
    let filteredLeads = leads;

    // Apply status filter
    if (currentFilter !== 'all') {
      filteredLeads = filteredLeads.filter(l => l.status === currentFilter);
    }

    // Apply search filter
    if (searchTerm) {
      filteredLeads = filteredLeads.filter(l => 
        l.name.toLowerCase().includes(searchTerm) ||
        l.email.toLowerCase().includes(searchTerm) ||
        l.source.toLowerCase().includes(searchTerm)
      );
    }

    // Sort by date (newest first)
    filteredLeads.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filteredLeads.length === 0) {
      elements.leadsTbody.innerHTML = '';
      elements.emptyState.classList.remove('hidden');
      return;
    }

    elements.emptyState.classList.add('hidden');
    elements.leadsTbody.innerHTML = filteredLeads.map(lead => `
      <tr>
        <td><strong>${escapeHtml(lead.name)}</strong></td>
        <td>${escapeHtml(lead.email)}</td>
        <td><span class="source-badge">${escapeHtml(lead.source)}</span></td>
        <td><span class="tag tag-${lead.status.toLowerCase()}">${lead.status}</span></td>
        <td>${formatDate(lead.date)}</td>
        <td class="actions-cell">
          <button class="action-btn status-btn" data-id="${lead.id}" title="Change Status">↻</button>
          <button class="action-btn notes-btn" data-id="${lead.id}" title="Add Notes">📝</button>
          <button class="action-btn delete-btn" data-id="${lead.id}" title="Delete">🗑</button>
        </td>
      </tr>
    `).join('');

    // Attach event listeners to action buttons
    document.querySelectorAll('.status-btn').forEach(btn => {
      btn.addEventListener('click', () => cycleStatus(btn.dataset.id));
    });
    document.querySelectorAll('.notes-btn').forEach(btn => {
      btn.addEventListener('click', () => openNotesModal(btn.dataset.id));
    });
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => deleteLead(btn.dataset.id));
    });
  }

  function cycleStatus(leadId) {
    const lead = leads.find(l => l.id === leadId);
    if (!lead) return;

    const statusFlow = ['New', 'Contacted', 'Converted'];
    const currentIndex = statusFlow.indexOf(lead.status);
    const nextIndex = (currentIndex + 1) % statusFlow.length;
    lead.status = statusFlow[nextIndex];

    saveLeads(leads);
    updateStats();
    renderLeads();
    showToast(`Status updated to ${lead.status}`);
  }

  function deleteLead(leadId) {
    if (!confirm('Are you sure you want to delete this lead?')) return;

    leads = leads.filter(l => l.id !== leadId);
    saveLeads(leads);
    updateStats();
    renderLeads();
    showToast('Lead deleted');
  }

  // ===== NOTES MODAL =====
  let currentLeadId = null;

  function openNotesModal(leadId) {
    const lead = leads.find(l => l.id === leadId);
    if (!lead) return;

    currentLeadId = leadId;
    elements.modalLeadName.textContent = lead.name;
    elements.modalLeadEmail.textContent = lead.email;
    elements.modalLeadSource.textContent = lead.source;

    renderNotes(lead);
    elements.notesModal.classList.remove('hidden');
  }

  function closeNotesModal() {
    elements.notesModal.classList.add('hidden');
    currentLeadId = null;
  }

  function renderNotes(lead) {
    if (lead.notes.length === 0) {
      elements.notesList.innerHTML = '<p class="no-notes">No notes yet</p>';
      return;
    }

    elements.notesList.innerHTML = lead.notes.map(note => `
      <div class="note-item">
        <div class="note-meta">
          <span class="note-date">${formatDate(note.date)}</span>
        </div>
        <p class="note-text">${escapeHtml(note.text)}</p>
      </div>
    `).join('');
  }

  function handleNoteSubmit(e) {
    e.preventDefault();
    const text = elements.noteText.value.trim();
    if (!text || !currentLeadId) return;

    const lead = leads.find(l => l.id === currentLeadId);
    if (!lead) return;

    lead.notes.push({
      id: Date.now().toString(),
      text,
      date: new Date().toISOString()
    });

    saveLeads(leads);
    renderNotes(lead);
    elements.noteText.value = '';
    showToast('Note added');
  }

  // ===== FILTERING =====
  function setFilter(filter) {
    currentFilter = filter;
    
    navItems.forEach(item => {
      item.classList.remove('active');
      if (item.dataset.filter === filter) {
        item.classList.add('active');
      }
    });

    const filterNames = {
      all: 'All Leads',
      New: 'New Leads',
      Contacted: 'Contacted Leads',
      Converted: 'Converted Leads'
    };
    elements.panelTitle.textContent = filterNames[filter];
    renderLeads();
  }

  // ===== UTILITY FUNCTIONS =====
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.remove('hidden');
    setTimeout(() => {
      elements.toast.classList.add('hidden');
    }, 2000);
  }

  // ===== EVENT LISTENERS =====
  // Navigation
  buttons.navLogin.addEventListener('click', () => showView('login'));
  buttons.heroLogin.addEventListener('click', () => showView('login'));
  buttons.loginBack.addEventListener('click', () => showView('landing'));
  buttons.logout.addEventListener('click', () => {
    clearAdminSession();
    showView('landing');
    showToast('Logged out');
  });

  // Forms
  forms.login.addEventListener('submit', handleLogin);
  forms.contact.addEventListener('submit', handleLeadSubmit);
  forms.note.addEventListener('submit', handleNoteSubmit);

  // Modal
  buttons.modalClose.addEventListener('click', closeNotesModal);
  elements.notesModal.addEventListener('click', (e) => {
    if (e.target === elements.notesModal) {
      closeNotesModal();
    }
  });

  // Search
  elements.searchInput.addEventListener('input', renderLeads);

  // Filter navigation
  navItems.forEach(item => {
    item.addEventListener('click', () => setFilter(item.dataset.filter));
  });

  // ===== INITIALIZATION =====
  function init() {
    // Check for existing admin session
    const session = getAdminSession();
    if (session) {
      showView('dashboard');
      loadDashboard();
    } else {
      showView('landing');
    }

    // Initialize leads from storage
    leads = getLeads();
  }

  init();
})();
