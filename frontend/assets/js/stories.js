import { api, API_ROOT } from './api.js';
import { state } from './state.js';

// Display toast helper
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

let activeStoriesList = []; // Array of grouped stories
let currentGroupIndex = 0;
let currentStoryIndex = 0;
let storyTimer = null;
let storyProgressInterval = null;
let currentProgress = 0;
const STORY_DURATION = 5000; // 5 seconds per story

export async function renderStoryBar(barContainer) {
  try {
    const grouped = await api.get('/stories/feed');
    activeStoriesList = grouped;

    barContainer.innerHTML = '';

    // 1. Current user story shortcut (+ button)
    const currentUser = state.getUser();
    const selfAvatar = currentUser.avatar ? `${API_ROOT}${currentUser.avatar}` : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150';
    
    // Find if current user has active stories
    const selfGroup = grouped.find(g => g.author._id === currentUser._id);
    const selfHasStories = !!selfGroup;
    const ringClass = selfHasStories ? 'unseen' : '';

    const selfStoryCircle = document.createElement('div');
    selfStoryCircle.className = 'story-circle';
    selfStoryCircle.innerHTML = `
      <div class="story-avatar-container ${ringClass}" id="self-story-trigger">
        <img src="${selfAvatar}" class="story-avatar" alt="Your Story">
        <div class="story-add-badge">+</div>
      </div>
      <span class="story-username">Your Story</span>
    `;
    
    // Clicking avatar triggers story viewer if has stories, or file picker if doesn't
    selfStoryCircle.querySelector('.story-avatar').addEventListener('click', (e) => {
      e.stopPropagation();
      if (selfHasStories) {
        const groupIndex = grouped.indexOf(selfGroup);
        openStories(groupIndex);
      } else {
        triggerStoryUploadPicker();
      }
    });

    selfStoryCircle.querySelector('.story-add-badge').addEventListener('click', (e) => {
      e.stopPropagation();
      triggerStoryUploadPicker();
    });

    barContainer.appendChild(selfStoryCircle);

    // 2. Render all followed users stories
    grouped.forEach((group, index) => {
      if (group.author._id === currentUser._id) return; // Skip self as it is already first

      const authorAvatar = group.author.avatar ? `${API_ROOT}${group.author.avatar}` : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150';
      
      // Determine if they have any unseen stories
      const hasUnseen = group.stories.some(s => !s.viewers.some(v => v.user === currentUser._id));
      const ringClass = hasUnseen ? 'unseen' : 'seen';

      const circle = document.createElement('div');
      circle.className = 'story-circle';
      circle.innerHTML = `
        <div class="story-avatar-container ${ringClass}">
          <img src="${authorAvatar}" class="story-avatar" alt="${group.author.username}">
        </div>
        <span class="story-username">${group.author.username}</span>
      `;

      circle.addEventListener('click', () => openStories(index));
      barContainer.appendChild(circle);
    });

  } catch (err) {
    console.error('Error rendering stories bar:', err);
  }
}

function triggerStoryUploadPicker() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*,video/*';
  input.style.display = 'none';
  
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('media', file);
    
    showToast('Uploading story...', 'success');

    try {
      await api.post('/stories', formData, true);
      showToast('Story uploaded!', 'success');
      // Refresh stories bar
      const bar = document.getElementById('stories-feed-bar');
      if (bar) renderStoryBar(bar);
    } catch (err) {
      showToast(err.message || 'Error uploading story');
    }
  });

  document.body.appendChild(input);
  input.click();
  input.remove();
}

export function openStories(groupIndex) {
  currentGroupIndex = groupIndex;
  currentStoryIndex = 0;
  
  const modal = document.getElementById('story-viewer-modal');
  modal.classList.add('active');

  showCurrentStory();

  // Attach controls
  document.getElementById('story-close-btn').onclick = closeStories;
  document.getElementById('story-prev-btn').onclick = prevStory;
  document.getElementById('story-next-btn').onclick = nextStory;

  // Add click support on left/right half of screen
  const container = document.getElementById('story-media-view-port');
  container.onclick = (e) => {
    const width = container.clientWidth;
    const x = e.clientX - container.getBoundingClientRect().left;
    if (x < width / 3) {
      prevStory();
    } else {
      nextStory();
    }
  };
}

function closeStories() {
  const modal = document.getElementById('story-viewer-modal');
  modal.classList.remove('active');
  clearStoryTimers();
  // Refresh stories bar UI
  const bar = document.getElementById('stories-feed-bar');
  if (bar) renderStoryBar(bar);
}

function clearStoryTimers() {
  if (storyTimer) clearTimeout(storyTimer);
  if (storyProgressInterval) clearInterval(storyProgressInterval);
}

function showCurrentStory() {
  clearStoryTimers();

  const group = activeStoriesList[currentGroupIndex];
  if (!group) return closeStories();

  const story = group.stories[currentStoryIndex];
  if (!story) return closeStories();

  // Update header info
  const avatar = group.author.avatar ? `${API_ROOT}${group.author.avatar}` : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150';
  document.getElementById('story-view-avatar').src = avatar;
  document.getElementById('story-view-username').textContent = group.author.username;
  
  // Format hours ago
  const storyDate = new Date(story.createdAt);
  const diffHours = Math.ceil(Math.abs(new Date() - storyDate) / (1000 * 60 * 60));
  document.getElementById('story-view-time').textContent = `${diffHours}h ago`;
  
  document.getElementById('story-caption-text').textContent = story.caption || '';

  // Render media content
  const viewport = document.getElementById('story-media-view-port');
  const mediaUrl = `${API_ROOT}${story.mediaUrl}`;

  if (story.mediaType === 'video') {
    viewport.innerHTML = `
      <video id="active-story-video" src="${mediaUrl}" autoplay playsinline style="width: 100%; height: 100%; object-fit: contain;"></video>
    `;
    const video = document.getElementById('active-story-video');
    video.onloadedmetadata = () => {
      // Use video duration or fallback to default
      const duration = (video.duration * 1000) || STORY_DURATION;
      startStoryTimeline(duration);
    };
  } else {
    viewport.innerHTML = `
      <img src="${mediaUrl}" alt="Story Media" style="width: 100%; height: 100%; object-fit: contain;">
    `;
    startStoryTimeline(STORY_DURATION);
  }

  // Generate progress bars
  const progressBarsContainer = document.getElementById('story-progress-bars-container');
  progressBarsContainer.innerHTML = '';
  
  group.stories.forEach((_, idx) => {
    const track = document.createElement('div');
    track.className = 'story-progress-track';
    
    let width = '0%';
    if (idx < currentStoryIndex) width = '100%';
    
    track.innerHTML = `<div class="story-progress-fill" style="width: ${width};" id="story-fill-${idx}"></div>`;
    progressBarsContainer.appendChild(track);
  });

  // Call API to view story
  api.post(`/stories/${story._id}/view`).catch(() => {});
}

function startStoryTimeline(duration) {
  currentProgress = 0;
  const fill = document.getElementById(`story-fill-${currentStoryIndex}`);
  const step = 100 / (duration / 50); // Tick every 50ms

  storyProgressInterval = setInterval(() => {
    currentProgress += step;
    if (fill) fill.style.width = `${Math.min(currentProgress, 100)}%`;
  }, 50);

  storyTimer = setTimeout(() => {
    nextStory();
  }, duration);
}

function nextStory() {
  const group = activeStoriesList[currentGroupIndex];
  if (!group) return closeStories();

  if (currentStoryIndex < group.stories.length - 1) {
    currentStoryIndex++;
    showCurrentStory();
  } else {
    // Go to next user's story group
    if (currentGroupIndex < activeStoriesList.length - 1) {
      currentGroupIndex++;
      currentStoryIndex = 0;
      showCurrentStory();
    } else {
      closeStories();
    }
  }
}

function prevStory() {
  if (currentStoryIndex > 0) {
    currentStoryIndex--;
    showCurrentStory();
  } else {
    // Go to previous user's story group
    if (currentGroupIndex > 0) {
      currentGroupIndex--;
      const prevGroup = activeStoriesList[currentGroupIndex];
      currentStoryIndex = prevGroup.stories.length - 1;
      showCurrentStory();
    } else {
      // Reset current story progress
      showCurrentStory();
    }
  }
}
