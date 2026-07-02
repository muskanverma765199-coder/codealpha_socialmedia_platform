import { Router } from './router.js';
import { api, API_ROOT } from './api.js';
import { state } from './state.js';
import { renderFeed } from './feed.js';
import { renderExplore } from './explore.js';
import { renderUpload } from './upload.js';
import { renderNotifications } from './notifications.js';
import { renderProfile } from './profile.js';

// Verify token on app launch
async function checkAuthSession() {
  const token = localStorage.getItem('pixora_token');
  if (!token) {
    window.location.href = 'index.html';
    return;
  }

  try {
    const user = await api.get('/auth/me');
    state.setUser(user);
    
    // Update navigation profile avatar picture
    const avatarImg = document.getElementById('nav-user-avatar');
    if (avatarImg && user.avatar) {
      avatarImg.src = `${API_ROOT}${user.avatar}`;
    }

    // Connect real-time events socket
    initSocketConnection(user._id || user.id);
  } catch (err) {
    console.error('Session validation failed:', err);
    localStorage.removeItem('pixora_token');
    localStorage.removeItem('pixora_user');
    window.location.href = 'index.html';
  }
}

// Socket io real-time notifications
function initSocketConnection(userId) {
  if (typeof io !== 'undefined') {
    const socket = io('http://localhost:5000');
    socket.emit('userOnline', userId);

    socket.on(`notification:${userId}`, (data) => {
      // Show dynamic notification badge indicator
      const badge = document.getElementById('notification-badge');
      if (badge) {
        badge.style.display = 'block';
        const currentCount = parseInt(badge.textContent) || 0;
        badge.textContent = currentCount + 1;
      }
      showToastNotification(`New interaction from @${data.sender.username}`);
    });
  }
}

// Display top-bar dynamic toast message
function showToastNotification(message) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast success';
  toast.innerHTML = `
    <span>${message}</span>
    <span class="toast-close">&times;</span>
  `;
  container.appendChild(toast);
  toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
  setTimeout(() => toast.remove(), 4000);
}

// Define SPA Routes
const routes = [
  { path: '/', render: renderFeed },
  { path: '/explore', render: renderExplore },
  { path: '/upload', render: renderUpload },
  { path: '/notifications', render: renderNotifications },
  { path: '/profile', render: renderProfile },
  { path: '/profile/:username', render: renderProfile }
];

document.addEventListener('DOMContentLoaded', async () => {
  // 1. Theme selection toggles
  const themeToggle = document.getElementById('theme-toggle-btn');
  const sunIcon = document.getElementById('theme-sun-icon');
  const moonIcon = document.getElementById('theme-moon-icon');

  const updateThemeUI = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pixora-theme', theme);
    if (theme === 'dark') {
      sunIcon.style.display = 'block';
      moonIcon.style.display = 'none';
    } else {
      sunIcon.style.display = 'none';
      moonIcon.style.display = 'block';
    }
  };

  const currentTheme = localStorage.getItem('pixora-theme') || 'dark';
  updateThemeUI(currentTheme);

  themeToggle.addEventListener('click', () => {
    const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    updateThemeUI(nextTheme);
  });

  // 2. Logout trigger
  document.getElementById('logout-btn').addEventListener('click', () => {
    if (confirm('Log out from Pixora?')) {
      state.setUser(null);
      window.location.href = 'index.html';
    }
  });

  // Logo home navigate shortcut
  document.getElementById('header-logo-btn').addEventListener('click', () => {
    window.appRouter.navigate('/');
  });

  // Validate active auth tokens
  await checkAuthSession();

  // 3. Mount router viewport
  const outlet = document.getElementById('main-content-frame');
  window.appRouter = new Router(routes, outlet);

  // Load active tab initially
  window.appRouter.handleRouteChange();

  // 4. Attach bottom navigation buttons links
  document.querySelectorAll('.bottom-nav .nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const path = item.getAttribute('data-path');
      if (path === '/profile') {
        const selfUser = state.getUser();
        window.appRouter.navigate(`/profile/${selfUser.username}`);
      } else {
        window.appRouter.navigate(path);
      }
    });
  });

  // Poll for notification counts every 20 seconds
  setInterval(async () => {
    const token = localStorage.getItem('pixora_token');
    if (!token) return;
    try {
      const list = await api.get('/notifications');
      const unreadCount = list.filter(n => !n.read).length;
      const badge = document.getElementById('notification-badge');
      if (badge) {
        if (unreadCount > 0) {
          badge.style.display = 'block';
          badge.textContent = unreadCount;
        } else {
          badge.style.display = 'none';
        }
      }
    } catch {}
  }, 20000);
});
