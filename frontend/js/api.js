// ─── API Base ─────────────────────────────────────────────
const API_BASE = '/api';

const api = {
  // ─── Helpers ──────────────────────────────────────────────
  getToken() {
    return localStorage.getItem('ss_token');
  },
  getHeaders(includeAuth = true) {
    const headers = { 'Content-Type': 'application/json' };
    if (includeAuth) {
      const token = this.getToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  },
  async handle(res) {
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Something went wrong');
    return data;
  },

  // ─── Auth ──────────────────────────────────────────────────
  async register(payload) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: this.getHeaders(false),
      body: JSON.stringify(payload)
    });
    return this.handle(res);
  },
  async login(payload) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: this.getHeaders(false),
      body: JSON.stringify(payload)
    });
    return this.handle(res);
  },
  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, { headers: this.getHeaders() });
    return this.handle(res);
  },

  // ─── Resources ────────────────────────────────────────────
  async getResources(params = {}) {
    const q = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/resources${q ? '?' + q : ''}`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` }
    });
    return this.handle(res);
  },
  async getResource(id) {
    const res = await fetch(`${API_BASE}/resources/${id}`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` }
    });
    return this.handle(res);
  },
  async uploadResource(formData) {
    const res = await fetch(`${API_BASE}/resources`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.getToken()}` }, // NO Content-Type — let browser set boundary
      body: formData
    });
    return this.handle(res);
  },
  async deleteResource(id) {
    const res = await fetch(`${API_BASE}/resources/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders()
    });
    return this.handle(res);
  },
  async getSubjects() {
    const res = await fetch(`${API_BASE}/resources/subjects`);
    return this.handle(res);
  },

  // ─── Users ────────────────────────────────────────────────
  async getUserUploads() {
    const res = await fetch(`${API_BASE}/users/me/uploads`, { headers: this.getHeaders() });
    return this.handle(res);
  }
};

// Format file size
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// Format date
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Category icons
function getCategoryIcon(category) {
  const icons = {
    'Notes': '📝', 'Past Papers': '📋', 'Textbooks': '📚',
    'Assignments': '✏️', 'Presentations': '🖥️', 'Other': '📂'
  };
  return icons[category] || '📄';
}

// Build resource card HTML
function buildResourceCard(r) {
  return `
    <a href="/pages/resource.html?id=${r._id}" class="resource-card">
      <div class="resource-card-header">
        <div class="resource-icon">${getCategoryIcon(r.category)}</div>
        <span class="resource-category">${r.category}</span>
      </div>
      <h3>${r.title}</h3>
      ${r.description ? `<p>${r.description.substring(0, 90)}${r.description.length > 90 ? '…' : ''}</p>` : ''}
      <div class="resource-meta">
        <span class="meta-tag">📚 ${r.subject}</span>
        ${r.semester !== 'Other' ? `<span class="meta-tag">Sem ${r.semester}</span>` : ''}
      </div>
      <div class="resource-card-footer">
        <span>by ${r.uploadedBy?.name || 'Anonymous'}</span>
        <div class="resource-stats">
          <span class="resource-stat">⬇️ ${r.downloads}</span>
          <span class="resource-stat">👁️ ${r.views}</span>
        </div>
      </div>
    </a>
  `;
}