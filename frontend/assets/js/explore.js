import { api, API_ROOT } from './api.js';

// Display Toast helper
function showToast(message, type = 'error') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span>${message}</span>
    <span class="toast-close">&times;</span>
  `;
  container.appendChild(toast);
  toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
  setTimeout(() => toast.remove(), 4000);
}

export async function renderExplore(container) {
  container.innerHTML = `
    <div style="padding: 16px;" class="page-fade-in">
      <!-- Search Input Container -->
      <div style="position: relative; margin-bottom: 16px;">
        <input type="text" id="explore-search-input" class="form-input" placeholder="Search creators..." style="padding-left: 36px; border-radius: var(--border-radius-md);">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" style="position: absolute; left: 12px; top: 12px; width: 18px; height: 18px; color: var(--text-tertiary);">
          <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.637 10.637Z" />
        </svg>
      </div>

      <!-- Search results list overlay -->
      <div id="search-results-mount" style="display: none; background-color: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: var(--border-radius-md); max-height: 300px; overflow-y: auto; margin-bottom: 16px; box-shadow: var(--shadow-sm);"></div>

      <!-- Grid header -->
      <h3 style="font-size: 14px; font-weight: 700; color: var(--text-secondary); margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Explore posts</h3>

      <!-- Explore grid container -->
      <div class="media-grid" id="explore-posts-grid"></div>

      <!-- Empty state -->
      <div id="explore-empty-state" style="display: none; text-align: center; padding: 48px 24px; color: var(--text-secondary);">
        <p>No posts available in Explore right now.</p>
      </div>
    </div>
  `;

  const searchInput = document.getElementById('explore-search-input');
  const searchMount = document.getElementById('search-results-mount');
  const grid = document.getElementById('explore-posts-grid');
  const emptyState = document.getElementById('explore-empty-state');

  // Load explore posts
  grid.innerHTML = `<div style="grid-column: span 3; padding: 24px; text-align: center;"><div class="skeleton" style="width: 32px; height: 32px; border-radius: 50%; margin: 0 auto;"></div></div>`;
  
  try {
    const posts = await api.get('/posts/explore');
    grid.innerHTML = '';
    
    if (posts.length === 0) {
      emptyState.style.display = 'block';
      return;
    }
    emptyState.style.display = 'none';

    posts.forEach(post => {
      const item = document.createElement('div');
      item.className = 'grid-item page-fade-in';
      
      const mediaUrl = `${API_ROOT}${post.mediaUrl}`;
      const mediaHTML = post.mediaType === 'video' ? `
        <video src="${mediaUrl}" muted playsinline></video>
        <div class="grid-item-badge">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" style="width: 14px; height: 14px;">
            <path d="M6.3 2.841A1.5 1.5 0 0 0 4 4.11v11.78a1.5 1.5 0 0 0 2.3 1.269l9.324-5.89a1.5 1.5 0 0 0 0-2.538L6.3 2.84Z" />
          </svg>
        </div>
      ` : `<img src="${mediaUrl}" alt="explore post" loading="lazy">`;

      item.innerHTML = `
        ${mediaHTML}
        <div class="grid-item-overlay">
          <div class="grid-item-metric">
            <span>❤️</span> <span>${post.likes.length}</span>
          </div>
          <div class="grid-item-metric">
            <span>💬</span> <span>${post.comments.length}</span>
          </div>
        </div>
      `;

      item.addEventListener('click', () => {
        // Simple redirect to profile or view detail card. Let's redirect to author profile
        window.appRouter.navigate(`/profile/${post.author.username}`);
      });

      grid.appendChild(item);
    });

  } catch (err) {
    grid.innerHTML = `<div style="grid-column: span 3; padding: 24px; text-align: center; color: var(--danger-color);">${err.message}</div>`;
  }

  // Handle live search typing with simple debounce/timeout
  let searchTimeout = null;
  searchInput.addEventListener('input', () => {
    if (searchTimeout) clearTimeout(searchTimeout);
    
    const query = searchInput.value.trim();
    if (!query) {
      searchMount.style.display = 'none';
      searchMount.innerHTML = '';
      return;
    }

    searchTimeout = setTimeout(async () => {
      try {
        const users = await api.get(`/users/search?q=${encodeURIComponent(query)}`);
        searchMount.innerHTML = '';
        
        if (users.length === 0) {
          searchMount.innerHTML = `<div style="padding: 16px; text-align: center; color: var(--text-tertiary); font-size: 13px;">No accounts found</div>`;
          searchMount.style.display = 'block';
          return;
        }

        users.forEach(u => {
          const uAvatar = u.avatar ? `${API_ROOT}${u.avatar}` : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150';
          const row = document.createElement('div');
          row.style.display = 'flex';
          row.style.alignItems = 'center';
          row.style.gap = '12px';
          row.style.padding = '12px 16px';
          row.style.cursor = 'pointer';
          row.style.borderBottom = '1px solid var(--border-color-light)';
          
          row.innerHTML = `
            <img src="${uAvatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
            <div>
              <div style="font-weight: 700; font-size: 13px;">${u.username}</div>
              <div style="font-size: 11px; color: var(--text-secondary);">${u.fullName || ''}</div>
            </div>
          `;

          row.addEventListener('click', () => {
            searchMount.style.display = 'none';
            searchInput.value = '';
            window.appRouter.navigate(`/profile/${u.username}`);
          });

          searchMount.appendChild(row);
        });

        searchMount.style.display = 'block';
      } catch (err) {
        showToast(err.message || 'Error searching users');
      }
    }, 300);
  });

  // Hide search mount when clicking elsewhere
  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !searchMount.contains(e.target)) {
      searchMount.style.display = 'none';
    }
  });
}
