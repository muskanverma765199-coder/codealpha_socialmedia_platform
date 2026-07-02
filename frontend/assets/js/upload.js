import { api } from './api.js';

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

export function renderUpload(container) {
  container.innerHTML = `
    <div style="padding: 16px;" class="page-fade-in">
      <h2 style="font-size: 18px; font-weight: 700; margin-bottom: 16px;">Create New Post</h2>
      
      <!-- Upload File Dropzone Area -->
      <div id="upload-dropzone" style="border: 2px dashed var(--border-color); border-radius: var(--border-radius-md); padding: 40px 16px; text-align: center; cursor: pointer; background-color: var(--bg-secondary);">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.2" stroke="currentColor" style="width: 48px; height: 48px; margin: 0 auto 12px; color: var(--text-secondary);">
          <path stroke-linecap="round" stroke-linejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
        </svg>
        <p style="font-weight: 600; font-size: 14px;">Select photo or video</p>
        <p style="color: var(--text-tertiary); font-size: 12px; margin-top: 4px;">Supports JPG, PNG, WEBP, MP4</p>
        <input type="file" id="media-file-picker" accept="image/*,video/*" style="display: none;">
      </div>

      <!-- Editor Panel (Hidden initially) -->
      <div id="upload-editor" style="display: none; margin-top: 16px; flex-direction: column; gap: 16px;">
        
        <!-- Cropper viewport wrapper -->
        <div class="cropper-preview-container">
          <img id="crop-preview-image" style="max-width: 100%; display: block;">
          <video id="video-preview-element" controls style="width: 100%; height: 100%; display: none; object-fit: contain;"></video>
        </div>

        <!-- Crop ratio selectors -->
        <div class="crop-ratio-selector" id="ratio-selector-container">
          <button class="ratio-btn active" data-ratio="1">1:1 Square</button>
          <button class="ratio-btn" data-ratio="0.8">4:5 Portrait</button>
          <button class="ratio-btn" data-ratio="1.77">16:9 Landscape</button>
        </div>

        <!-- Form fields details -->
        <form id="post-editor-form" style="display: flex; flex-direction: column; gap: 14px;">
          <div class="form-group">
            <label style="font-size: 12px; font-weight: 600; color: var(--text-secondary); display: block; margin-bottom: 4px;">Caption</label>
            <textarea id="post-caption-input" class="form-input" style="height: 100px; resize: none; padding: 8px 12px;" placeholder="Write a caption..."></textarea>
          </div>

          <div class="form-group">
            <label style="font-size: 12px; font-weight: 600; color: var(--text-secondary); display: block; margin-bottom: 4px;">Location</label>
            <input type="text" id="post-location-input" class="form-input" placeholder="Add location">
          </div>

          <div style="display: flex; gap: 12px;">
            <button type="button" class="btn-secondary" id="editor-cancel-btn" style="flex: 1;">Cancel</button>
            <button type="submit" class="btn-primary" id="editor-submit-btn" style="flex: 2;">Share Post</button>
          </div>
        </form>

      </div>
    </div>
  `;

  const dropzone = document.getElementById('upload-dropzone');
  const filePicker = document.getElementById('media-file-picker');
  const editor = document.getElementById('upload-editor');
  
  const cropImage = document.getElementById('crop-preview-image');
  const videoPreview = document.getElementById('video-preview-element');
  const ratioContainer = document.getElementById('ratio-selector-container');
  
  const form = document.getElementById('post-editor-form');

  let cropperInstance = null;
  let selectedFile = null;
  let selectedAspectRatio = 'square'; // Default aspect ratio key

  dropzone.addEventListener('click', () => filePicker.click());

  filePicker.addEventListener('change', () => {
    const file = filePicker.files[0];
    if (!file) return;

    selectedFile = file;
    dropzone.style.display = 'none';
    editor.style.display = 'flex';

    const isVideo = file.type.startsWith('video/');

    if (isVideo) {
      // Setup video preview (no cropper instance)
      cropImage.style.display = 'none';
      ratioContainer.style.display = 'none';
      videoPreview.style.display = 'block';
      videoPreview.src = URL.createObjectURL(file);
    } else {
      // Setup cropper instance
      cropImage.style.display = 'block';
      ratioContainer.style.display = 'flex';
      videoPreview.style.display = 'none';
      
      cropImage.src = URL.createObjectURL(file);

      // Re-create Cropper.js instance
      if (cropperInstance) cropperInstance.destroy();
      
      cropperInstance = new Cropper(cropImage, {
        aspectRatio: 1, // Default 1:1
        viewMode: 1,
        dragMode: 'move',
        autoCropArea: 1,
        restore: false,
        guides: false,
        center: false,
        highlight: false,
        cropBoxMovable: false,
        cropBoxResizable: false,
        toggleDragModeOnDblclick: false
      });
    }
  });

  // Handle aspect ratio selection buttons
  ratioContainer.querySelectorAll('.ratio-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      
      ratioContainer.querySelectorAll('.ratio-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const ratio = parseFloat(btn.getAttribute('data-ratio'));
      if (ratio === 1) selectedAspectRatio = 'square';
      else if (ratio === 0.8) selectedAspectRatio = 'portrait';
      else if (ratio === 1.77) selectedAspectRatio = 'landscape';

      if (cropperInstance) {
        cropperInstance.setAspectRatio(ratio);
      }
    });
  });

  // Editor cancel button click
  document.getElementById('editor-cancel-btn').addEventListener('click', () => {
    // Reset views
    if (cropperInstance) {
      cropperInstance.destroy();
      cropperInstance = null;
    }
    selectedFile = null;
    filePicker.value = '';
    
    dropzone.style.display = 'block';
    editor.style.display = 'none';
  });

  // Form submit handler
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    const submitBtn = document.getElementById('editor-submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span>Uploading...</span>`;

    const caption = document.getElementById('post-caption-input').value.trim();
    const location = document.getElementById('post-location-input').value.trim();
    const isVideo = selectedFile.type.startsWith('video/');

    try {
      const formData = new FormData();
      formData.append('caption', caption);
      formData.append('location', location);
      formData.append('aspectRatio', selectedAspectRatio);

      if (isVideo) {
        formData.append('media', selectedFile);
      } else {
        // Retrieve cropped canvas and convert to blob
        const canvas = cropperInstance.getCroppedCanvas({
          width: selectedAspectRatio === 'square' ? 1080 : selectedAspectRatio === 'portrait' ? 1080 : 1080,
          height: selectedAspectRatio === 'square' ? 1080 : selectedAspectRatio === 'portrait' ? 1350 : 608
        });

        const croppedBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
        formData.append('media', croppedBlob, 'post_image.jpg');
      }

      await api.post('/posts', formData, true);
      showToast('Post uploaded successfully!', 'success');
      
      // Clean up and redirect to home feed
      if (cropperInstance) cropperInstance.destroy();
      window.appRouter.navigate('/');
    } catch (err) {
      showToast(err.message || 'Error creating post');
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>Share Post</span>`;
    }
  });
}
