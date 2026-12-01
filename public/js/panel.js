/* ==========================================================================
   ShowDeck Studio — Control Panel Client Logic
   ========================================================================== */

(() => {
  'use strict';

  const socket = io();
  let adminKey = '';
  let isPaused = false;
  let currentSlideDuration = 6;
  let currentPhotoFilter = 'all';
  let photosCache = [];
  let visitorsCache = [];
  let lastFocusedTrigger = null;

  // DOM References
  const authPanel = document.getElementById('authPanel');
  const dashboardSection = document.getElementById('dashboardSection');
  const authForm = document.getElementById('authForm');
  const adminKeyInput = document.getElementById('adminKeyInput');
  const togglePasswordVisibilityBtn = document.getElementById('togglePasswordVisibilityBtn');
  const authBtn = document.getElementById('authBtn');
  const adminLogoutBtn = document.getElementById('adminLogoutBtn');

  const socketStatusBadge = document.getElementById('socketStatusBadge');
  const socketStatusText = document.getElementById('socketStatusText');
  const toastRegion = document.getElementById('toastRegion');
  const srAnnouncer = document.getElementById('srAnnouncer');

  // Tabs
  const tabButtons = Array.from(document.querySelectorAll('.studio-tab[role="tab"]'));
  const tabPanels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  // KPIs
  const kpiTotalPhotos = document.getElementById('kpiTotalPhotos');
  const kpiActivePhotos = document.getElementById('kpiActivePhotos');
  const kpiTotalVisitors = document.getElementById('kpiTotalVisitors');
  const kpiReturningVisitors = document.getElementById('kpiReturningVisitors');
  const kpiQueueCount = document.getElementById('kpiQueueCount');
  const kpiSlideDuration = document.getElementById('kpiSlideDuration');
  const kpiThemeName = document.getElementById('kpiThemeName');
  const kpiTransitionName = document.getElementById('kpiTransitionName');

  // Live Monitor & Playback
  const liveSlideThumb = document.getElementById('liveSlideThumb');
  const liveSlideVisitor = document.getElementById('liveSlideVisitor');
  const liveSlideMeta = document.getElementById('liveSlideMeta');
  const liveStatusBadge = document.getElementById('liveStatusBadge');
  const liveSpeedBadge = document.getElementById('liveSpeedBadge');
  const refreshStatsBtn = document.getElementById('refreshStatsBtn');
  const prevBtn = document.getElementById('prevBtn');
  const pauseToggleBtn = document.getElementById('pauseToggleBtn');
  const skipBtn = document.getElementById('skipBtn');
  const clearQueueBtn = document.getElementById('clearQueueBtn');
  const durationSlider = document.getElementById('durationSlider');
  const durationDisplay = document.getElementById('durationDisplay');
  const cheerButtons = document.querySelectorAll('.cheer-btn');

  // Announcements
  const announcementForm = document.getElementById('announcementForm');
  const announcementTitleInput = document.getElementById('announcementTitleInput');
  const announcementIconSelect = document.getElementById('announcementIconSelect');
  const announcementMessageInput = document.getElementById('announcementMessageInput');
  const announcementDurationSelect = document.getElementById('announcementDurationSelect');
  const broadcastBtn = document.getElementById('broadcastBtn');

  // Photos
  const photosGrid = document.getElementById('photosGrid');
  const refreshPhotosBtn = document.getElementById('refreshPhotosBtn');
  const photoSearchInput = document.getElementById('photoSearchInput');
  const filterChips = document.querySelectorAll('.chip-btn[data-filter]');
  const countFilterAll = document.getElementById('countFilterAll');
  const countFilterActive = document.getElementById('countFilterActive');
  const countFilterHidden = document.getElementById('countFilterHidden');

  // Visitors
  const visitorSearchInput = document.getElementById('visitorSearchInput');
  const exportVisitorsBtn = document.getElementById('exportVisitorsBtn');
  const visitorsTableBody = document.getElementById('visitorsTableBody');

  // Settings & Security
  const brandingForm = document.getElementById('brandingForm');
  const brandEventName = document.getElementById('brandEventName');
  const brandEventTagline = document.getElementById('brandEventTagline');
  const brandThemeColor = document.getElementById('brandThemeColor');
  const brandTransition = document.getElementById('brandTransition');
  const saveBrandingBtn = document.getElementById('saveBrandingBtn');

  const changePassKeyForm = document.getElementById('changePassKeyForm');
  const newAdminKeyInput = document.getElementById('newAdminKeyInput');
  const toggleNewKeyVisibilityBtn = document.getElementById('toggleNewKeyVisibilityBtn');
  const savePassKeyBtn = document.getElementById('savePassKeyBtn');

  // Audit
  const auditLogsBody = document.getElementById('auditLogsBody');

  // Native Dialog
  const photoDialog = document.getElementById('photoDialog');
  const closeDialogBtn = document.getElementById('closeDialogBtn');
  const dialogPhotoImg = document.getElementById('dialogPhotoImg');
  const dialogPhotoTitle = document.getElementById('dialogPhotoTitle');
  const dialogPhotoMeta = document.getElementById('dialogPhotoMeta');
  const dialogActions = document.getElementById('dialogActions');

  // ---------- Utilities ----------
  const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function announce(message) {
    if (typeof document.ariaNotify === 'function') {
      document.ariaNotify(message);
    } else if (srAnnouncer) {
      srAnnouncer.textContent = '';
      requestAnimationFrame(() => {
        srAnnouncer.textContent = message;
      });
    }
  }

  function showToast(message, isError = false) {
    if (!toastRegion) return;
    // Avoid surfacing background toasts while modal dialog is open
    if (photoDialog && photoDialog.open) return;

    const toast = document.createElement('div');
    toast.className = isError ? 'toast-item error' : 'toast-item';
    toast.setAttribute('popover', 'manual');

    const textSpan = document.createElement('span');
    textSpan.textContent = message;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-dismiss';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.innerHTML = '&times;';

    let timer = null;
    const dismiss = () => {
      if (timer) clearTimeout(timer);
      if (supportsPopover && toast.matches(':popover-open')) {
        toast.hidePopover();
      }
      toast.remove();
    };

    closeBtn.addEventListener('click', dismiss);
    toast.append(textSpan, closeBtn);
    toastRegion.appendChild(toast);

    if (supportsPopover) {
      toast.showPopover();
    } else {
      toast.classList.add(':popover-open');
    }

    announce(message);

    timer = setTimeout(() => {
      if (!toast.contains(document.activeElement)) {
        dismiss();
      }
    }, 4000);
  }

  function standbyThumbSvg() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100" fill="#f3f4f6"><rect width="100%" height="100%"/><text x="50%" y="46%" fill="#2563eb" text-anchor="middle" font-size="20">📸</text><text x="50%" y="72%" fill="#6b7280" text-anchor="middle" font-family="sans-serif" font-size="11">Standby Screen</text></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // ---------- Accessible Tab Switching ----------
  function activateTab(targetTab) {
    const panelId = targetTab.dataset.panel;
    tabButtons.forEach((btn) => {
      const selected = btn === targetTab;
      btn.setAttribute('aria-selected', String(selected));
      btn.toggleAttribute('focusgroupstart', selected);
    });

    tabPanels.forEach((panel) => {
      const isMatch = panel.id === panelId;
      if (isMatch) {
        panel.removeAttribute('hidden');
        panel.setAttribute('tabindex', '0');
      } else {
        panel.setAttribute('hidden', 'until-found');
        panel.removeAttribute('tabindex');
      }
    });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => activateTab(btn));
    btn.addEventListener('keydown', (e) => {
      const idx = tabButtons.indexOf(btn);
      let nextIdx = -1;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
      if (nextIdx !== -1) {
        e.preventDefault();
        tabButtons[nextIdx].focus();
        activateTab(tabButtons[nextIdx]);
      }
    });
  });

  // Sync tab state when browser find-in-page reveals a hidden="until-found" panel
  tabPanels.forEach((panel) => {
    panel.addEventListener('beforematch', () => {
      const matchingTab = tabButtons.find((t) => t.dataset.panel === panel.id);
      if (matchingTab) activateTab(matchingTab);
    });
  });

  // ---------- Authentication ----------
  async function verifyAdminKey(key) {
    if (!key) return 'invalid_key';
    try {
      const res = await fetch('/api/admin/stats', {
        headers: { 'x-admin-key': key },
      });
      if (res.ok) return 'ok';
      if (res.status === 401 || res.status === 403) return 'invalid_key';
      return 'server_error';
    } catch {
      return 'network_error';
    }
  }

  function lockPanel() {
    adminKey = '';
    authPanel.hidden = false;
    dashboardSection.hidden = true;
    adminLogoutBtn.hidden = true;
    adminKeyInput.value = '';
    setTimeout(() => adminKeyInput.focus(), 100);
  }

  async function unlockPanel(key) {
    adminKey = key;
    authPanel.hidden = true;
    dashboardSection.hidden = false;
    adminLogoutBtn.hidden = false;
    await Promise.all([
      loadStats(),
      loadBrandingSettings(),
      loadPhotos(),
      loadVisitors(),
      loadAuditLogs(),
    ]);
  }

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = adminKeyInput.value.trim();
    if (!key) {
      showToast('Please enter the Admin Pass Key.', true);
      return;
    }

    authBtn.disabled = true;
    authBtn.textContent = 'Verifying...';

    const status = await verifyAdminKey(key);

    authBtn.disabled = false;
    authBtn.textContent = 'Unlock Control Panel';

    if (status === 'ok') {
      await unlockPanel(key);
      showToast('Control Panel unlocked.');
    } else if (status === 'invalid_key') {
      showToast('Invalid Admin Pass Key.', true);
      adminKeyInput.value = '';
      adminKeyInput.focus();
    } else {
      showToast('Unable to reach server. Please try again.', true);
    }
  });

  adminLogoutBtn.addEventListener('click', () => {
    lockPanel();
    showToast('Control Panel locked.');
  });

  function wirePasswordToggle(btn, input) {
    if (!btn || !input) return;
    btn.addEventListener('click', () => {
      const hidden = input.type === 'password';
      input.type = hidden ? 'text' : 'password';
      btn.textContent = hidden ? '🙈' : '👁️';
    });
  }

  wirePasswordToggle(togglePasswordVisibilityBtn, adminKeyInput);
  wirePasswordToggle(toggleNewKeyVisibilityBtn, newAdminKeyInput);

  // ---------- Stats & Live Monitor ----------
  async function loadStats() {
    if (!adminKey) return;
    try {
      const res = await fetch('/api/admin/stats', {
        headers: { 'x-admin-key': adminKey },
      });
      const data = await res.json();
      if (!data.success || !data.stats) return;

      const s = data.stats;
      kpiTotalPhotos.textContent = s.totalPhotos;
      kpiActivePhotos.textContent = s.activePhotos;
      kpiTotalVisitors.textContent = s.totalVisitors;
      kpiReturningVisitors.textContent = s.returningVisitors;
      kpiQueueCount.textContent = s.pendingBatches;
      kpiSlideDuration.textContent = `${s.slideDuration}s`;

      currentSlideDuration = s.slideDuration;
      durationSlider.value = s.slideDuration;
      durationDisplay.textContent = `${s.slideDuration}s`;

      isPaused = Boolean(s.isPaused);
      updatePauseButton();

      if (s.currentSlide) {
        updateLiveMonitor(s.currentSlide);
      }
    } catch (err) {
      console.warn('Failed to load stats:', err);
    }
  }

  function updateLiveMonitor(slide) {
    if (!slide || slide.isStandby) {
      liveSlideVisitor.textContent = 'Standby Screen';
      liveSlideMeta.textContent = 'Waiting for visitor uploads';
      liveSlideThumb.src = standbyThumbSvg();
      liveStatusBadge.textContent = 'Standby Reel';
      liveStatusBadge.className = 'status-pill standby';
    } else {
      liveSlideVisitor.textContent = slide.visitorName || 'Visitor';
      liveSlideMeta.textContent = slide.isPast
        ? `Past Photo (${slide.slideNumber}/${slide.totalSlides}) • ${slide.dateLabel || 'Previous Visit'}`
        : `New Photo (${slide.slideNumber}/${slide.totalSlides}) • Uploaded Today`;
      if (slide.url) {
        liveSlideThumb.src = slide.url;
      }
      liveStatusBadge.textContent = isPaused ? 'Paused' : 'Live on Screen';
      liveStatusBadge.className = `status-pill ${isPaused ? 'paused' : 'live'}`;
    }
    liveSpeedBadge.textContent = `⏱️ ${currentSlideDuration}s per slide`;
  }

  function updatePauseButton() {
    pauseToggleBtn.textContent = isPaused ? '▶️ Resume' : '⏸️ Pause';
    if (liveStatusBadge && !liveStatusBadge.classList.contains('standby')) {
      liveStatusBadge.textContent = isPaused ? 'Paused' : 'Live on Screen';
      liveStatusBadge.className = `status-pill ${isPaused ? 'paused' : 'live'}`;
    }
  }

  refreshStatsBtn.addEventListener('click', () => {
    loadStats();
    showToast('Live telemetry synced.');
  });

  prevBtn.addEventListener('click', async () => {
    await fetch('/api/admin/prev', {
      method: 'POST',
      headers: { 'x-admin-key': adminKey },
    });
    showToast('Moved to previous slide.');
  });

  skipBtn.addEventListener('click', async () => {
    await fetch('/api/admin/skip', {
      method: 'POST',
      headers: { 'x-admin-key': adminKey },
    });
    showToast('Skipped to next slide.');
  });

  pauseToggleBtn.addEventListener('click', async () => {
    const endpoint = isPaused ? '/api/admin/resume' : '/api/admin/pause';
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'x-admin-key': adminKey },
    });
    isPaused = !isPaused;
    updatePauseButton();
    showToast(isPaused ? 'Slideshow paused.' : 'Slideshow resumed.');
  });

  clearQueueBtn.addEventListener('click', async () => {
    if (!confirm('Clear all pending visitor batches waiting in the queue?')) return;
    await fetch('/api/admin/clear-queue', {
      method: 'POST',
      headers: { 'x-admin-key': adminKey },
    });
    loadStats();
    showToast('Pending display queue cleared.');
  });

  durationSlider.addEventListener('input', (e) => {
    durationDisplay.textContent = `${e.target.value}s`;
  });

  durationSlider.addEventListener('change', async (e) => {
    const seconds = parseInt(e.target.value, 10);
    currentSlideDuration = seconds;
    kpiSlideDuration.textContent = `${seconds}s`;
    await fetch('/api/admin/duration', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': adminKey,
      },
      body: JSON.stringify({ seconds }),
    });
    showToast(`Slide duration set to ${seconds}s.`);
  });

  cheerButtons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const emoji = btn.getAttribute('data-emoji');
      btn.style.transform = 'scale(1.25)';
      setTimeout(() => { btn.style.transform = ''; }, 160);
      try {
        await fetch('/api/slideshow/react', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ emoji }),
        });
        showToast(`Sent ${emoji} to Smart TV.`);
      } catch {}
    });
  });

  // ---------- Announcements ----------
  announcementForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = announcementTitleInput.value.trim();
    const icon = announcementIconSelect.value;
    const message = announcementMessageInput.value.trim();
    const durationSeconds = parseInt(announcementDurationSelect.value, 10) || 10;

    if (!message) {
      showToast('Please enter an announcement message.', true);
      return;
    }

    broadcastBtn.disabled = true;
    broadcastBtn.textContent = 'Broadcasting...';

    try {
      const res = await fetch('/api/admin/broadcast-announcement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({ title, icon, message, durationSeconds }),
      });
      const data = await res.json();
      if (data.success) {
        announcementMessageInput.value = '';
        showToast('Announcement broadcasted to Smart TV.');
      } else {
        showToast(data.error || 'Failed to broadcast announcement.', true);
      }
    } catch (err) {
      showToast('Error broadcasting announcement.', true);
    } finally {
      broadcastBtn.disabled = false;
      broadcastBtn.textContent = 'Broadcast to TV';
    }
  });

  // ---------- Photos & Native Dialog Moderation ----------
  async function loadPhotos() {
    if (!adminKey) return;
    try {
      const res = await fetch('/api/admin/photos', {
        headers: { 'x-admin-key': adminKey },
      });
      const data = await res.json();
      if (!data.success) return;
      photosCache = data.photos || [];
      renderPhotos();
    } catch (err) {
      console.warn('Error loading photos:', err);
    }
  }

  function renderPhotos() {
    const query = photoSearchInput.value.toLowerCase().trim();
    const total = photosCache.length;
    const active = photosCache.filter((p) => p.is_active === 1).length;
    const hidden = photosCache.filter((p) => p.is_active === 0).length;

    countFilterAll.textContent = total;
    countFilterActive.textContent = active;
    countFilterHidden.textContent = hidden;

    const filtered = photosCache.filter((p) => {
      if (currentPhotoFilter === 'active' && p.is_active !== 1) return false;
      if (currentPhotoFilter === 'hidden' && p.is_active !== 0) return false;
      if (query) {
        const nameMatch = (p.visitor_name || '').toLowerCase().includes(query);
        const fileMatch = (p.original_name || '').toLowerCase().includes(query);
        return nameMatch || fileMatch;
      }
      return true;
    });

    photosGrid.innerHTML = '';
    if (filtered.length === 0) {
      photosGrid.innerHTML = '<div class="empty-box">No photos match the current filter.</div>';
      return;
    }

    filtered.forEach((photo) => {
      const isActive = photo.is_active === 1;
      const tile = document.createElement('article');
      tile.className = 'photo-tile';

      const img = document.createElement('img');
      img.className = 'photo-tile-media';
      img.src = photo.url;
      img.alt = photo.original_name || 'Visitor photo';
      img.loading = 'lazy';
      img.addEventListener('click', (e) => openPhotoDialog(photo.id, e.currentTarget));

      const body = document.createElement('div');
      body.className = 'photo-tile-body';

      const info = document.createElement('div');
      info.innerHTML = `
        <span class="status-pill ${isActive ? 'live' : 'hidden-state'}">${isActive ? 'Active on TV' : 'Hidden'}</span>
        <div class="photo-tile-name" style="margin-top: 0.4rem;">${escapeHtml(photo.visitor_name)}</div>
        <div class="photo-tile-time">${new Date(photo.created_at).toLocaleString()}</div>
      `;

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = isActive ? 'btn btn-danger btn-sm' : 'btn btn-success btn-sm';
      actionBtn.style.width = '100%';
      actionBtn.textContent = isActive ? 'Hide from TV' : 'Restore to TV';
      actionBtn.addEventListener('click', () => {
        if (isActive) {
          moderatePhoto(photo.id);
        } else {
          unmoderatePhoto(photo.id);
        }
      });

      body.append(info, actionBtn);
      tile.append(img, body);
      photosGrid.appendChild(tile);
    });
  }

  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      filterChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      currentPhotoFilter = chip.dataset.filter;
      renderPhotos();
    });
  });

  photoSearchInput.addEventListener('input', renderPhotos);
  refreshPhotosBtn.addEventListener('click', () => {
    loadPhotos();
    showToast('Photo grid refreshed.');
  });

  async function moderatePhoto(photoId) {
    if (!confirm('Hide this photo from the Smart TV slideshow?')) return;
    try {
      const res = await fetch('/api/admin/moderate-photo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({ photoId, reason: 'Flagged by Moderator' }),
      });
      const data = await res.json();
      if (data.success) {
        closePhotoDialog();
        await Promise.all([loadPhotos(), loadStats()]);
        showToast('Photo hidden from display.');
      } else {
        showToast(data.error || 'Failed to hide photo.', true);
      }
    } catch {
      showToast('Server error moderating photo.', true);
    }
  }

  async function unmoderatePhoto(photoId) {
    try {
      const res = await fetch('/api/admin/unmoderate-photo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({ photoId }),
      });
      const data = await res.json();
      if (data.success) {
        closePhotoDialog();
        await Promise.all([loadPhotos(), loadStats()]);
        showToast('Photo restored to display.');
      } else {
        showToast(data.error || 'Failed to restore photo.', true);
      }
    } catch {
      showToast('Server error restoring photo.', true);
    }
  }

  function openPhotoDialog(photoId, triggerEl) {
    const photo = photosCache.find((p) => p.id === photoId);
    if (!photo || !photoDialog) return;

    lastFocusedTrigger = triggerEl || document.activeElement;
    dialogPhotoImg.src = photo.url;
    dialogPhotoImg.alt = photo.original_name || 'Inspected photo';
    dialogPhotoTitle.textContent = `${photo.visitor_name}'s Photo`;

    const sizeKb = photo.file_size ? `${(photo.file_size / 1024).toFixed(1)} KB` : 'Unknown size';
    const isActive = photo.is_active === 1;
    dialogPhotoMeta.innerHTML = `
      <div><strong>File:</strong> ${escapeHtml(photo.original_name || photo.filename)}</div>
      <div><strong>Uploaded:</strong> ${new Date(photo.created_at).toLocaleString()}</div>
      <div><strong>Format &amp; Size:</strong> ${escapeHtml(photo.mime_type || 'image')} &bull; ${sizeKb}</div>
      <div><strong>Visibility:</strong> ${isActive ? 'Active on Smart TV' : 'Hidden by Moderator'}</div>
    `;

    dialogActions.innerHTML = '';
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = isActive ? 'btn btn-danger btn-sm' : 'btn btn-success btn-sm';
    toggleBtn.textContent = isActive ? 'Hide from TV' : 'Restore to TV';
    toggleBtn.addEventListener('click', () => (isActive ? moderatePhoto(photo.id) : unmoderatePhoto(photo.id)));

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'btn btn-secondary btn-sm';
    doneBtn.textContent = 'Close';
    doneBtn.addEventListener('click', closePhotoDialog);

    dialogActions.append(toggleBtn, doneBtn);
    photoDialog.showModal();
  }

  function closePhotoDialog() {
    if (photoDialog && photoDialog.open) {
      photoDialog.close();
    }
  }

  closeDialogBtn.addEventListener('click', closePhotoDialog);
  photoDialog.addEventListener('close', () => {
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
    }
  });

  // Fallback for browsers without <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    photoDialog.addEventListener('click', (event) => {
      if (event.target !== photoDialog) return;
      const rect = photoDialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) photoDialog.close();
    });
  }

  // ---------- Visitors Directory ----------
  async function loadVisitors() {
    if (!adminKey) return;
    try {
      const res = await fetch('/api/admin/visitors', {
        headers: { 'x-admin-key': adminKey },
      });
      const data = await res.json();
      if (!data.success) return;
      visitorsCache = data.visitors || [];
      renderVisitors();
    } catch (err) {
      console.warn('Error loading visitors:', err);
    }
  }

  function renderVisitors() {
    const query = visitorSearchInput.value.toLowerCase().trim();
    const filtered = visitorsCache.filter((v) => {
      if (!query) return true;
      return (
        (v.name || '').toLowerCase().includes(query) ||
        (v.identifier || '').toLowerCase().includes(query)
      );
    });

    visitorsTableBody.innerHTML = '';
    if (filtered.length === 0) {
      visitorsTableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--ink-muted); padding: 1.5rem;">No visitors match your search.</td></tr>';
      return;
    }

    filtered.forEach((v) => {
      const tr = document.createElement('tr');
      const consented = v.consent_given === 1;
      tr.innerHTML = `
        <th scope="row">${escapeHtml(v.name)}</th>
        <td><code>${escapeHtml(v.identifier)}</code></td>
        <td>${v.pin ? `<span class="pin-tag">${escapeHtml(v.pin)}</span>` : '<span style="color: var(--ink-muted);">None</span>'}</td>
        <td><strong>${v.visit_count}</strong></td>
        <td><span class="status-pill ${consented ? 'live' : 'hidden-state'}">${consented ? 'Consented' : 'Revoked'}</span></td>
        <td style="color: var(--ink-muted); font-size: 0.8rem;">${new Date(v.first_visited_at).toLocaleString()}</td>
        <td style="color: var(--ink-muted); font-size: 0.8rem;">${new Date(v.last_visited_at).toLocaleString()}</td>
      `;
      visitorsTableBody.appendChild(tr);
    });
  }

  visitorSearchInput.addEventListener('input', renderVisitors);
  exportVisitorsBtn.addEventListener('click', () => {
    window.location.href = `/api/admin/export-visitors?adminKey=${encodeURIComponent(adminKey)}`;
    showToast('Downloading visitors CSV.');
  });

  // ---------- Branding & Security ----------
  async function loadBrandingSettings() {
    try {
      const res = await fetch('/api/slideshow/settings');
      const data = await res.json();
      if (data.success && data.settings) {
        brandEventName.value = data.settings.eventName || '';
        brandEventTagline.value = data.settings.eventTagline || '';
        brandThemeColor.value = data.settings.themeColor || 'blue';
        brandTransition.value = data.settings.transitionEffect || 'kenburns';
        kpiThemeName.textContent = data.settings.themeColor || 'blue';
        kpiTransitionName.textContent = data.settings.transitionEffect || 'kenburns';
      }
    } catch (err) {
      console.warn('Error loading branding settings:', err);
    }
  }

  brandingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveBrandingBtn.disabled = true;
    saveBrandingBtn.textContent = 'Saving...';
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({
          eventName: brandEventName.value,
          eventTagline: brandEventTagline.value,
          themeColor: brandThemeColor.value,
          transitionEffect: brandTransition.value,
        }),
      });
      const data = await res.json();
      if (data.success) {
        kpiThemeName.textContent = brandThemeColor.value;
        kpiTransitionName.textContent = brandTransition.value;
        showToast('Branding applied live to all displays.');
      } else {
        showToast(data.error || 'Failed to update branding.', true);
      }
    } catch {
      showToast('Error saving branding settings.', true);
    } finally {
      saveBrandingBtn.disabled = false;
      saveBrandingBtn.textContent = 'Save & Apply Live';
    }
  });

  changePassKeyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newKey = newAdminKeyInput.value.trim();
    if (newKey.length < 4) {
      showToast('Pass key must be at least 4 characters.', true);
      return;
    }

    savePassKeyBtn.disabled = true;
    savePassKeyBtn.textContent = 'Updating...';
    try {
      const res = await fetch('/api/admin/change-key', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({ newKey }),
      });
      const data = await res.json();
      if (data.success) {
        adminKey = newKey;
        newAdminKeyInput.value = '';
        showToast('Admin Pass Key updated.');
      } else {
        showToast(data.error || 'Failed to update pass key.', true);
      }
    } catch {
      showToast('Error updating pass key.', true);
    } finally {
      savePassKeyBtn.disabled = false;
      savePassKeyBtn.textContent = 'Update Pass Key';
    }
  });

  // ---------- Privacy Audit Trail ----------
  async function loadAuditLogs() {
    if (!adminKey) return;
    try {
      const res = await fetch('/api/admin/audit-logs', {
        headers: { 'x-admin-key': adminKey },
      });
      const data = await res.json();
      if (!data.success) return;

      auditLogsBody.innerHTML = '';
      if (!data.logs || data.logs.length === 0) {
        auditLogsBody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--ink-muted); padding: 1.5rem;">No audit events logged yet.</td></tr>';
        return;
      }

      data.logs.forEach((log) => {
        const tr = document.createElement('tr');
        const visitorShort = log.visitor_id ? `${log.visitor_id.substring(0, 8)}...` : 'System';
        tr.innerHTML = `
          <th scope="row" style="font-size: 0.8rem; color: var(--ink-muted); white-space: nowrap;">${new Date(log.timestamp).toLocaleString()}</th>
          <td><code>${escapeHtml(log.action)}</code></td>
          <td style="font-size: 0.8rem;">${escapeHtml(visitorShort)}</td>
          <td style="font-size: 0.84rem;">${escapeHtml(log.details || '')}</td>
        `;
        auditLogsBody.appendChild(tr);
      });
    } catch (err) {
      console.warn('Error loading audit logs:', err);
    }
  }

  // ---------- Socket.IO Real-Time Sync ----------
  socket.on('connect', () => {
    socketStatusBadge.classList.remove('disconnected');
    socketStatusText.textContent = 'Relay Connected';
  });

  socket.on('disconnect', () => {
    socketStatusBadge.classList.add('disconnected');
    socketStatusText.textContent = 'Relay Disconnected';
  });

  socket.on('slideshow:slide-change', (slide) => {
    updateLiveMonitor(slide);
  });

  socket.on('slideshow:queue-update', (summary) => {
    kpiQueueCount.textContent = summary.pendingCount || 0;
    if (summary.slideDuration) {
      currentSlideDuration = summary.slideDuration;
      kpiSlideDuration.textContent = `${summary.slideDuration}s`;
      durationSlider.value = summary.slideDuration;
      durationDisplay.textContent = `${summary.slideDuration}s`;
      liveSpeedBadge.textContent = `⏱️ ${summary.slideDuration}s per slide`;
    }
  });

  socket.on('slideshow:status-update', (status) => {
    isPaused = Boolean(status.isPaused);
    updatePauseButton();
  });

  // Initialize locked state
  lockPanel();
})();
