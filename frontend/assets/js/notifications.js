import { api, API_ROOT } from './api.js';

export async function renderNotifications(container) {
  container.innerHTML = `
    <div style="padding: 16px;" class="page-fade-in">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;">
        <h2 style="font-size: 18px; font-weight: 700;">Notifications</h2>
        <button id="clear-notifications-btn" style="font-size: 13px; font-weight: 600; color: var(--accent-color); cursor: pointer;">
          Mark all as read
        </button>
      </div>

      <div id="notifications-list-container" style="display: flex; flex-direction: column; gap: 8px;">
        <div style="padding: 24px; text-align: center;"><div class="skeleton" style="width: 32px; height: 32px; border-radius: 50%; margin: 0 auto;"></div></div>
      </div>

      <!-- Empty state -->
      <div id="notifications-empty-state" style="display: none; text-align: center; padding: 48px 24px; color: var(--text-secondary);">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.2" stroke="currentColor" style="width: 48px; height: 48px; margin: 0 auto 12px;">
          <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
        </svg>
        <p>No new notifications</p>
      </div>
    </div>
  `;

  const list = document.getElementById('notifications-list-container');
  const emptyState = document.getElementById('notifications-empty-state');
  const clearBtn = document.getElementById('clear-notifications-btn');

  const loadNotifications = async () => {
    try {
      const items = await api.get('/notifications');
      list.innerHTML = '';

      if (items.length === 0) {
        emptyState.style.display = 'block';
        clearBtn.style.display = 'none';
        return;
      }
      emptyState.style.display = 'none';
      clearBtn.style.display = 'block';

      items.forEach(item => {
        const itemAvatar = item.sender.avatar ? `${API_ROOT}${item.sender.avatar}` : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150';
        
        let textContent = '';
        if (item.type === 'like') textContent = 'liked your post.';
        else if (item.type === 'comment') textContent = `commented on your post: "${item.message}"`;
        else if (item.type === 'follow') textContent = 'started following you.';

        const date = new Date(item.createdAt);
        const timeStr = formatNotificationTime(date);

        const row = document.createElement('div');
        row.className = `notification-item ${item.read ? '' : 'unread'} page-fade-in`;
        row.style.borderRadius = 'var(--border-radius-md)';
        row.style.marginBottom = '4px';

        row.innerHTML = `
          <div class="notification-left">
            <img src="${itemAvatar}" class="notification-avatar" alt="${item.sender.username}">
            <div class="notification-text">
              <span class="notification-username" style="cursor: pointer;">${item.sender.username}</span>
              <span>${textContent}</span>
              <span class="notification-meta">${timeStr}</span>
            </div>
          </div>
          
          <!-- Post preview image if comment/like -->
          ${item.post ? `
            <img src="${API_ROOT}${item.post.mediaUrl}" class="notification-post-preview" alt="post thumbnail">
          ` : ''}
        `;

        // Direct clicks to profile page
        row.querySelector('.notification-username').addEventListener('click', () => {
          window.appRouter.navigate(`/profile/${item.sender.username}`);
        });

        // Click thumbnail to go to author's profile (or show post)
        if (item.post) {
          row.querySelector('.notification-post-preview').addEventListener('click', () => {
            window.appRouter.navigate('/profile'); // Redirects to self profile tab (since they liked self post)
          });
        }

        list.appendChild(row);
      });
    } catch (err) {
      list.innerHTML = `<div style="padding: 16px; text-align: center; color: var(--danger-color);">${err.message}</div>`;
    }
  };

  await loadNotifications();

  // Mark all read button trigger
  clearBtn.addEventListener('click', async () => {
    try {
      await api.put('/notifications/read');
      loadNotifications();
      // Reset indicator badge
      const badge = document.getElementById('notification-badge');
      if (badge) {
        badge.style.display = 'none';
        badge.textContent = '0';
      }
    } catch (err) {
      console.error(err);
    }
  });
}

function formatNotificationTime(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  let interval = Math.floor(seconds / 31536000);
  if (interval >= 1) return `${interval}y`;
  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) return `${interval}mo`;
  interval = Math.floor(seconds / 86400);
  if (interval >= 1) return `${interval}d`;
  interval = Math.floor(seconds / 3600);
  if (interval >= 1) return `${interval}h`;
  interval = Math.floor(seconds / 60);
  if (interval >= 1) return `${interval}m`;
  return 'now';
}
