// ─── Auth State Manager ────────────────────────────────────
const auth = {
  user: null,

  init() {
    const stored = localStorage.getItem('ss_user');
    const token  = localStorage.getItem('ss_token');
    if (stored && token) {
      this.user = JSON.parse(stored);
    }
    this.updateNavbar();
  },

  isLoggedIn() {
    return !!localStorage.getItem('ss_token');
  },

  setSession(token, user) {
    localStorage.setItem('ss_token', token);
    localStorage.setItem('ss_user', JSON.stringify(user));
    this.user = user;
    this.updateNavbar();
  },

  clearSession() {
    localStorage.removeItem('ss_token');
    localStorage.removeItem('ss_user');
    this.user = null;
    this.updateNavbar();
  },

  updateNavbar() {
    const navAuth  = document.getElementById('navAuth');
    const navUser  = document.getElementById('navUser');
    const nameEl   = document.getElementById('navUserName');

    if (!navAuth || !navUser) return;

    if (this.isLoggedIn() && this.user) {
      navAuth.classList.add('hidden');
      navUser.classList.remove('hidden');
      if (nameEl) nameEl.textContent = `Hi, ${this.user.name.split(' ')[0]}`;
    } else {
      navAuth.classList.remove('hidden');
      navUser.classList.add('hidden');
    }
  },

  requireAuth(redirectTo = '/pages/login.html') {
    if (!this.isLoggedIn()) {
      window.location.href = redirectTo;
      return false;
    }
    return true;
  }
};

// Init on every page load
auth.init();

// Logout button
document.addEventListener('DOMContentLoaded', () => {
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      auth.clearSession();
      window.location.href = '/index.html';
    });
  }

  // Mobile nav toggle
  const toggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  if (toggle && navLinks) {
    toggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  }
});