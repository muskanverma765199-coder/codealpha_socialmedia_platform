import { api, API_ROOT } from './api.js';
import { state } from './state.js';
import { createPostCard } from './feed.js';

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

export async function renderProfile(container, params) {
  const currentUser = state.getUser();
  const username = params.username || currentUser.username;
  const isSelf = username === currentUser.username;

  container.innerHTML = `
    <div style="padding: 24px; text-align: center;">
      <div class="skeleton" style="width: 80px; height: 80px; border-radius: 50%; margin: 0 auto 16px;"></div>
      <div class="skeleton" style="width: 150px; height: 20px; border-radius: 4px; margin: 0 auto;"></div>
    </div>
  `;

  try {
    const { user, posts, postCount } = await api.get(`/users/${username}`);
    const authorAvatar = user.avatar ? `${API_ROOT}${user.avatar}` : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150';
    
    const isFollowing = user.followers.some(f => String(f._id || f) === String(currentUser._id || currentUser.id));

    const verifyIcon = user.isVerified ? `
      <span class="verified-badge" title="Verified Creator" style="margin-left: 4px;">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" style="width: 16px; height: 16px;">
          <path fill-rule="evenodd" d="M8.603 3.799A4.49 4.49 0 0 1 12 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 0 1 3.498 1.307 4.491 4.491 0 0 1 1.307 3.497A4.49 4.49 0 0 1 21.75 12a4.49 4.49 0 0 1-1.549 3.397 4.491 4.491 0 0 1-1.307 3.498 4.49 4.49 0 0 1-3.497 1.307A4.49 4.49 0 0 1 12 21.75a4.49 4.49 0 0 1-3.397-1.549 4.49 4.49 0 0 1-3.498-1.307 4.491 4.491 0 0 1-1.307-3.497A4.49 4.49 0 0 1 2.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 0 1 1.307-3.497 4.49 4.49 0 0 1 3.497-1.307Zm7.007 6.387a.75.75 0 0 0-1.06-1.061l-3.894 3.893-1.948-1.947a.75.75 0 0 0-1.061 1.06l2.478 2.478a.75.75 0 0 0 1.062 0l4.418-4.417Z" clip-rule="evenodd" />
        </svg>
      </span>
    ` : '';

    container.innerHTML = `
      <div class="profile-info-container page-fade-in">
        <div class="profile-main-row">
          <div class="profile-avatar-wrapper" id="profile-avatar-wrapper">
            <img src="${authorAvatar}" class="profile-avatar" id="profile-info-avatar" alt="${user.username}">
          </div>
          <div class="profile-stats-row">
            <div class="stat-item">
              <span class="stat-number">${postCount}</span>
              <span class="stat-label">posts</span>
            </div>
            <div class="stat-item" id="followers-trigger-btn">
              <span class="stat-number" id="followers-count-val">${user.followers.length}</span>
              <span class="stat-label">followers</span>
            </div>
            <div class="stat-item" id="following-trigger-btn">
              <span class="stat-number" id="following-count-val">${user.following.length}</span>
              <span class="stat-label">following</span>
            </div>
          </div>
        </div>

        <div class="profile-meta-row">
          <h2 class="profile-name">${user.fullName || user.username} ${verifyIcon}</h2>
          <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 2px;">@${user.username}</p>
          ${user.bio ? `<p class="profile-bio">${user.bio}</p>` : ''}
          ${user.website ? `<a href="${user.website}" target="_blank" rel="noopener" class="profile-website">${user.website.replace(/^https?:\/\//, '')}</a>` : ''}
        </div>

        <div class="profile-actions-row">
          ${isSelf ? `
            <button class="profile-btn" id="edit-profile-btn">Edit Profile</button>
          ` : `
            <button class="profile-btn ${isFollowing ? '' : 'primary'}" id="follow-toggle-btn">
              ${isFollowing ? 'Following' : 'Follow'}
            </button>
          `}
        </div>
      </div>

      <!-- Tab selectors for posts/saved -->
      ${isSelf ? `
        <div style="display: flex; border-bottom: 1px solid var(--border-color-light); background-color: var(--bg-secondary);">
          <div class="profile-tab active" id="tab-posts-btn" style="flex: 1; text-align: center; padding: 12px; font-weight: 600; cursor: pointer; border-bottom: 2px solid var(--text-primary);">Posts</div>
          <div class="profile-tab" id="tab-saved-btn" style="flex: 1; text-align: center; padding: 12px; font-weight: 600; cursor: pointer; color: var(--text-secondary);">Saved</div>
        </div>
      ` : ''}

      <!-- Grid view of posts -->
      <div class="media-grid" id="profile-posts-grid"></div>

      <!-- Empty state -->
      <div id="profile-empty-state" style="display: none; text-align: center; padding: 48px 24px; color: var(--text-secondary);">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.2" stroke="currentColor" style="width: 48px; height: 48px; margin: 0 auto 12px;">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
        </svg>
        <p>No Posts Yet</p>
      </div>

      <!-- Edit profile Modal wrapper (Dynamic injection) -->
      <div id="edit-profile-modal-anchor"></div>
    `;

    // Render Posts Grid items
    const grid = document.getElementById('profile-posts-grid');
    const emptyState = document.getElementById('profile-empty-state');

    const renderGridItems = (items) => {
      grid.innerHTML = '';
      if (items.length === 0) {
        emptyState.style.display = 'block';
        return;
      }
      emptyState.style.display = 'none';

      items.forEach(post => {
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
        ` : `<img src="${mediaUrl}" alt="profile grid post" loading="lazy">`;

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
          // Open details overlay or inline full post view
          openPostDetailOverlay(post._id);
        });

        grid.appendChild(item);
      });
    };

    renderGridItems(posts);

    // Follower/Following List popups
    const openUserListModal = async (title, endpoint) => {
      const modal = document.getElementById('user-list-modal');
      const titleSpan = document.getElementById('user-list-title');
      const itemsContainer = document.getElementById('user-list-items-container');

      titleSpan.textContent = title;
      itemsContainer.innerHTML = `<div style="padding: 24px; text-align: center;"><div class="skeleton" style="width: 32px; height: 32px; border-radius: 50%; margin: 0 auto;"></div></div>`;
      modal.classList.add('active');

      try {
        const users = await api.get(endpoint);
        itemsContainer.innerHTML = '';
        if (users.length === 0) {
          itemsContainer.innerHTML = `<div style="padding: 32px 16px; text-align: center; color: var(--text-tertiary);">No users found</div>`;
          return;
        }

        users.forEach(u => {
          const uAvatar = u.avatar ? `${API_ROOT}${u.avatar}` : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150';
          const row = document.createElement('div');
          row.style.display = 'flex';
          row.style.alignItems = 'center';
          row.style.justifyContent = 'space-between';
          row.style.padding = '10px 16px';
          
          row.innerHTML = `
            <div style="display: flex; align-items: center; gap: 12px; cursor: pointer;">
              <img src="${uAvatar}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover;">
              <div>
                <div style="font-weight: 700; font-size: 13.5px;">${u.username}</div>
                <div style="font-size: 11px; color: var(--text-secondary);">${u.fullName || ''}</div>
              </div>
            </div>
          `;
          
          row.querySelector('div').addEventListener('click', () => {
            modal.classList.remove('active');
            window.appRouter.navigate(`/profile/${u.username}`);
          });

          itemsContainer.appendChild(row);
        });
      } catch (err) {
        itemsContainer.innerHTML = `<div style="padding: 16px; text-align: center; color: var(--danger-color);">${err.message}</div>`;
      }
    };

    document.getElementById('user-list-close-btn').addEventListener('click', () => {
      document.getElementById('user-list-modal').classList.remove('active');
    });

    document.getElementById('followers-trigger-btn').addEventListener('click', () => {
      openUserListModal('Followers', `/users/${user._id}/followers`);
    });

    document.getElementById('following-trigger-btn').addEventListener('click', () => {
      openUserListModal('Following', `/users/${user._id}/following`);
    });

    // Handle Follow/Unfollow action
    if (!isSelf) {
      const followBtn = document.getElementById('follow-toggle-btn');
      followBtn.addEventListener('click', async () => {
        try {
          const res = await api.post(`/users/${user._id}/follow`);
          const countVal = document.getElementById('followers-count-val');
          let currentVal = parseInt(countVal.textContent);

          if (res.following) {
            followBtn.textContent = 'Following';
            followBtn.classList.remove('primary');
            countVal.textContent = currentVal + 1;
            showToast('Followed successfully', 'success');
          } else {
            followBtn.textContent = 'Follow';
            followBtn.classList.add('primary');
            countVal.textContent = currentVal - 1;
            showToast('Unfollowed successfully', 'success');
          }
        } catch (err) {
          showToast(err.message || 'Error updating relationship');
        }
      });
    }

    // Tabs switching for Current User profile
    if (isSelf) {
      const tabPosts = document.getElementById('tab-posts-btn');
      const tabSaved = document.getElementById('tab-saved-btn');

      tabPosts.addEventListener('click', () => {
        tabPosts.classList.add('active');
        tabPosts.style.borderBottom = '2px solid var(--text-primary)';
        tabPosts.style.color = 'var(--text-primary)';

        tabSaved.classList.remove('active');
        tabSaved.style.borderBottom = 'none';
        tabSaved.style.color = 'var(--text-secondary)';
        renderGridItems(posts);
      });

      tabSaved.addEventListener('click', async () => {
        tabSaved.classList.add('active');
        tabSaved.style.borderBottom = '2px solid var(--text-primary)';
        tabSaved.style.color = 'var(--text-primary)';

        tabPosts.classList.remove('active');
        tabPosts.style.borderBottom = 'none';
        tabPosts.style.color = 'var(--text-secondary)';

        grid.innerHTML = `<div style="grid-column: span 3; padding: 24px; text-align: center;"><div class="skeleton" style="width: 32px; height: 32px; border-radius: 50%; margin: 0 auto;"></div></div>`;
        try {
          const savedItems = await api.get('/users/saved');
          renderGridItems(savedItems);
        } catch (err) {
          showToast(err.message || 'Error loading saved items');
        }
      });
    }

    // Edit Profile Modal
    if (isSelf) {
      document.getElementById('edit-profile-btn').addEventListener('click', () => {
        const modalAnchor = document.getElementById('edit-profile-modal-anchor');
        modalAnchor.innerHTML = `
          <div class="modal-overlay active" id="edit-profile-overlay">
            <div class="modal-content">
              <div class="modal-header">
                <span class="modal-title">Edit Profile</span>
                <span class="icon-btn" id="edit-profile-close-btn">&times;</span>
              </div>
              
              <form id="edit-profile-form" style="padding: 20px; display: flex; flex-direction: column; gap: 14px;">
                
                <div style="display: flex; align-items: center; gap: 16px;">
                  <img src="${authorAvatar}" style="width: 56px; height: 56px; border-radius: 50%; object-fit: cover;" id="edit-avatar-preview">
                  <div style="display: flex; flex-direction: column;">
                    <span style="font-weight: 700; font-size: 13.5px;">${user.username}</span>
                    <label for="edit-avatar-input" style="color: var(--accent-color); font-size: 13px; font-weight: 600; cursor: pointer; margin-top: 2px;">Change profile photo</label>
                    <input type="file" id="edit-avatar-input" accept="image/*" style="display: none;">
                  </div>
                </div>

                <div class="form-group">
                  <label style="font-size: 12px; font-weight: 600; color: var(--text-secondary); display: block; margin-bottom: 4px;">Name</label>
                  <input type="text" id="edit-name" class="form-input" value="${user.fullName || ''}" placeholder="Full Name">
                </div>

                <div class="form-group">
                  <label style="font-size: 12px; font-weight: 600; color: var(--text-secondary); display: block; margin-bottom: 4px;">Website</label>
                  <input type="text" id="edit-web" class="form-input" value="${user.website || ''}" placeholder="Website">
                </div>

                <div class="form-group">
                  <label style="font-size: 12px; font-weight: 600; color: var(--text-secondary); display: block; margin-bottom: 4px;">Bio</label>
                  <textarea id="edit-bio" class="form-input" style="height: 80px; resize: none; padding: 8px 12px;" placeholder="Write a bio...">${user.bio || ''}</textarea>
                </div>

                <button type="submit" class="btn-primary" style="margin-top: 8px;">Save Settings</button>
              </form>

            </div>
          </div>
        `;

        const overlay = document.getElementById('edit-profile-overlay');
        const fileInput = document.getElementById('edit-avatar-input');
        const form = document.getElementById('edit-profile-form');
        
        let avatarFile = null;

        fileInput.addEventListener('change', () => {
          const file = fileInput.files[0];
          if (file) {
            avatarFile = file;
            document.getElementById('edit-avatar-preview').src = URL.createObjectURL(file);
          }
        });

        // Submit form handler
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fullName = document.getElementById('edit-name').value.trim();
          const website = document.getElementById('edit-web').value.trim();
          const bio = document.getElementById('edit-bio').value.trim();

          const formData = new FormData();
          formData.append('fullName', fullName);
          formData.append('website', website);
          formData.append('bio', bio);
          if (avatarFile) {
            formData.append('avatar', avatarFile);
          }

          try {
            const updated = await api.put('/users/profile', formData, true);
            state.setUser(updated.user);
            showToast('Profile updated!', 'success');
            overlay.remove();
            
            // Re-render whole profile view to display fresh avatar & info
            renderProfile(container, params);
            
            // Update app header avatar
            const headAvatar = document.getElementById('nav-user-avatar');
            if (headAvatar && updated.user.avatar) {
              headAvatar.src = `${API_ROOT}${updated.user.avatar}`;
            }
          } catch (err) {
            showToast(err.message || 'Error updating settings');
          }
        });

        document.getElementById('edit-profile-close-btn').onclick = () => overlay.remove();
      });
    }

  } catch (err) {
    container.innerHTML = `<div style="padding: 48px; text-align: center; color: var(--danger-color);">${err.message}</div>`;
  }
}

// Inline post detail overlay helper
function openPostDetailOverlay(postId) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay active';
  overlay.style.zIndex = '3000';
  overlay.innerHTML = `
    <div class="modal-content" style="max-width: var(--max-width); padding: 0;">
      <div class="modal-header">
        <span class="modal-title">Post</span>
        <span class="icon-btn" id="post-detail-close">&times;</span>
      </div>
      <div id="post-detail-card-mount"></div>
    </div>
  `;

  document.body.appendChild(overlay);

  const mountCard = async () => {
    try {
      const post = await api.get(`/posts/${postId}`);
      const card = createPostCard(post);
      document.getElementById('post-detail-card-mount').appendChild(card);
    } catch (err) {
      document.getElementById('post-detail-card-mount').innerHTML = `
        <div style="padding: 24px; text-align: center; color: var(--danger-color);">${err.message}</div>
      `;
    }
  };

  mountCard();

  const close = () => overlay.remove();
  overlay.querySelector('#post-detail-close').onclick = close;
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
}
