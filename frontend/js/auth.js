/* ================================================================
   auth.js – TechNova Authentication Module
   ================================================================ */

const API = 'http://localhost:3000/api';

// ── State ──────────────────────────────────────────────────────────
let currentAuthTab = 'login';

// ── DOM Helpers ────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

// ── Auth Utilities ─────────────────────────────────────────────────
function getToken()    { return localStorage.getItem('tn_token'); }
function getUsername() { return localStorage.getItem('tn_user'); }
function isLoggedIn()  { return !!getToken(); }

function saveSession(token, username) {
  localStorage.setItem('tn_token', token);
  localStorage.setItem('tn_user', username);
}
function clearSession() {
  localStorage.removeItem('tn_token');
  localStorage.removeItem('tn_user');
}

// ── UI State ───────────────────────────────────────────────────────
function updateAuthUI() {
  const loggedIn = isLoggedIn();
  const username  = getUsername() || '';

  $('auth-label').textContent   = loggedIn ? username : 'Login';
  $('user-avatar-letter').textContent = username.charAt(0).toUpperCase() || 'U';
  $('user-greeting').textContent = `Hello, ${username}!`;

  // Show/hide dropdown items
  $('user-info-panel').classList.toggle('hidden', !loggedIn);
  $('logout-btn').classList.toggle('hidden', !loggedIn);
  $('login-btn').classList.toggle('hidden', loggedIn);
  $('register-btn').classList.toggle('hidden', loggedIn);
}

// ── Auth Modal ─────────────────────────────────────────────────────
function openAuthModal(tab = 'login') {
  closeUserDropdown();
  switchAuthTab(tab);
  $('auth-modal').classList.add('open');
}

function closeAuthModal(e) {
  if (e && e.target !== $('auth-modal')) return;
  $('auth-modal').classList.remove('open');
}

function switchAuthTab(tab) {
  currentAuthTab = tab;

  $('tab-login').classList.toggle('active', tab === 'login');
  $('tab-register').classList.toggle('active', tab === 'register');
  $('login-form').classList.toggle('hidden', tab !== 'login');
  $('register-form').classList.toggle('hidden', tab !== 'register');

  // Clear errors
  $('login-error').textContent = '';
  $('reg-error').textContent   = '';
}

// ── User Dropdown ──────────────────────────────────────────────────
function toggleUserMenu() {
  const dd = $('user-dropdown');
  dd.classList.toggle('hidden');
}

function closeUserDropdown() {
  $('user-dropdown').classList.add('hidden');
}

document.addEventListener('click', e => {
  const menu = $('user-menu');
  if (menu && !menu.contains(e.target)) closeUserDropdown();
});

// ── Password visibility toggle ─────────────────────────────────────
function togglePw(inputId, btn) {
  const input = $(inputId);
  const isText = input.type === 'text';
  input.type = isText ? 'password' : 'text';
  btn.textContent = isText ? '👁' : '🙈';
}

// ── Password strength meter ────────────────────────────────────────
$('reg-password').addEventListener('input', function () {
  const val  = this.value;
  const bar  = $('strength-bar');
  let score  = 0;
  if (val.length >= 6) score++;
  if (val.length >= 10) score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;

  const colors = ['#ef4444','#f59e0b','#f59e0b','#10b981','#10b981'];
  bar.style.width  = `${score * 20}%`;
  bar.style.background = colors[score - 1] || '#ef4444';
});

// ── Login ──────────────────────────────────────────────────────────
async function handleLogin(e) {
  e.preventDefault();
  const btn = $('login-submit-btn');
  const errEl = $('login-error');

  const username = $('login-username').value.trim();
  const password = $('login-password').value;

  btn.textContent = 'Signing in…';
  btn.disabled = true;
  errEl.textContent = '';
  errEl.className = 'auth-error';

  try {
    const res  = await fetch(`${API}/auth/login`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (res.ok) {
      saveSession(data.token, data.username);
      updateAuthUI();
      $('auth-modal').classList.remove('open');
      $('login-form').reset();
      showToast(`Welcome back, ${data.username}! 👋`, 'success');
    } else {
      errEl.textContent = data.error || 'Login failed';
    }
  } catch {
    errEl.textContent = 'Network error – is the server running?';
  } finally {
    btn.textContent = 'Sign In';
    btn.disabled = false;
  }
}

// ── Register ───────────────────────────────────────────────────────
async function handleRegister(e) {
  e.preventDefault();
  const btn = $('register-submit-btn');
  const errEl = $('reg-error');

  const email    = $('reg-email').value.trim();
  const username = $('reg-username').value.trim();
  const password = $('reg-password').value;

  if (password.length < 6) {
    errEl.textContent = 'Password must be at least 6 characters';
    return;
  }

  btn.textContent = 'Creating account…';
  btn.disabled = true;
  errEl.textContent = '';
  errEl.className = 'auth-error';

  try {
    const res  = await fetch(`${API}/auth/register`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ username, password, email })
    });
    const data = await res.json();

    if (res.ok) {
      errEl.textContent = '✅ Account created! Signing you in…';
      errEl.className = 'auth-error success';
      $('register-form').reset();

      // Auto-login
      setTimeout(async () => {
        const loginRes  = await fetch(`${API}/auth/login`, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ username, password })
        });
        const loginData = await loginRes.json();
        if (loginRes.ok) {
          saveSession(loginData.token, loginData.username);
          updateAuthUI();
          $('auth-modal').classList.remove('open');
          showToast(`Welcome to TechNova, ${loginData.username}! 🚀`, 'success');
        }
      }, 1200);
    } else {
      errEl.textContent = data.error || 'Registration failed';
    }
  } catch {
    errEl.textContent = 'Network error – is the server running?';
  } finally {
    btn.textContent = 'Create Account';
    btn.disabled = false;
  }
}

// ── Logout ─────────────────────────────────────────────────────────
function handleLogout() {
  clearSession();
  updateAuthUI();
  closeUserDropdown();
  showToast('You have been logged out.', 'info');
}

// ── Init ───────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', updateAuthUI);
