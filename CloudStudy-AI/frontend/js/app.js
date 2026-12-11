/**
 * CloudStudy-AI - Global UI Controller & Helper Utilities
 */

// Toast notification helper
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.setAttribute('role', 'status');
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';
  toast.innerHTML = `<span style="font-weight:bold; font-size: 1rem;" aria-hidden="true">${icon}</span> <span>${message}</span>`;
  
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Populate document select boxes on chat, summary, and quiz pages
async function populateDocumentSelectors(selectorId, onSelectCallback, defaultSelectedId = null) {
  const selectElem = document.getElementById(selectorId);
  if (!selectElem) return;

  try {
    const docs = await window.api.getDocuments();
    selectElem.innerHTML = '';

    if (docs.length === 0) {
      selectElem.innerHTML = '<option value="">No documents uploaded yet</option>';
      if (onSelectCallback) onSelectCallback(null);
      return;
    }

    let targetSelectedId = defaultSelectedId || docs[0].id;
    // Verify target exists
    if (!docs.some(d => d.id === targetSelectedId)) {
      targetSelectedId = docs[0].id;
    }

    docs.forEach((doc) => {
      const option = document.createElement('option');
      option.value = doc.id;
      option.textContent = `${doc.title} (${doc.pages} pgs)`;
      if (doc.id === targetSelectedId) option.selected = true;
      selectElem.appendChild(option);
    });

    if (onSelectCallback) {
      onSelectCallback(targetSelectedId);
    }

    selectElem.addEventListener('change', (e) => {
      if (onSelectCallback) onSelectCallback(e.target.value);
    });
  } catch (err) {
    console.error('Error populating documents:', err);
  }
}

// Update User UI elements in Navigation
function syncUserNavigation() {
  const user = window.Auth ? window.Auth.getCurrentUser() : null;
  const userContainer = document.getElementById('nav-user-container');
  if (!userContainer) return;

  if (user) {
    userContainer.innerHTML = `
      <div class="user-menu-btn" title="Logged in as ${user.name}">
        <div class="user-avatar">${user.avatarInitial || 'U'}</div>
        <span>${user.name}</span>
        <button onclick="window.Auth.logout()" class="btn btn-ghost btn-sm" style="padding: 0.2rem 0.5rem; margin-left: 0.5rem;" title="Sign Out" aria-label="Sign Out">✕</button>
      </div>
    `;
  } else {
    userContainer.innerHTML = `
      <a href="login.html" class="btn btn-outline btn-sm">Sign In</a>
      <a href="login.html" class="btn btn-primary btn-sm">Get Started</a>
    `;
  }
}

// Mobile Hamburger Menu Setup
function initMobileMenu() {
  const menuBtn = document.getElementById('mobile-menu-btn');
  const navLinks = document.querySelector('.nav-links');

  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('nav-open');
      menuBtn.setAttribute('aria-expanded', isOpen);
      menuBtn.innerHTML = isOpen ? '✕' : '☰';
    });

    // Close on navigation click
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('nav-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.innerHTML = '☰';
      });
    });
  }
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
  syncUserNavigation();
  initMobileMenu();
});

window.showToast = showToast;
window.populateDocumentSelectors = populateDocumentSelectors;
