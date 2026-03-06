// ============================================================
// POST AUTOMATE — Client Application (localStorage version)
// ============================================================

let selectedFile = null;
let selectedFileDataUrl = null;
let editingPostId = null;

// ===== LOCAL STORAGE DB =====

function loadPosts() {
  return JSON.parse(localStorage.getItem('postAutomate_posts') || '[]');
}

function savePosts(posts) {
  localStorage.setItem('postAutomate_posts', JSON.stringify(posts));
}

function getNextId() {
  const id = parseInt(localStorage.getItem('postAutomate_nextId') || '1');
  localStorage.setItem('postAutomate_nextId', String(id + 1));
  return id;
}

// ===== INITIALIZATION =====

document.addEventListener('DOMContentLoaded', () => {
  setupDragDrop();
  setupLivePreview();
  refreshAllLists();

  // Hide Drive section (needs backend)
  const driveGroup = document.getElementById('driveFolderGroup');
  if (driveGroup) driveGroup.style.display = 'none';
});

// ===== NAVIGATION =====

function switchView(view) {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.view === view);
  });

  document.querySelectorAll('.view').forEach(v => {
    v.style.display = 'none';
    v.classList.remove('active');
  });

  const target = document.getElementById(`view-${view}`);
  if (target) {
    target.style.display = '';
    target.classList.add('active');
    target.style.animation = 'none';
    target.offsetHeight;
    target.style.animation = '';
  }

  if (view === 'scheduled') renderPostList('scheduled', 'scheduledList');
  if (view === 'drafts') renderPostList('draft', 'draftsList');
  if (view === 'published') renderPostList('published', 'publishedList');
}

// ===== FILE UPLOAD =====

function setupDragDrop() {
  const zone = document.getElementById('uploadZone');

  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.style.borderColor = 'var(--accent)';
    zone.style.background = 'var(--accent-dim)';
  });

  zone.addEventListener('dragleave', () => {
    zone.style.borderColor = '';
    zone.style.background = '';
  });

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.style.borderColor = '';
    zone.style.background = '';
    if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]);
  });
}

function handleFileSelect(event) {
  if (event.target.files.length > 0) handleFile(event.target.files[0]);
}

function handleFile(file) {
  if (!file.type.startsWith('image/')) {
    showToast('Please select an image file', 'error');
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showToast('Image must be under 10MB', 'error');
    return;
  }

  selectedFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    selectedFileDataUrl = e.target.result;
    document.getElementById('uploadEmpty').style.display = 'none';
    document.getElementById('uploadPreview').style.display = '';
    document.getElementById('previewImg').src = e.target.result;
    document.getElementById('previewImage').style.display = '';
    document.getElementById('previewCardImg').src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function removeImage(e) {
  e.stopPropagation();
  selectedFile = null;
  selectedFileDataUrl = null;
  document.getElementById('uploadEmpty').style.display = '';
  document.getElementById('uploadPreview').style.display = 'none';
  document.getElementById('previewImg').src = '';
  document.getElementById('previewImage').style.display = 'none';
  document.getElementById('previewCardImg').src = '';
  document.getElementById('fileInput').value = '';
}

// ===== LIVE PREVIEW =====

function setupLivePreview() {
  const titleInput = document.getElementById('postTitle');
  const contentInput = document.getElementById('postContent');
  const charCount = document.getElementById('charCount');

  const updatePreview = () => {
    const title = titleInput.value;
    const content = contentInput.value;
    charCount.textContent = content.length;

    const previewText = document.getElementById('previewText');
    if (title || content) {
      previewText.innerHTML = '';
      if (title) {
        const strong = document.createElement('strong');
        strong.textContent = title;
        previewText.appendChild(strong);
        if (content) previewText.appendChild(document.createTextNode('\n\n'));
      }
      if (content) {
        previewText.appendChild(document.createTextNode(content));
      }
    } else {
      previewText.textContent = 'Your post content will appear here...';
    }
  };

  titleInput.addEventListener('input', updatePreview);
  contentInput.addEventListener('input', updatePreview);
}

function switchPreview(platform) {
  document.querySelectorAll('.preview-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.preview === platform);
  });

  const card = document.getElementById('previewCard');
  card.className = 'preview-card';
  const actions = card.querySelector('.preview-card__actions');

  switch (platform) {
    case 'facebook':
      actions.innerHTML = '<span class="preview-action">Like</span><span class="preview-action">Comment</span><span class="preview-action">Share</span>';
      break;
    case 'instagram':
      card.classList.add('ig-preview');
      actions.innerHTML = '<span class="preview-action">&#9825;</span><span class="preview-action">&#9993;</span><span class="preview-action">&#9745;</span>';
      break;
    case 'linkedin':
      card.classList.add('li-preview');
      actions.innerHTML = '<span class="preview-action">Like</span><span class="preview-action">Comment</span><span class="preview-action">Repost</span><span class="preview-action">Send</span>';
      break;
  }
}

// ===== POST OPERATIONS =====

function getFormData() {
  const title = document.getElementById('postTitle').value.trim();
  const content = document.getElementById('postContent').value.trim();
  const platforms = [];
  document.querySelectorAll('input[name="platform"]:checked').forEach(cb => {
    platforms.push(cb.value);
  });
  const date = document.getElementById('scheduleDate').value;
  const time = document.getElementById('scheduleTime').value;
  let scheduledAt = null;
  if (date && time) {
    scheduledAt = new Date(`${date}T${time}`).toISOString();
  }
  return { title, content, platforms, scheduledAt };
}

function validateForm(requirePlatforms = true) {
  const { title, content, platforms } = getFormData();
  if (!title) { showToast('Please add a title', 'error'); return false; }
  if (!content) { showToast('Please add content', 'error'); return false; }
  if (requirePlatforms && platforms.length === 0) { showToast('Please select at least one platform', 'error'); return false; }
  return true;
}

function savePost(status) {
  const { title, content, platforms, scheduledAt } = getFormData();
  const posts = loadPosts();

  const postData = {
    title,
    content,
    platforms: JSON.stringify(platforms),
    image: selectedFileDataUrl || null,
    image_name: selectedFile ? selectedFile.name : null,
    scheduled_at: scheduledAt,
    status,
    updated_at: new Date().toISOString()
  };

  if (editingPostId) {
    const idx = posts.findIndex(p => p.id === editingPostId);
    if (idx !== -1) {
      posts[idx] = { ...posts[idx], ...postData };
      // Keep existing image if no new one selected
      if (!selectedFileDataUrl && posts[idx].image) {
        posts[idx].image = posts[idx].image;
      }
    }
  } else {
    postData.id = getNextId();
    postData.created_at = new Date().toISOString();
    posts.push(postData);
  }

  savePosts(posts);
  return postData;
}

function saveDraft() {
  if (!validateForm(false)) return;
  savePost('draft');
  showToast('Draft saved', 'success');
  resetForm();
  refreshAllLists();
}

function schedulePost() {
  if (!validateForm()) return;
  const { scheduledAt } = getFormData();
  if (!scheduledAt) {
    showToast('Please set a date and time', 'error');
    return;
  }
  savePost('scheduled');
  showToast('Post scheduled', 'success');
  resetForm();
  refreshAllLists();
}

function publishNow() {
  if (!validateForm()) return;
  showConfirm('Publish Now?', 'This will mark the post as published. Connect social media APIs to enable actual publishing.', () => {
    savePost('published');
    showToast('Post marked as published', 'success');
    resetForm();
    refreshAllLists();
  });
}

function resetForm() {
  editingPostId = null;
  document.getElementById('postTitle').value = '';
  document.getElementById('postContent').value = '';
  document.getElementById('charCount').textContent = '0';
  document.getElementById('scheduleDate').value = '';
  document.getElementById('scheduleTime').value = '';
  document.querySelectorAll('input[name="platform"]').forEach(cb => cb.checked = false);
  selectedFile = null;
  selectedFileDataUrl = null;
  document.getElementById('uploadEmpty').style.display = '';
  document.getElementById('uploadPreview').style.display = 'none';
  document.getElementById('previewImg').src = '';
  document.getElementById('previewImage').style.display = 'none';
  document.getElementById('previewCardImg').src = '';
  document.getElementById('fileInput').value = '';
  document.getElementById('previewText').textContent = 'Your post content will appear here...';
}

// ===== RENDER POSTS =====

function refreshAllLists() {
  renderPostList('scheduled', 'scheduledList');
  renderPostList('draft', 'draftsList');
  renderPostList('published', 'publishedList');
}

function renderPostList(status, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const posts = loadPosts().filter(p => p.status === status);
  posts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  if (posts.length === 0) {
    const messages = {
      scheduled: { title: 'No Scheduled Posts', desc: 'Schedule a post to see it here' },
      draft: { title: 'No Drafts', desc: 'Save a draft to continue later' },
      published: { title: 'No Published Posts', desc: 'Your published posts will appear here' }
    };
    const msg = messages[status] || { title: 'Empty', desc: '' };
    container.innerHTML = `
      <div class="empty-state">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
          <polyline points="14,2 14,8 20,8"/>
        </svg>
        <h3>${msg.title}</h3>
        <p>${msg.desc}</p>
      </div>`;
    return;
  }

  container.innerHTML = posts.map((post, i) => {
    let platforms = [];
    try { platforms = JSON.parse(post.platforms); } catch (e) {}

    const scheduledDate = post.scheduled_at
      ? new Date(post.scheduled_at).toLocaleString()
      : '';

    return `
      <div class="post-item" style="animation-delay: ${i * 0.06}s">
        ${post.image
          ? `<img class="post-item__thumb" src="${post.image}" alt="">`
          : `<div class="post-item__thumb" style="display:flex;align-items:center;justify-content:center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1">
                <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21,15 16,10 5,21"/>
              </svg>
            </div>`
        }
        <div class="post-item__info">
          <h4>${escapeHtml(post.title)}</h4>
          <p>${escapeHtml(post.content.substring(0, 80))}${post.content.length > 80 ? '...' : ''}</p>
        </div>
        <div class="post-item__meta">
          <div class="post-item__platforms">
            ${platforms.map(p => `<span class="platform-badge platform-badge--${p}">${p}</span>`).join('')}
          </div>
          ${scheduledDate ? `<span class="post-item__date">${scheduledDate}</span>` : ''}
          <div class="post-item__actions">
            ${status === 'draft' ? `
              <button class="btn btn--ghost btn--small" onclick="editPost(${post.id})">Edit</button>
              <button class="btn btn--accent btn--small" onclick="editPost(${post.id}); showToast('Set a date and click Schedule', 'info')">Schedule</button>
            ` : ''}
            ${status === 'scheduled' ? `
              <button class="btn btn--ghost btn--small" onclick="editPost(${post.id})">Edit</button>
              <button class="btn btn--accent btn--small" onclick="markPublished(${post.id})">Publish Now</button>
            ` : ''}
            <button class="btn btn--danger btn--small" onclick="deletePost(${post.id})">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3,6 5,6 21,6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
              </svg>
            </button>
          </div>
        </div>
      </div>`;
  }).join('');
}

function editPost(id) {
  const posts = loadPosts();
  const post = posts.find(p => p.id === id);
  if (!post) return;

  editingPostId = id;
  document.getElementById('postTitle').value = post.title;
  document.getElementById('postContent').value = post.content;
  document.getElementById('charCount').textContent = post.content.length;

  let platforms = [];
  try { platforms = JSON.parse(post.platforms); } catch (e) {}
  document.querySelectorAll('input[name="platform"]').forEach(cb => {
    cb.checked = platforms.includes(cb.value);
  });

  if (post.scheduled_at) {
    const dt = new Date(post.scheduled_at);
    document.getElementById('scheduleDate').value = dt.toISOString().split('T')[0];
    document.getElementById('scheduleTime').value = dt.toTimeString().slice(0, 5);
  }

  if (post.image) {
    selectedFileDataUrl = post.image;
    document.getElementById('uploadEmpty').style.display = 'none';
    document.getElementById('uploadPreview').style.display = '';
    document.getElementById('previewImg').src = post.image;
    document.getElementById('previewImage').style.display = '';
    document.getElementById('previewCardImg').src = post.image;
  }

  switchView('compose');
  document.getElementById('postTitle').dispatchEvent(new Event('input'));
  document.getElementById('postContent').dispatchEvent(new Event('input'));
  showToast('Editing: ' + post.title, 'info');
}

function deletePost(id) {
  showConfirm('Delete Post?', 'This action cannot be undone.', () => {
    const posts = loadPosts().filter(p => p.id !== id);
    savePosts(posts);
    showToast('Post deleted', 'success');
    refreshAllLists();
  });
}

function markPublished(id) {
  showConfirm('Publish Now?', 'This will mark the post as published.', () => {
    const posts = loadPosts();
    const post = posts.find(p => p.id === id);
    if (post) {
      post.status = 'published';
      post.updated_at = new Date().toISOString();
      savePosts(posts);
      showToast('Post published', 'success');
      refreshAllLists();
    }
  });
}

// ===== GOOGLE DRIVE (placeholder) =====

function connectGoogleDrive() {
  showToast('Google Drive requires a backend server. Coming soon.', 'info');
}

function checkGoogleDrive() {}

// ===== UI UTILITIES =====

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function showConfirm(title, text, onConfirm) {
  const overlay = document.getElementById('modalOverlay');
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalText').textContent = text;
  overlay.style.display = '';

  const confirmBtn = document.getElementById('modalConfirmBtn');
  const newBtn = confirmBtn.cloneNode(true);
  confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);
  newBtn.id = 'modalConfirmBtn';
  newBtn.addEventListener('click', () => {
    closeModal();
    onConfirm();
  });
}

function closeModal() {
  document.getElementById('modalOverlay').style.display = 'none';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

document.getElementById('modalOverlay')?.addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeModal();
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    saveDraft();
  }
  if (e.key === 'Escape') closeModal();
});
