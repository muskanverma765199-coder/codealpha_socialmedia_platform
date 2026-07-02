import { api, API_ROOT } from './api.js';
import { state } from './state.js';
import { renderStoryBar, openStories } from './stories.js';

let feedPage = 1;
let feedLoading = false;
let feedEnded = false;
let scrollObserver = null;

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

export async function renderFeed(container) {
  feedPage = 1;
  feedLoading = false;
  feedEnded = false;

  container.innerHTML = `
    <!-- Stories Container -->
    <div id="stories-feed-bar" class="stories-bar"></div>
    
    <!-- Feed Posts List -->
    <div id="posts-feed-list" style="margin-top: 8px;"></div>
    
    <!-- Skeleton loader -->
    <div id="feed-skeleton-loader" style="display: none; padding: 16px;">
      <div class="post-card" style="box-shadow: none; border: none;">
        <div class="post-header" style="padding: 12px 0;">
          <div class="skeleton" style="width: 40px; height: 40px; border-radius: 50%;"></div>
          <div class="skeleton" style="width: 120px; height: 16px; border-radius: 4px; margin-left: 12px; flex: 1;"></div>
        </div>
        <div class="skeleton" style="width: 100%; aspect-ratio: 1; border-radius: 8px;"></div>
      </div>
    </div>

    <!-- Empty Feed State -->
    <div id="empty-feed-state" style="display: none; text-align: center; padding: 48px 24px;">
      <div style="font-size: 48px; margin-bottom: 16px;">👋</div>
      <h3 style="font-weight: 700; margin-bottom: 8px;">Welcome to Pixora</h3>
      <p style="color: var(--text-secondary); font-size: 14px; margin-bottom: 24px;">
        Find users in Explore and follow them to see their posts and stories.
      </p>
      <button class="btn-primary" id="go-explore-btn" style="display: inline-flex; width: auto; padding: 0 24px;">
        Explore Pixora
      </button>
    </div>
    
    <!-- Infinite scroll trigger anchor -->
    <div id="feed-scroll-anchor" style="height: 10px;"></div>
  `;

  document.getElementById('go-explore-btn')?.addEventListener('click', () => {
    window.appRouter.navigate('/explore');
  });

  // Render stories bar first
  await renderStoryBar(document.getElementById('stories-feed-bar'));

  // Load feed items
  await loadFeedItems();

  // Wire Intersection Observer for infinite scrolling
  if (scrollObserver) scrollObserver.disconnect();
  scrollObserver = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && !feedLoading && !feedEnded) {
      loadFeedItems();
    }
  }, { rootMargin: '200px' });

  const anchor = document.getElementById('feed-scroll-anchor');
  if (anchor) scrollObserver.observe(anchor);
}

async function loadFeedItems() {
  if (feedLoading || feedEnded) return;
  feedLoading = true;
  const skeleton = document.getElementById('feed-skeleton-loader');
  const postsList = document.getElementById('posts-feed-list');
  const emptyState = document.getElementById('empty-feed-state');

  if (skeleton) skeleton.style.display = 'block';

  try {
    const posts = await api.get(`/posts/feed?page=${feedPage}&limit=6`);
    if (skeleton) skeleton.style.display = 'none';

    if (posts.length === 0) {
      if (feedPage === 1) {
        if (emptyState) emptyState.style.display = 'block';
      }
      feedEnded = true;
      feedLoading = false;
      return;
    }

    posts.forEach(post => {
      const card = createPostCard(post);
      postsList.appendChild(card);
    });

    feedPage++;
  } catch (err) {
    if (skeleton) skeleton.style.display = 'none';
    showToast(err.message || 'Error loading feed');
  } finally {
    feedLoading = false;
  }
}

// Function to construct a premium post card
export function createPostCard(post) {
  const card = document.createElement('article');
  card.className = 'post-card page-fade-in';
  card.id = `post-card-${post._id}`;

  const currentUserId = state.getUser()?._id || state.getUser()?.id;
  const isLiked = post.likes.includes(currentUserId);
  
  const savedList = state.getUser()?.savedPosts || [];
  const isSaved = savedList.includes(post._id);

  const authorAvatar = post.author.avatar ? `${API_ROOT}${post.author.avatar}` : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150';
  const postMedia = `${API_ROOT}${post.mediaUrl}`;
  const verifyIcon = post.author.isVerified ? `
    <span class="verified-badge" title="Verified Creator">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" style="width: 15px; height: 15px;">
        <path fill-rule="evenodd" d="M8.603 3.799A4.49 4.49 0 0 1 12 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 0 1 3.498 1.307 4.491 4.491 0 0 1 1.307 3.497A4.49 4.49 0 0 1 21.75 12a4.49 4.49 0 0 1-1.549 3.397 4.491 4.491 0 0 1-1.307 3.498 4.49 4.49 0 0 1-3.497 1.307A4.49 4.49 0 0 1 12 21.75a4.49 4.49 0 0 1-3.397-1.549 4.49 4.49 0 0 1-3.498-1.307 4.491 4.491 0 0 1-1.307-3.497A4.49 4.49 0 0 1 2.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 0 1 1.307-3.497 4.49 4.49 0 0 1 3.497-1.307Zm7.007 6.387a.75.75 0 0 0-1.06-1.061l-3.894 3.893-1.948-1.947a.75.75 0 0 0-1.061 1.06l2.478 2.478a.75.75 0 0 0 1.062 0l4.418-4.417Z" clip-rule="evenodd" />
      </svg>
    </span>
  ` : '';

  const mediaHTML = post.mediaType === 'video' ? `
    <video src="${postMedia}" class="post-media" loop muted playsinline autoplay></video>
  ` : `
    <img src="${postMedia}" class="post-media" loading="lazy" alt="Pixora post">
  `;

  // Time formatting helper
  const postDate = new Date(post.createdAt);
  const diffTime = Math.abs(new Date() - postDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  let timeStr = `${diffDays} days ago`;
  if (diffDays <= 1) {
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
    timeStr = diffHours <= 1 ? 'Just now' : `${diffHours}h ago`;
  }

  card.innerHTML = `
    <!-- Header -->
    <div class="post-header">
      <div class="post-author" style="cursor: pointer;" id="author-info-${post._id}">
        <img src="${authorAvatar}" alt="${post.author.username}" class="post-author-avatar">
        <div class="post-author-info">
          <span class="post-author-name">${post.author.username} ${verifyIcon}</span>
          ${post.location ? `<span class="post-location">${post.location}</span>` : ''}
        </div>
      </div>
      <div class="icon-btn" id="post-options-${post._id}">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="width: 20px; height: 20px;">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM12.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM18.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
        </svg>
      </div>
    </div>

    <!-- Media Area -->
    <div class="post-media-container ${post.aspectRatio || 'square'}" id="media-viewport-${post._id}">
      ${mediaHTML}
      <div class="double-tap-heart" id="double-tap-heart-${post._id}">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" style="width: 80px; height: 80px;">
          <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
        </svg>
      </div>
    </div>

    <!-- Actions -->
    <div class="post-actions">
      <div class="post-actions-left">
        <button class="action-btn ${isLiked ? 'liked' : ''}" id="like-btn-${post._id}" title="Like">
          <svg xmlns="http://www.w3.org/2000/svg" fill="${isLiked ? 'currentColor' : 'none'}" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" style="width: 24px; height: 24px;">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
          </svg>
        </button>
        <button class="action-btn" id="comment-btn-${post._id}" title="Comment">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" style="width: 24px; height: 24px;">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 0 1-.92 1.786c-.082.095-.082.235-.008.317.075.083.2.095.291.03a6.09 6.09 0 0 0 1.258-.988c.453-.45.96-.641 1.488-.544a9.066 9.066 0 0 0 1.34.1c1.522 0 2.97-.348 4.25-1Z" />
          </svg>
        </button>
      </div>
      
      <button class="action-btn ${isSaved ? 'saved' : ''}" id="save-btn-${post._id}" title="Save">
        <svg xmlns="http://www.w3.org/2000/svg" fill="${isSaved ? 'currentColor' : 'none'}" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" style="width: 24px; height: 24px;">
          <path stroke-linecap="round" stroke-linejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" />
        </svg>
      </button>
    </div>

    <!-- Info -->
    <div class="post-info">
      <div class="likes-count" id="likes-count-${post._id}">${post.likes.length} likes</div>
      <div class="post-caption">
        <span class="post-caption-author" id="caption-author-${post._id}">${post.author.username}</span>
        <span>${post.caption || ''}</span>
      </div>
      
      <!-- Comments preview -->
      <div id="comments-preview-${post._id}">
        ${post.comments.length > 0 ? `
          <div class="view-comments-btn" id="view-comments-trigger-${post._id}">
            View all ${post.comments.length} comments
          </div>
          <div style="font-size: 13px; margin-top: 2px;">
            <strong>${post.comments[post.comments.length - 1].author.username}</strong> 
            ${post.comments[post.comments.length - 1].text}
          </div>
        ` : `
          <div class="view-comments-btn" id="view-comments-trigger-${post._id}" style="color: var(--text-tertiary);">
            Be the first to comment
          </div>
        `}
      </div>

      <div class="post-time" style="margin-top: 6px;">${timeStr}</div>
    </div>
  `;

  // Attach Navigation to user Profile
  const triggerProfile = () => {
    window.appRouter.navigate(`/profile/${post.author.username}`);
  };
  card.querySelector(`#author-info-${post._id}`).addEventListener('click', triggerProfile);
  card.querySelector(`#caption-author-${post._id}`).addEventListener('click', triggerProfile);

  // Attach Like logic
  const likeBtn = card.querySelector(`#like-btn-${post._id}`);
  const likesDisplay = card.querySelector(`#likes-count-${post._id}`);
  
  const handleLikeToggle = async () => {
    try {
      const res = await api.post(`/posts/${post._id}/like`);
      likesDisplay.textContent = `${res.likesCount} likes`;
      if (res.liked) {
        likeBtn.classList.add('liked');
        likeBtn.querySelector('svg').setAttribute('fill', 'currentColor');
      } else {
        likeBtn.classList.remove('liked');
        likeBtn.querySelector('svg').setAttribute('fill', 'none');
      }
    } catch (err) {
      showToast(err.message || 'Error updating like');
    }
  };

  likeBtn.addEventListener('click', handleLikeToggle);

  // Double tap on image/video
  const mediaContainer = card.querySelector(`#media-viewport-${post._id}`);
  let lastTap = 0;
  mediaContainer.addEventListener('click', () => {
    const now = Date.now();
    if (now - lastTap < 300) {
      // Trigger heart animation
      const heart = card.querySelector(`#double-tap-heart-${post._id}`);
      heart.classList.remove('animate');
      void heart.offsetWidth; // Trigger reflow
      heart.classList.add('animate');

      if (!likeBtn.classList.contains('liked')) {
        handleLikeToggle();
      }
    }
    lastTap = now;
  });

  // Attach Save post logic
  const saveBtn = card.querySelector(`#save-btn-${post._id}`);
  saveBtn.addEventListener('click', async () => {
    try {
      const res = await api.post(`/users/save/${post._id}`);
      const currentUser = state.getUser();
      
      let savedPosts = currentUser.savedPosts || [];
      if (res.saved) {
        saveBtn.classList.add('saved');
        saveBtn.querySelector('svg').setAttribute('fill', 'currentColor');
        if (!savedPosts.includes(post._id)) savedPosts.push(post._id);
        showToast('Post saved', 'success');
      } else {
        saveBtn.classList.remove('saved');
        saveBtn.querySelector('svg').setAttribute('fill', 'none');
        savedPosts = savedPosts.filter(id => id !== post._id);
        showToast('Post removed from saved', 'success');
      }
      
      currentUser.savedPosts = savedPosts;
      state.setUser(currentUser);
    } catch (err) {
      showToast(err.message || 'Error saving post');
    }
  });

  // Attach Comments drawer opening
  const triggerComments = () => {
    openCommentsDrawer(post._id);
  };
  card.querySelector(`#comment-btn-${post._id}`).addEventListener('click', triggerComments);
  card.querySelector(`#view-comments-trigger-${post._id}`).addEventListener('click', triggerComments);

  // Options menu (e.g. Delete if authorized)
  card.querySelector(`#post-options-${post._id}`).addEventListener('click', () => {
    const isOwner = currentUserId === post.author._id;
    openOptionsMenu(post._id, isOwner);
  });

  return card;
}

// Comments bottom sheet drawer
let activePostIdForComments = null;

function openCommentsDrawer(postId) {
  activePostIdForComments = postId;
  const drawer = document.getElementById('comments-drawer');
  const container = document.getElementById('comments-list-container');
  const input = document.getElementById('new-comment-input');
  const submitBtn = document.getElementById('submit-comment-btn');

  drawer.classList.add('active');
  container.innerHTML = `<div style="padding: 24px; text-align: center;"><div class="skeleton" style="width: 40px; height: 40px; border-radius: 50%; margin: 0 auto;"></div></div>`;
  
  input.value = '';
  submitBtn.disabled = true;

  // Track text length to activate comment button
  input.oninput = () => {
    submitBtn.disabled = !input.value.trim();
  };

  loadComments(postId);
}

async function loadComments(postId) {
  const container = document.getElementById('comments-list-container');
  try {
    const post = await api.get(`/posts/${postId}`);
    container.innerHTML = '';
    
    if (post.comments.length === 0) {
      container.innerHTML = `
        <div style="padding: 48px 16px; text-align: center; color: var(--text-tertiary);">
          No comments yet. Share your thoughts!
        </div>
      `;
      return;
    }

    const currentUserId = state.getUser()?._id || state.getUser()?.id;

    post.comments.forEach(c => {
      const cAvatar = c.author.avatar ? `${API_ROOT}${c.author.avatar}` : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150';
      const div = document.createElement('div');
      div.className = 'comment-item page-fade-in';
      
      const isDeletable = c.author._id === currentUserId || post.author._id === currentUserId;

      div.innerHTML = `
        <img src="${cAvatar}" class="comment-avatar" alt="${c.author.username}">
        <div class="comment-body">
          <div>
            <span class="comment-author-name">${c.author.username}</span>
            <span>${c.text}</span>
          </div>
          <div class="comment-meta">
            <span>Just now</span>
            ${isDeletable ? `<span class="comment-delete-btn" id="del-comment-${c._id}">Delete</span>` : ''}
          </div>
        </div>
      `;

      if (isDeletable) {
        div.querySelector(`#del-comment-${c._id}`).addEventListener('click', async () => {
          if (confirm('Delete comment?')) {
            try {
              await api.delete(`/posts/${postId}/comments/${c._id}`);
              showToast('Comment deleted', 'success');
              loadComments(postId);
              // Update feed preview counts if post card is visible
              updateFeedCommentsPreview(postId);
            } catch (err) {
              showToast(err.message || 'Error deleting comment');
            }
          }
        });
      }

      container.appendChild(div);
    });

  } catch (err) {
    container.innerHTML = `<div style="padding: 24px; text-align: center; color: var(--danger-color);">${err.message}</div>`;
  }
}

// Wire comment drawer submit
document.getElementById('submit-comment-btn').addEventListener('click', async () => {
  const input = document.getElementById('new-comment-input');
  const text = input.value.trim();
  if (!text || !activePostIdForComments) return;

  try {
    await api.post(`/posts/${activePostIdForComments}/comments`, { text });
    input.value = '';
    document.getElementById('submit-comment-btn').disabled = true;
    loadComments(activePostIdForComments);
    updateFeedCommentsPreview(activePostIdForComments);
  } catch (err) {
    showToast(err.message || 'Error posting comment');
  }
});

// Close comment drawer on handle click
document.getElementById('comments-drawer-close').addEventListener('click', () => {
  document.getElementById('comments-drawer').classList.remove('active');
});

async function updateFeedCommentsPreview(postId) {
  const card = document.getElementById(`post-card-${postId}`);
  if (!card) return;

  try {
    const post = await api.get(`/posts/${postId}`);
    const previewContainer = card.querySelector(`#comments-preview-${postId}`);
    if (post.comments.length > 0) {
      previewContainer.innerHTML = `
        <div class="view-comments-btn" id="view-comments-trigger-${post._id}">
          View all ${post.comments.length} comments
        </div>
        <div style="font-size: 13px; margin-top: 2px;">
          <strong>${post.comments[post.comments.length - 1].author.username}</strong> 
          ${post.comments[post.comments.length - 1].text}
        </div>
      `;
    } else {
      previewContainer.innerHTML = `
        <div class="view-comments-btn" id="view-comments-trigger-${post._id}" style="color: var(--text-tertiary);">
          Be the first to comment
        </div>
      `;
    }
    // Re-attach comment open trigger
    previewContainer.querySelector(`#view-comments-trigger-${postId}`).addEventListener('click', () => openCommentsDrawer(postId));
  } catch (err) {
    console.error(err);
  }
}

// Global Options Menu popup
function openOptionsMenu(postId, isOwner) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay active';
  overlay.style.zIndex = '9999';

  overlay.innerHTML = `
    <div class="modal-content" style="max-width: 300px; text-align: center; border-radius: var(--border-radius-md);">
      <div style="display: flex; flex-direction: column;">
        ${isOwner ? `
          <button id="opts-delete-post" style="padding: 16px; font-weight: 700; color: var(--danger-color); border-bottom: 1px solid var(--border-color-light); cursor: pointer;">
            Delete Post
          </button>
        ` : ''}
        <button id="opts-copy-link" style="padding: 16px; border-bottom: 1px solid var(--border-color-light); cursor: pointer;">
          Copy Link
        </button>
        <button id="opts-cancel" style="padding: 16px; cursor: pointer; font-weight: 600;">
          Cancel
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const close = () => overlay.remove();

  overlay.querySelector('#opts-cancel').addEventListener('click', close);
  overlay.querySelector('#opts-copy-link').addEventListener('click', () => {
    const postLink = `${window.location.origin}/post/${postId}`;
    navigator.clipboard.writeText(postLink);
    showToast('Link copied to clipboard', 'success');
    close();
  });

  if (isOwner) {
    overlay.querySelector('#opts-delete-post').addEventListener('click', async () => {
      if (confirm('Are you sure you want to delete this post? This action is irreversible.')) {
        try {
          await api.delete(`/posts/${postId}`);
          showToast('Post deleted successfully', 'success');
          const card = document.getElementById(`post-card-${postId}`);
          if (card) card.remove();
          close();
        } catch (err) {
          showToast(err.message || 'Error deleting post');
        }
      }
    });
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
}
