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

// ===== BULK POSTING =====

let bulkPosts = [];
let bulkImages = [];
let currentPhase = 1;
let draggedImageIndex = null;
let schedulerCalendarDate = new Date(); // tracks which month the calendar shows
let draggedSchedPostIndex = null; // for dragging posts onto calendar

function downloadTemplate() {
  const csv = 'Title,Content,Media URL,Date,Time (PT),Facebook,Instagram,LinkedIn\n'
    + '"Example Post","Write your content here.","https://example.com/image.jpg","2026-03-15","10:00","yes","yes","no"\n'
    + '"Another Post","Second post content.","","","14:30","yes","",""\n';
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'post-automate-template.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('Template downloaded', 'success');
}

function parseCSV(text) {
  const rows = [];
  let current = '';
  let inQuotes = false;
  let row = [];

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(current.trim());
      current = '';
    } else if ((char === '\n' || (char === '\r' && next === '\n')) && !inQuotes) {
      row.push(current.trim());
      if (row.some(cell => cell.length > 0)) rows.push(row);
      row = [];
      current = '';
      if (char === '\r') i++;
    } else {
      current += char;
    }
  }
  row.push(current.trim());
  if (row.some(cell => cell.length > 0)) rows.push(row);

  return rows;
}

function isTruthy(val) {
  if (!val) return false;
  const v = val.toLowerCase().trim();
  return v === 'yes' || v === 'true' || v === '1' || v === 'x' || v === 'y';
}

function handleCSVImport(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const rows = parseCSV(e.target.result);
    if (rows.length < 2) {
      showToast('CSV is empty or has no data rows', 'error');
      return;
    }

    const header = rows[0].map(h => h.toLowerCase());
    const titleIdx = header.findIndex(h => h.includes('title'));
    const contentIdx = header.findIndex(h => h.includes('content'));
    const mediaIdx = header.findIndex(h => h.includes('media') || h.includes('url') || h.includes('image'));
    const dateIdx = header.findIndex(h => h.includes('date'));
    const timeIdx = header.findIndex(h => h.includes('time'));
    const fbIdx = header.findIndex(h => h.includes('facebook') || h === 'fb');
    const igIdx = header.findIndex(h => h.includes('instagram') || h === 'ig');
    const liIdx = header.findIndex(h => h.includes('linkedin') || h === 'li');

    if (titleIdx === -1 || contentIdx === -1) {
      showToast('CSV must have Title and Content columns', 'error');
      return;
    }

    bulkPosts = [];
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      const title = row[titleIdx] || '';
      const content = row[contentIdx] || '';
      if (!title && !content) continue;

      // Parse date/time
      let scheduledDate = dateIdx !== -1 ? (row[dateIdx] || '') : '';
      let scheduledTime = timeIdx !== -1 ? (row[timeIdx] || '') : '';

      // Parse platforms
      const platforms = [];
      if (fbIdx !== -1 && isTruthy(row[fbIdx])) platforms.push('facebook');
      if (igIdx !== -1 && isTruthy(row[igIdx])) platforms.push('instagram');
      if (liIdx !== -1 && isTruthy(row[liIdx])) platforms.push('linkedin');

      bulkPosts.push({
        id: Date.now() + i,
        title,
        content,
        mediaUrl: mediaIdx !== -1 ? (row[mediaIdx] || '') : '',
        image: null,
        imageName: null,
        scheduledDate,
        scheduledTime,
        platforms
      });
    }

    if (bulkPosts.length === 0) {
      showToast('No valid posts found in CSV', 'error');
      return;
    }

    // Check how many have schedules
    const withSchedule = bulkPosts.filter(p => p.scheduledDate).length;
    const withPlatforms = bulkPosts.filter(p => p.platforms.length > 0).length;

    let msg = `${bulkPosts.length} posts imported`;
    if (withSchedule > 0) msg += ` (${withSchedule} pre-scheduled)`;
    if (withPlatforms > 0) msg += ` (${withPlatforms} with platforms)`;
    showToast(msg, 'success');

    renderBulkTable();
    event.target.value = '';
  };
  reader.readAsText(file);
}

function renderBulkTable() {
  const wrap = document.getElementById('bulkTableWrap');
  const empty = document.getElementById('importEmpty');
  const table = document.getElementById('bulkTable');
  const count = document.getElementById('bulkPostCount');

  if (bulkPosts.length === 0) {
    wrap.style.display = 'none';
    empty.parentElement.style.display = '';
    return;
  }

  empty.parentElement.style.display = 'none';
  wrap.style.display = '';
  count.textContent = bulkPosts.length;

  table.innerHTML = bulkPosts.map((post, i) => {
    const schedInfo = post.scheduledDate
      ? `<span class="bulk-row__schedule">${post.scheduledDate}${post.scheduledTime ? ' ' + post.scheduledTime : ''}</span>`
      : '<span class="bulk-row__schedule bulk-row__schedule--none">No schedule</span>';

    const platBadges = post.platforms.length > 0
      ? post.platforms.map(p => `<span class="platform-badge platform-badge--${p}" style="font-size:0.6rem;padding:1px 5px">${p.slice(0,2).toUpperCase()}</span>`).join('')
      : '<span style="font-size:0.65rem;color:var(--text-muted)">No platforms</span>';

    return `
      <div class="bulk-row" style="animation-delay: ${i * 0.04}s">
        <span class="bulk-row__num">${i + 1}</span>
        <span class="bulk-row__title">${escapeHtml(post.title)}</span>
        <span class="bulk-row__content">${escapeHtml(post.content)}</span>
        <span class="bulk-row__extra">${platBadges}</span>
        <span class="bulk-row__extra">${schedInfo}</span>
        <button class="bulk-row__remove" onclick="removeBulkPost(${i})">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>`;
  }).join('');
}

function removeBulkPost(index) {
  bulkPosts.splice(index, 1);
  renderBulkTable();
  if (bulkPosts.length === 0) clearBulkImport();
}

function clearBulkImport() {
  bulkPosts = [];
  bulkImages = [];
  goToPhase(1);
  renderBulkTable();
  document.getElementById('bulkTableWrap').style.display = 'none';
  document.getElementById('importEmpty').parentElement.style.display = '';
  showToast('Bulk import cleared', 'info');
}

// Phase navigation
function goToPhase(phase) {
  currentPhase = phase;

  document.querySelectorAll('.bulk-phase').forEach(el => {
    const p = parseInt(el.dataset.phase);
    el.classList.toggle('active', p === phase);
    el.classList.toggle('completed', p < phase);
  });

  for (let i = 1; i <= 4; i++) {
    const el = document.getElementById('bulkStep' + i);
    if (el) el.style.display = i === phase ? '' : 'none';
  }

  if (phase === 2) renderMediaAssignment();
  if (phase === 3) renderScheduler();
  if (phase === 4) renderBulkReview();
}

// Phase 2: Media assignment
function handleBulkImages(event) {
  const files = Array.from(event.target.files);
  if (files.length === 0) return;

  let loaded = 0;
  files.forEach(file => {
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      bulkImages.push({
        name: file.name,
        dataUrl: e.target.result,
        assigned: false
      });
      loaded++;
      if (loaded === files.length) {
        showToast(`${files.length} images uploaded`, 'success');
        document.getElementById('autoAssignBtn').style.display = '';
        renderMediaAssignment();
      }
    };
    reader.readAsDataURL(file);
  });

  event.target.value = '';
}

function renderMediaAssignment() {
  const pool = document.getElementById('mediaPool');
  const postsList = document.getElementById('mediaPostsList');
  const unassignedCount = document.getElementById('unassignedCount');
  const postsCount = document.getElementById('postsNeedingMedia');

  const unassigned = bulkImages.filter(img => !img.assigned);
  unassignedCount.textContent = unassigned.length;
  postsCount.textContent = bulkPosts.length;

  if (unassigned.length === 0 && bulkImages.length === 0) {
    pool.innerHTML = '<div class="media-pool__empty"><p>Upload images to assign them to posts</p></div>';
  } else if (unassigned.length === 0) {
    pool.innerHTML = '<div class="media-pool__empty"><p>All images assigned</p></div>';
  } else {
    pool.innerHTML = unassigned.map((img) => {
      const globalIdx = bulkImages.indexOf(img);
      return `
        <div class="media-thumb" draggable="true"
          ondragstart="onDragStart(event, ${globalIdx})"
          ondragend="onDragEnd(event)">
          <img src="${img.dataUrl}" alt="${escapeHtml(img.name)}">
          <span class="media-thumb__name">${escapeHtml(img.name)}</span>
        </div>`;
    }).join('');
  }

  postsList.innerHTML = bulkPosts.map((post, i) => `
    <div class="media-post-card ${post.image ? 'has-image' : ''}"
      ondragover="onDragOver(event)" ondragleave="onDragLeave(event)"
      ondrop="onDrop(event, ${i})">
      <div class="media-post-card__dropzone" style="position:relative">
        ${post.image
          ? `<img src="${post.image}" alt="">
             <button class="media-post-card__remove-img" onclick="unassignImage(${i})">
               <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                 <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
               </svg>
             </button>`
          : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
               <rect x="3" y="3" width="18" height="18" rx="2"/>
               <circle cx="8.5" cy="8.5" r="1.5"/>
               <polyline points="21,15 16,10 5,21"/>
             </svg>`
        }
      </div>
      <div class="media-post-card__info">
        <div class="media-post-card__title">${escapeHtml(post.title)}</div>
        <div class="media-post-card__content">${escapeHtml(post.content)}</div>
      </div>
    </div>
  `).join('');

  if (bulkImages.length > 0) {
    document.getElementById('autoAssignBtn').style.display = '';
  }
}

function onDragStart(event, imageIndex) {
  draggedImageIndex = imageIndex;
  event.target.classList.add('dragging');
  event.dataTransfer.effectAllowed = 'move';
}

function onDragEnd(event) {
  event.target.classList.remove('dragging');
  draggedImageIndex = null;
}

function onDragOver(event) {
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  event.currentTarget.classList.add('drag-over');
}

function onDragLeave(event) {
  event.currentTarget.classList.remove('drag-over');
}

function onDrop(event, postIndex) {
  event.preventDefault();
  event.currentTarget.classList.remove('drag-over');

  if (draggedImageIndex === null) return;

  const img = bulkImages[draggedImageIndex];
  if (!img) return;

  bulkPosts.forEach(p => {
    if (p.imageName === img.name) {
      p.image = null;
      p.imageName = null;
    }
  });

  bulkPosts[postIndex].image = img.dataUrl;
  bulkPosts[postIndex].imageName = img.name;
  img.assigned = true;

  draggedImageIndex = null;
  renderMediaAssignment();
}

function unassignImage(postIndex) {
  const post = bulkPosts[postIndex];
  if (!post.image) return;

  const img = bulkImages.find(i => i.name === post.imageName);
  if (img) img.assigned = false;

  post.image = null;
  post.imageName = null;
  renderMediaAssignment();
}

function autoAssignImages() {
  bulkImages.forEach(img => img.assigned = false);
  bulkPosts.forEach(post => { post.image = null; post.imageName = null; });

  const sorted = [...bulkImages].sort((a, b) => a.name.localeCompare(b.name));

  const count = Math.min(sorted.length, bulkPosts.length);
  for (let i = 0; i < count; i++) {
    bulkPosts[i].image = sorted[i].dataUrl;
    bulkPosts[i].imageName = sorted[i].name;
    sorted[i].assigned = true;
  }

  showToast(`${count} images auto-assigned (A-Z)`, 'success');
  renderMediaAssignment();
}

// ===== PHASE 3: SMART SCHEDULER =====

function getUnscheduledPosts() {
  return bulkPosts.filter(p => !p.scheduledDate);
}

function renderScheduler() {
  const container = document.getElementById('bulkStep3');
  const unscheduled = getUnscheduledPosts();
  const scheduled = bulkPosts.filter(p => p.scheduledDate);

  container.innerHTML = `
    <div class="media-assign-header">
      <div class="media-assign-actions">
        <button class="btn btn--ghost btn--small" onclick="goToPhase(2)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15,18 9,12 15,6"/>
          </svg>
          Back
        </button>
        <button class="btn btn--danger btn--small" onclick="resetAllSchedules()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <polyline points="1,4 1,10 7,10"/>
            <path d="M3.51 15a9 9 0 105.64-12.36L1 10"/>
          </svg>
          Reset Schedules
        </button>
        <button class="btn btn--accent btn--small" onclick="goToPhase(4)">
          Next: Review
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9,18 15,12 9,6"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- Status bar -->
    <div class="sched-status">
      <span class="sched-status__item">
        <span class="sched-status__num">${scheduled.length}</span> scheduled
      </span>
      <span class="sched-status__divider"></span>
      <span class="sched-status__item sched-status__item--pending">
        <span class="sched-status__num">${unscheduled.length}</span> need scheduling
      </span>
    </div>

    ${unscheduled.length > 0 ? `
    <!-- Quick-fill presets -->
    <div class="sched-presets">
      <span class="field-label" style="margin-bottom:0;margin-right:12px">Quick Fill</span>
      <div class="sched-preset-grid">
        <button class="sched-preset-btn" onclick="applyPreset('daily')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="4" width="18" height="18" rx="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <span>1 per day</span>
        </button>
        <button class="sched-preset-btn" onclick="applyPreset('every-other')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="4" width="18" height="18" rx="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
            <circle cx="8" cy="15" r="1.5"/><circle cx="16" cy="19" r="1.5"/>
          </svg>
          <span>Every other day</span>
        </button>
        <button class="sched-preset-btn" onclick="applyPreset('weekdays')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="4" width="18" height="18" rx="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
            <path d="M7 14h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z"/>
          </svg>
          <span>Weekdays only</span>
        </button>
        <button class="sched-preset-btn" onclick="applyPreset('twice-week')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="4" width="18" height="18" rx="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
            <circle cx="9" cy="16" r="1.5"/><circle cx="15" cy="16" r="1.5"/>
          </svg>
          <span>2x per week</span>
        </button>
      </div>

      <div class="sched-preset-config">
        <div class="sched-config-row">
          <label class="schedule-sublabel">Start date</label>
          <input type="date" class="field-input field-input--small" id="presetStartDate"
            value="${new Date().toISOString().split('T')[0]}">
        </div>
        <div class="sched-config-row">
          <label class="schedule-sublabel">Post time (PT)</label>
          <input type="time" class="field-input field-input--small" id="presetTime" value="10:00">
        </div>
        <div class="sched-config-row">
          <label class="schedule-sublabel">Platforms for all</label>
          <div style="display:flex;gap:6px">
            <label class="sched-plat-toggle"><input type="checkbox" id="presetFB" checked> FB</label>
            <label class="sched-plat-toggle"><input type="checkbox" id="presetIG"> IG</label>
            <label class="sched-plat-toggle"><input type="checkbox" id="presetLI"> LI</label>
          </div>
        </div>
      </div>
    </div>
    ` : ''}

    <!-- Calendar view -->
    <div class="sched-calendar-section">
      <div class="sched-calendar-header">
        <button class="btn btn--ghost btn--small" onclick="navigateCalendar(-1)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15,18 9,12 15,6"/>
          </svg>
        </button>
        <span class="sched-calendar-title" id="calendarTitle"></span>
        <button class="btn btn--ghost btn--small" onclick="navigateCalendar(1)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9,18 15,12 9,6"/>
          </svg>
        </button>
      </div>
      <div class="sched-calendar-grid">
        <div class="sched-cal-daynames">
          <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
        </div>
        <div class="sched-cal-days" id="calendarDays"></div>
      </div>
    </div>

    <!-- Manual schedule list -->
    <div class="sched-post-list" id="schedPostList"></div>
  `;

  renderCalendar();
  renderSchedPostList();
}

function renderCalendar() {
  const titleEl = document.getElementById('calendarTitle');
  const daysEl = document.getElementById('calendarDays');
  if (!titleEl || !daysEl) return;

  const year = schedulerCalendarDate.getFullYear();
  const month = schedulerCalendarDate.getMonth();
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  titleEl.textContent = `${monthNames[month]} ${year}`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  today.setHours(0,0,0,0);

  // Build map of scheduled posts per day
  // Parse date string as local (not UTC) by splitting the string
  const dayMap = {};
  bulkPosts.forEach(p => {
    if (p.scheduledDate) {
      const parts = p.scheduledDate.split('-');
      const pYear = parseInt(parts[0]);
      const pMonth = parseInt(parts[1]) - 1;
      const pDay = parseInt(parts[2]);
      if (pYear === year && pMonth === month) {
        if (!dayMap[pDay]) dayMap[pDay] = [];
        dayMap[pDay].push(p);
      }
    }
  });

  let html = '';
  // Empty cells before first day
  for (let i = 0; i < firstDay; i++) {
    html += '<div class="sched-cal-day sched-cal-day--empty"></div>';
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const thisDate = new Date(year, month, d);
    const isPast = thisDate < today;
    const isToday = thisDate.getTime() === today.getTime();
    const posts = dayMap[d] || [];
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;

    html += `
      <div class="sched-cal-day ${isPast ? 'sched-cal-day--past' : ''} ${isToday ? 'sched-cal-day--today' : ''} ${posts.length > 0 ? 'sched-cal-day--has-posts' : ''}"
        onclick="${!isPast ? `calendarDayClick('${dateStr}')` : ''}"
        ${!isPast ? `ondragover="onCalDragOver(event)" ondragleave="onCalDragLeave(event)" ondrop="onCalDrop(event, '${dateStr}')"` : ''}>
        <span class="sched-cal-daynum">${d}</span>
        ${posts.length > 0 ? `<span class="sched-cal-dots">${posts.map(p => `<span class="sched-cal-dot" title="${escapeHtml(p.title)}"></span>`).join('')}</span>` : ''}
      </div>`;
  }

  daysEl.innerHTML = html;
}

function navigateCalendar(dir) {
  schedulerCalendarDate.setMonth(schedulerCalendarDate.getMonth() + dir);
  renderCalendar();
}

function calendarDayClick(dateStr) {
  const unscheduled = getUnscheduledPosts();
  if (unscheduled.length === 0) {
    showToast('All posts are scheduled', 'info');
    return;
  }

  // Assign next unscheduled post to this date
  const post = unscheduled[0];
  post.scheduledDate = dateStr;
  if (!post.scheduledTime) post.scheduledTime = document.getElementById('presetTime')?.value || '10:00';

  // Apply platform defaults if post has none
  if (post.platforms.length === 0) {
    applyPlatformDefaults(post);
  }

  showToast(`"${post.title}" scheduled for ${dateStr}`, 'success');
  renderScheduler();
}

function applyPlatformDefaults(post) {
  const fb = document.getElementById('presetFB');
  const ig = document.getElementById('presetIG');
  const li = document.getElementById('presetLI');
  post.platforms = [];
  if (fb && fb.checked) post.platforms.push('facebook');
  if (ig && ig.checked) post.platforms.push('instagram');
  if (li && li.checked) post.platforms.push('linkedin');
}

function getPresetPlatforms() {
  const platforms = [];
  const fb = document.getElementById('presetFB');
  const ig = document.getElementById('presetIG');
  const li = document.getElementById('presetLI');
  if (fb && fb.checked) platforms.push('facebook');
  if (ig && ig.checked) platforms.push('instagram');
  if (li && li.checked) platforms.push('linkedin');
  return platforms;
}

function applyPreset(preset) {
  const startInput = document.getElementById('presetStartDate');
  const timeInput = document.getElementById('presetTime');
  if (!startInput || !timeInput) return;

  const startDate = new Date(startInput.value + 'T00:00:00');
  const time = timeInput.value || '10:00';
  const platforms = getPresetPlatforms();

  if (platforms.length === 0) {
    showToast('Select at least one platform', 'error');
    return;
  }

  const unscheduled = getUnscheduledPosts();
  if (unscheduled.length === 0) {
    showToast('All posts are already scheduled', 'info');
    return;
  }

  let current = new Date(startDate);
  let assigned = 0;
  let postIdx = 0;

  // For twice-week: Tue and Thu
  const twiceWeekDays = [2, 4]; // Tue, Thu

  while (postIdx < unscheduled.length) {
    const dow = current.getDay();

    let shouldAssign = false;
    switch (preset) {
      case 'daily':
        shouldAssign = true;
        break;
      case 'every-other':
        shouldAssign = (assigned === 0) || true;
        break;
      case 'weekdays':
        shouldAssign = dow >= 1 && dow <= 5;
        break;
      case 'twice-week':
        shouldAssign = twiceWeekDays.includes(dow);
        break;
    }

    if (shouldAssign) {
      const dateStr = current.toISOString().split('T')[0];
      unscheduled[postIdx].scheduledDate = dateStr;
      unscheduled[postIdx].scheduledTime = time;
      unscheduled[postIdx].platforms = [...platforms];
      postIdx++;
      assigned++;
    }

    // Advance day
    if (preset === 'every-other') {
      current.setDate(current.getDate() + 2);
    } else {
      current.setDate(current.getDate() + 1);
    }

    // Safety: don't go more than 365 days out
    if (assigned > 365) break;
  }

  showToast(`${postIdx} posts scheduled (${preset.replace('-', ' ')})`, 'success');
  renderScheduler();
}

function renderSchedPostList() {
  const list = document.getElementById('schedPostList');
  if (!list) return;

  const sorted = [...bulkPosts].sort((a, b) => {
    if (!a.scheduledDate && !b.scheduledDate) return 0;
    if (!a.scheduledDate) return 1;
    if (!b.scheduledDate) return -1;
    return a.scheduledDate.localeCompare(b.scheduledDate);
  });

  list.innerHTML = `
    <div class="field-label" style="margin-top:24px;margin-bottom:12px">All Posts Schedule</div>
    ${sorted.map((post, i) => {
      const bIdx = bulkPosts.indexOf(post);
      return `
      <div class="sched-post-item" style="animation-delay:${i * 0.03}s"
        draggable="true"
        ondragstart="onSchedPostDragStart(event, ${bIdx})"
        ondragend="onSchedPostDragEnd(event)">
        <div class="sched-post-item__drag-handle">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" opacity="0.4">
            <circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/>
            <circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/>
            <circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/>
          </svg>
        </div>
        <div class="sched-post-item__info">
          <span class="sched-post-item__title">${escapeHtml(post.title)}</span>
          <div class="sched-post-item__platforms">
            ${post.platforms.map(p => `<span class="platform-badge platform-badge--${p}" style="font-size:0.6rem;padding:1px 5px">${p.slice(0,2).toUpperCase()}</span>`).join('') || '<span style="font-size:0.65rem;color:var(--text-muted)">--</span>'}
          </div>
        </div>
        <div class="sched-post-item__schedule">
          <input type="date" class="field-input field-input--small sched-inline-input"
            value="${post.scheduledDate}" onchange="updateBulkSchedule(${bulkPosts.indexOf(post)}, 'date', this.value)">
          <input type="time" class="field-input field-input--small sched-inline-input"
            value="${post.scheduledTime}" onchange="updateBulkSchedule(${bulkPosts.indexOf(post)}, 'time', this.value)">
          ${post.scheduledDate ? `<button class="btn-clear" onclick="clearBulkSchedule(${bulkPosts.indexOf(post)})">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>` : ''}
        </div>
      </div>`;
    }).join('')}
  `;
}

// Calendar drag-and-drop handlers
function onSchedPostDragStart(event, postIndex) {
  draggedSchedPostIndex = postIndex;
  event.target.classList.add('sched-post-item--dragging');
  event.dataTransfer.effectAllowed = 'move';
  // Highlight calendar
  document.querySelectorAll('.sched-cal-day:not(.sched-cal-day--past):not(.sched-cal-day--empty)').forEach(el => {
    el.classList.add('sched-cal-day--drop-ready');
  });
}

function onSchedPostDragEnd(event) {
  event.target.classList.remove('sched-post-item--dragging');
  draggedSchedPostIndex = null;
  document.querySelectorAll('.sched-cal-day').forEach(el => {
    el.classList.remove('sched-cal-day--drop-ready', 'sched-cal-day--drop-hover');
  });
}

function onCalDragOver(event) {
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  event.currentTarget.classList.add('sched-cal-day--drop-hover');
}

function onCalDragLeave(event) {
  event.currentTarget.classList.remove('sched-cal-day--drop-hover');
}

function onCalDrop(event, dateStr) {
  event.preventDefault();
  event.currentTarget.classList.remove('sched-cal-day--drop-hover');

  if (draggedSchedPostIndex === null) return;

  const post = bulkPosts[draggedSchedPostIndex];
  if (!post) return;

  post.scheduledDate = dateStr;
  if (!post.scheduledTime) post.scheduledTime = document.getElementById('presetTime')?.value || '10:00';
  if (post.platforms.length === 0) applyPlatformDefaults(post);

  showToast(`"${post.title}" scheduled for ${dateStr}`, 'success');
  draggedSchedPostIndex = null;
  renderCalendar();
  renderSchedPostList();
}

function updateBulkSchedule(index, field, value) {
  if (field === 'date') bulkPosts[index].scheduledDate = value;
  if (field === 'time') bulkPosts[index].scheduledTime = value;
  renderCalendar();
  renderSchedPostList();
}

function resetAllSchedules() {
  bulkPosts.forEach(p => {
    p.scheduledDate = '';
    p.scheduledTime = '';
    p.platforms = [];
  });
  showToast('All schedules cleared', 'info');
  renderScheduler();
}

function clearBulkSchedule(index) {
  bulkPosts[index].scheduledDate = '';
  bulkPosts[index].scheduledTime = '';
  renderScheduler();
}

// Phase 4: Review & Save
function renderBulkReview() {
  const list = document.getElementById('bulkReviewList');
  const sorted = [...bulkPosts].sort((a, b) => {
    if (!a.scheduledDate && !b.scheduledDate) return 0;
    if (!a.scheduledDate) return 1;
    if (!b.scheduledDate) return -1;
    return a.scheduledDate.localeCompare(b.scheduledDate);
  });

  list.innerHTML = sorted.map((post, i) => {
    const hasSchedule = post.scheduledDate;
    const schedLabel = hasSchedule
      ? `${post.scheduledDate} ${post.scheduledTime || ''} PT`
      : 'No schedule (will save as draft)';

    return `
      <div class="review-card" style="animation-delay: ${i * 0.04}s">
        <div class="review-card__image">
          ${post.image
            ? `<img src="${post.image}" alt="">`
            : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1">
                 <rect x="3" y="3" width="18" height="18" rx="2"/>
                 <circle cx="8.5" cy="8.5" r="1.5"/>
                 <polyline points="21,15 16,10 5,21"/>
               </svg>`
          }
        </div>
        <div class="review-card__details">
          <h4>${escapeHtml(post.title)}</h4>
          <p>${escapeHtml(post.content)}</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
            ${post.platforms.map(p => `<span class="platform-badge platform-badge--${p}" style="font-size:0.65rem">${p}</span>`).join('')}
            <span class="review-card__badge ${hasSchedule ? '' : 'review-card__badge--no-image'}">${schedLabel}</span>
          </div>
        </div>
      </div>`;
  }).join('');
}

function saveBulkPosts() {
  if (bulkPosts.length === 0) {
    showToast('No posts to save', 'error');
    return;
  }

  const posts = loadPosts();
  let scheduledCount = 0;
  let draftCount = 0;

  bulkPosts.forEach(bp => {
    let scheduledAt = null;
    let status = 'draft';

    if (bp.scheduledDate) {
      // Build ISO date in Pacific Time (approximate: UTC-8 for PST, UTC-7 for PDT)
      const time = bp.scheduledTime || '10:00';
      // Use PT offset (we'll use -08:00 for PST as default)
      scheduledAt = `${bp.scheduledDate}T${time}:00-08:00`;
      status = 'scheduled';
      scheduledCount++;
    } else {
      draftCount++;
    }

    posts.push({
      id: getNextId(),
      title: bp.title,
      content: bp.content,
      platforms: JSON.stringify(bp.platforms),
      image: bp.image,
      image_name: bp.imageName,
      scheduled_at: scheduledAt,
      status,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
  });
  savePosts(posts);

  let msg = '';
  if (scheduledCount > 0) msg += `${scheduledCount} scheduled`;
  if (draftCount > 0) msg += `${msg ? ', ' : ''}${draftCount} saved as drafts`;
  showToast(msg, 'success');

  bulkPosts = [];
  bulkImages = [];
  goToPhase(1);
  renderBulkTable();
  refreshAllLists();
  document.getElementById('bulkTableWrap').style.display = 'none';
  document.getElementById('importEmpty').parentElement.style.display = '';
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
