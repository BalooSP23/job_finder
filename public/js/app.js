/* ============================================
   JobFinder - Main Application
   Mobile-first SPA for Aviation Job Search
   ============================================ */

(function () {
  'use strict';

  // ---- State ----
  const state = {
    currentPage: 'dashboard',
    profile: null,
    cvList: [],
    savedJobs: [],
    jobBoards: null,
    suggestions: null,
    searchResults: null
  };

  // ---- DOM refs ----
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);
  const content = $('#content');
  const menuBtn = $('#menuBtn');
  const sideMenu = $('#sideMenu');
  const overlay = $('#overlay');
  const pageTitle = $('#pageTitle');

  // ---- Navigation ----
  function navigate(page) {
    state.currentPage = page;

    // Update active states
    $$('.sidemenu-list li').forEach(li => li.classList.toggle('active', li.dataset.page === page));
    $$('.bottomnav-item').forEach(btn => btn.classList.toggle('active', btn.dataset.page === page));

    closeSideMenu();

    const titles = {
      dashboard: 'JobFinder',
      cv: 'Mon CV',
      jobs: 'Recherche d\'emploi',
      profile: 'Mon Profil',
      saved: 'Candidatures'
    };
    pageTitle.textContent = titles[page] || 'JobFinder';

    renderPage(page);
  }

  function renderPage(page) {
    content.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    const renderers = { dashboard: renderDashboard, cv: renderCV, jobs: renderJobs, profile: renderProfile, saved: renderSaved };
    if (renderers[page]) {
      renderers[page]();
    }
  }

  // ---- Side menu ----
  function openSideMenu() { sideMenu.classList.add('active'); overlay.classList.add('active'); }
  function closeSideMenu() { sideMenu.classList.remove('active'); overlay.classList.remove('active'); }

  menuBtn.addEventListener('click', openSideMenu);
  overlay.addEventListener('click', closeSideMenu);

  // Nav event listeners
  $$('.sidemenu-list li').forEach(li => li.addEventListener('click', () => navigate(li.dataset.page)));
  $$('.bottomnav-item').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.page)));

  // ---- API helpers ----
  async function api(path, opts = {}) {
    const res = await fetch(`/api${path}`, {
      headers: { 'Content-Type': 'application/json', ...opts.headers },
      ...opts
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return res.json();
  }

  // ---- Toast ----
  function toast(msg, duration = 3000) {
    let t = $('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), duration);
  }

  // ---- Load initial data ----
  async function loadData() {
    try {
      const [profile, cvList, savedJobs] = await Promise.all([
        api('/profile/'),
        api('/cv/list'),
        api('/jobs/saved')
      ]);
      state.profile = profile;
      state.cvList = cvList;
      state.savedJobs = savedJobs;
      updateUserInfo();
    } catch (e) {
      console.error('Load error:', e);
    }
  }

  function updateUserInfo() {
    if (state.profile?.personalInfo) {
      const { firstName, lastName } = state.profile.personalInfo;
      if (firstName || lastName) {
        const initials = `${(firstName || '')[0] || ''}${(lastName || '')[0] || ''}`.toUpperCase();
        $('#userAvatar').textContent = initials || 'JF';
        $('#userName').textContent = `${firstName || ''} ${lastName || ''}`.trim() || 'JobFinder';
      }
    }
  }

  // ============================================================
  //  DASHBOARD PAGE
  // ============================================================
  function renderDashboard() {
    const savedCount = state.savedJobs.length;
    const appliedCount = state.savedJobs.filter(j => j.status === 'applied').length;
    const interviewCount = state.savedJobs.filter(j => j.status === 'interview').length;
    const cvCount = state.cvList.length;
    const lastCV = state.cvList.length > 0 ? state.cvList[state.cvList.length - 1] : null;
    const score = lastCV?.analysis?.score || 0;

    content.innerHTML = `
      <div class="animate-in">
        <!-- Welcome -->
        <div class="card" style="background: linear-gradient(135deg, var(--primary), var(--primary-light)); color: #fff; border: none;">
          <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 10px;">
            <div style="font-size: 2rem;">🚁</div>
            <div>
              <div style="font-weight: 700; font-size: 1.1rem;">Bienvenue sur JobFinder</div>
              <div style="font-size: 0.82rem; opacity: 0.85;">Votre assistant recherche d'emploi aviation</div>
            </div>
          </div>
          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            <span class="country-tag ch">🇨🇭 Suisse</span>
            <span class="country-tag fr">🇫🇷 France</span>
            <span class="tag tag-gray" style="background: rgba(255,255,255,0.2); color: #fff;">Hélicoptère</span>
          </div>
        </div>

        <!-- Stats -->
        <div class="stats-row">
          <div class="stat-card" onclick="window._app.navigate('cv')">
            <div class="stat-number blue">${cvCount}</div>
            <div class="stat-label">CV uploadé${cvCount > 1 ? 's' : ''}</div>
          </div>
          <div class="stat-card" onclick="window._app.navigate('saved')">
            <div class="stat-number green">${savedCount}</div>
            <div class="stat-label">Offres sauvegardées</div>
          </div>
          <div class="stat-card" onclick="window._app.navigate('saved')">
            <div class="stat-number orange">${appliedCount}</div>
            <div class="stat-label">Candidatures</div>
          </div>
          <div class="stat-card" onclick="window._app.navigate('saved')">
            <div class="stat-number blue">${interviewCount}</div>
            <div class="stat-label">Entretiens</div>
          </div>
        </div>

        <!-- CV Score -->
        ${lastCV ? `
        <div class="card" onclick="window._app.navigate('cv')">
          <div class="card-header">
            <div>
              <div class="card-title">Score de votre CV</div>
              <div class="card-subtitle">Adapté au marché aéronautique CH/FR</div>
            </div>
          </div>
          <div class="score-circle ${score >= 70 ? 'high' : score >= 40 ? 'medium' : 'low'}" style="--pct: ${score}%">
            <span>${score}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill ${score >= 70 ? 'green' : score >= 40 ? 'orange' : 'red'}" style="width: ${score}%"></div>
          </div>
          <div style="text-align: center; margin-top: 8px; font-size: 0.8rem; color: var(--text-light);">
            ${score >= 70 ? 'Excellent ! Votre CV est bien adapté.' : score >= 40 ? 'Correct, mais des améliorations sont possibles.' : 'Votre CV nécessite des améliorations.'}
          </div>
        </div>
        ` : `
        <div class="card" onclick="window._app.navigate('cv')" style="cursor: pointer;">
          <div class="card-header">
            <div>
              <div class="card-title">Commencez par votre CV</div>
              <div class="card-subtitle">Uploadez votre CV pour une analyse complète</div>
            </div>
            <div class="card-icon blue">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </div>
          </div>
          <div class="btn btn-primary btn-sm" style="width: auto; margin-top: 4px;">Uploader mon CV</div>
        </div>
        `}

        <!-- Quick actions -->
        <div class="section-header">
          <div class="section-title">Actions rapides</div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
          <button class="btn btn-outline btn-sm" onclick="window._app.navigate('jobs')" style="width: 100%;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            Chercher un emploi
          </button>
          <button class="btn btn-outline btn-sm" onclick="window._app.navigate('profile')" style="width: 100%;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            Éditer mon profil
          </button>
        </div>

        <!-- Suggested searches -->
        <div class="section-header">
          <div class="section-title">Recherches suggérées</div>
          <button class="section-action" onclick="window._app.navigate('jobs')">Voir tout</button>
        </div>
        <div class="suggestions">
          ${['Chef de piste hélicoptère', 'HLO Helicopter', 'Responsable hélistation', 'Maintenance hélicoptère', 'REGA emploi', 'Airbus Helicopters'].map(s =>
            `<button class="suggestion-pill" onclick="window._app.searchJobs('${s}')">${s}</button>`
          ).join('')}
        </div>

        <!-- Key job boards -->
        <div class="section-header">
          <div class="section-title">Sites d'emploi clés</div>
          <button class="section-action" onclick="window._app.navigate('jobs')">Voir tout</button>
        </div>
        <a class="board-card" href="https://www.rega.ch/en/about-us/working-for-rega" target="_blank" rel="noopener">
          <div class="board-card-icon">🇨🇭</div>
          <div class="board-card-info">
            <div class="board-card-name">REGA - Garde aérienne suisse</div>
            <div class="board-card-desc">Sauvetage aérien - Postes directs</div>
          </div>
          <div class="board-card-arrow">→</div>
        </a>
        <a class="board-card" href="https://swisshelicopter-group.ch/en/jobs/" target="_blank" rel="noopener">
          <div class="board-card-icon">🇨🇭</div>
          <div class="board-card-info">
            <div class="board-card-name">Swiss Helicopter Group</div>
            <div class="board-card-desc">Plus grande compagnie privée suisse</div>
          </div>
          <div class="board-card-arrow">→</div>
        </a>
        <a class="board-card" href="https://www.aerocontact.com/recherche-emploi-aeronautique/?q=helicoptere" target="_blank" rel="noopener">
          <div class="board-card-icon">🇫🇷</div>
          <div class="board-card-info">
            <div class="board-card-name">Aerocontact</div>
            <div class="board-card-desc">Site emploi aéronautique FR</div>
          </div>
          <div class="board-card-arrow">→</div>
        </a>
        <a class="board-card" href="https://helijobs.net/" target="_blank" rel="noopener">
          <div class="board-card-icon">🌍</div>
          <div class="board-card-info">
            <div class="board-card-name">HeliJobs.net</div>
            <div class="board-card-desc">Offres dédiées hélicoptères</div>
          </div>
          <div class="board-card-arrow">→</div>
        </a>
      </div>
    `;
  }

  // ============================================================
  //  CV PAGE
  // ============================================================
  function renderCV() {
    const hasCV = state.cvList.length > 0;
    const lastCV = hasCV ? state.cvList[state.cvList.length - 1] : null;

    content.innerHTML = `
      <div class="animate-in">
        <!-- Upload zone -->
        <div class="card">
          <div class="card-title" style="margin-bottom: 10px;">Uploader votre CV</div>
          <div class="upload-zone" id="uploadZone">
            <div class="upload-zone-icon">📄</div>
            <div class="upload-zone-text">Touchez pour sélectionner un fichier</div>
            <div class="upload-zone-hint">PDF, DOC, DOCX ou TXT (max 5 Mo)</div>
          </div>
          <input type="file" id="cvFileInput" accept=".pdf,.doc,.docx,.txt" hidden>
          <div id="uploadProgress" style="display:none; margin-top: 12px;">
            <div class="progress-bar"><div class="progress-fill blue" id="uploadBar" style="width: 0%"></div></div>
            <div style="text-align: center; font-size: 0.8rem; color: var(--text-light); margin-top: 4px;">Analyse en cours...</div>
          </div>
        </div>

        ${hasCV ? `
        <!-- CV Analysis -->
        <div class="section-header">
          <div class="section-title">Dernière analyse</div>
          <button class="section-action" onclick="window._app.showCVDetail('${lastCV.id}')">Détails</button>
        </div>

        <!-- Score -->
        <div class="card">
          <div style="display: flex; align-items: center; gap: 16px;">
            <div class="score-circle ${lastCV.analysis.score >= 70 ? 'high' : lastCV.analysis.score >= 40 ? 'medium' : 'low'}" style="--pct: ${lastCV.analysis.score}%; width: 70px; height: 70px; font-size: 1.3rem; flex-shrink: 0;">
              <span>${lastCV.analysis.score}</span>
            </div>
            <div style="flex: 1;">
              <div class="card-title">${lastCV.originalName}</div>
              <div class="card-subtitle">Uploadé le ${new Date(lastCV.uploadDate).toLocaleDateString('fr-FR')}</div>
              <div style="margin-top: 6px;">
                <span class="tag ${lastCV.analysis.score >= 70 ? 'tag-green' : lastCV.analysis.score >= 40 ? 'tag-orange' : 'tag-red'}">
                  ${lastCV.analysis.score >= 70 ? 'Bon' : lastCV.analysis.score >= 40 ? 'À améliorer' : 'Insuffisant'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Strengths -->
        ${lastCV.analysis.strengths?.length > 0 ? `
        <div class="card">
          <div class="card-title" style="color: var(--success); margin-bottom: 8px;">✓ Points forts</div>
          ${lastCV.analysis.strengths.map(s => `
            <div class="analysis-item">
              <div class="analysis-bullet low"></div>
              <div class="analysis-text">${s}</div>
            </div>
          `).join('')}
        </div>
        ` : ''}

        <!-- Improvements -->
        ${lastCV.analysis.improvements?.length > 0 ? `
        <div class="card">
          <div class="card-title" style="color: var(--warning); margin-bottom: 8px;">⚡ Améliorations suggérées</div>
          ${lastCV.analysis.improvements.map(imp => `
            <div class="analysis-item">
              <div class="analysis-bullet ${imp.priority === 'haute' ? 'high' : imp.priority === 'moyenne' ? 'medium' : 'low'}"></div>
              <div>
                <div class="analysis-priority">${imp.priority}</div>
                <div class="analysis-text">${imp.text}</div>
              </div>
            </div>
          `).join('')}
        </div>
        ` : ''}

        <!-- Country-specific suggestions -->
        ${(lastCV.analysis.suggestions || []).map(sug => `
        <div class="card">
          <div class="card-title" style="margin-bottom: 8px;">${sug.category === 'Suisse' ? '🇨🇭' : sug.category === 'France' ? '🇫🇷' : '🔑'} ${sug.category}</div>
          ${sug.items.map(item => `
            <div class="analysis-item">
              <div class="analysis-bullet medium"></div>
              <div class="analysis-text">${item}</div>
            </div>
          `).join('')}
        </div>
        `).join('')}

        <!-- Keywords found -->
        <div class="card">
          <div class="card-title" style="margin-bottom: 8px;">Mots-clés détectés</div>
          <div class="tags-wrap">
            ${(lastCV.analysis.keywords?.found?.technical || []).slice(0, 15).map(kw => `<span class="tag tag-blue">${kw}</span>`).join('')}
            ${(lastCV.analysis.keywords?.found?.management || []).slice(0, 10).map(kw => `<span class="tag tag-green">${kw}</span>`).join('')}
            ${(lastCV.analysis.keywords?.found?.soft || []).slice(0, 8).map(kw => `<span class="tag tag-orange">${kw}</span>`).join('')}
          </div>
        </div>

        <!-- Generate improved CV -->
        <div class="card">
          <div class="card-title" style="margin-bottom: 4px;">Générer un CV optimisé</div>
          <div class="card-subtitle" style="margin-bottom: 12px;">Créez un nouveau CV PDF adapté au marché suisse et français</div>
          <div style="margin-bottom: 12px;">
            <label class="form-label">Style du CV</label>
            <select class="form-select" id="cvTemplate">
              <option value="modern">Moderne (recommandé)</option>
              <option value="classic">Classique</option>
              <option value="aviation">Aviation</option>
            </select>
          </div>
          <button class="btn btn-primary" onclick="window._app.generateCV()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Télécharger le CV optimisé
          </button>
          <div class="form-hint" style="text-align: center; margin-top: 6px;">Assurez-vous d'avoir complété votre profil d'abord</div>
        </div>
        ` : `
        <div class="empty-state">
          <div class="empty-state-icon">📑</div>
          <div class="empty-state-title">Aucun CV analysé</div>
          <div class="empty-state-text">Uploadez votre CV pour recevoir une analyse détaillée avec des recommandations adaptées au marché suisse et français de l'aéronautique.</div>
        </div>
        `}

        <!-- All CVs list -->
        ${state.cvList.length > 1 ? `
        <div class="section-header">
          <div class="section-title">Historique des CV</div>
        </div>
        ${state.cvList.map(cv => `
          <div class="card" style="display: flex; align-items: center; gap: 10px;">
            <div style="flex: 1;">
              <div style="font-weight: 500; font-size: 0.88rem;">${cv.originalName}</div>
              <div style="font-size: 0.75rem; color: var(--text-light);">${new Date(cv.uploadDate).toLocaleDateString('fr-FR')} - Score: ${cv.analysis?.score || '?'}/100</div>
            </div>
            <button class="btn btn-danger btn-sm" onclick="window._app.deleteCV('${cv.id}')" style="width: auto; padding: 6px 10px;">✕</button>
          </div>
        `).join('')}
        ` : ''}
      </div>
    `;

    // Upload zone events
    const uploadZone = $('#uploadZone');
    const fileInput = $('#cvFileInput');
    if (uploadZone && fileInput) {
      uploadZone.addEventListener('click', () => fileInput.click());
      uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.classList.add('dragover'); });
      uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('dragover'));
      uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) handleCVUpload(e.dataTransfer.files[0]);
      });
      fileInput.addEventListener('change', () => { if (fileInput.files.length) handleCVUpload(fileInput.files[0]); });
    }
  }

  async function handleCVUpload(file) {
    const progress = $('#uploadProgress');
    const bar = $('#uploadBar');
    if (progress) progress.style.display = 'block';

    // Animate progress
    let pct = 0;
    const interval = setInterval(() => { pct = Math.min(pct + 5, 90); if (bar) bar.style.width = pct + '%'; }, 200);

    try {
      const formData = new FormData();
      formData.append('cv', file);

      const res = await fetch('/api/cv/upload', { method: 'POST', body: formData });
      const data = await res.json();

      clearInterval(interval);
      if (bar) bar.style.width = '100%';

      if (data.success) {
        state.cvList.push(data.cv);
        toast('CV analysé avec succès !');
        setTimeout(() => renderCV(), 500);
      } else {
        toast('Erreur: ' + (data.error || 'Upload échoué'));
      }
    } catch (e) {
      clearInterval(interval);
      toast('Erreur lors de l\'upload');
    }
  }

  async function deleteCV(id) {
    try {
      await api(`/cv/${id}`, { method: 'DELETE' });
      state.cvList = state.cvList.filter(c => c.id !== id);
      toast('CV supprimé');
      renderCV();
    } catch (e) {
      toast('Erreur lors de la suppression');
    }
  }

  async function generateCV() {
    const template = $('#cvTemplate')?.value || 'modern';
    if (!state.profile) {
      toast('Veuillez d\'abord compléter votre profil');
      return;
    }

    try {
      toast('Génération du CV en cours...');
      const res = await fetch('/api/cv/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileData: state.profile, template })
      });

      if (!res.ok) throw new Error('Generation failed');

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cv-optimise-${template}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast('CV téléchargé !');
    } catch (e) {
      toast('Erreur lors de la génération du CV');
    }
  }

  // ============================================================
  //  JOBS PAGE
  // ============================================================
  function renderJobs() {
    content.innerHTML = `
      <div class="animate-in">
        <!-- Search -->
        <div class="search-bar">
          <input class="form-input" id="jobSearchInput" type="text" placeholder="Rechercher un emploi..." value="">
          <button class="btn btn-primary btn-sm" onclick="window._app.doJobSearch()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </button>
        </div>

        <!-- Country filter -->
        <div class="filter-tabs" id="countryFilter">
          <button class="filter-tab active" data-country="all">Tous</button>
          <button class="filter-tab" data-country="ch">🇨🇭 Suisse</button>
          <button class="filter-tab" data-country="fr">🇫🇷 France</button>
        </div>

        <!-- Category filter -->
        <div class="filter-tabs" id="categoryFilter">
          <button class="filter-tab active" data-cat="all">Tout</button>
          <button class="filter-tab" data-cat="aviation_direct">Compagnies hélico</button>
          <button class="filter-tab" data-cat="aviation_specialized">Sites aéro</button>
          <button class="filter-tab" data-cat="general">Portails généraux</button>
          <button class="filter-tab" data-cat="government">Secteur public</button>
        </div>

        <!-- Suggested searches -->
        <div class="section-header">
          <div class="section-title">Recherches adaptées à votre profil</div>
        </div>
        <div class="suggestions" id="suggestionsArea">
          ${getSuggestedTerms().map(s => `<button class="suggestion-pill" onclick="window._app.searchJobs('${s}')">${s}</button>`).join('')}
        </div>

        <!-- Results -->
        <div id="jobResults">
          <div class="section-header">
            <div class="section-title">Sites d'emploi par pays</div>
          </div>
          <div id="boardsList"></div>
        </div>
      </div>
    `;

    // Filter events
    setupFilterTabs('countryFilter', 'data-country');
    setupFilterTabs('categoryFilter', 'data-cat');

    // Search on enter
    const input = $('#jobSearchInput');
    if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter') doJobSearch(); });

    // Load boards
    loadJobBoards();
  }

  function getSuggestedTerms() {
    return [
      'Chef de piste hélicoptère',
      'Helicopter Landing Officer',
      'Responsable hélistation',
      'Helicopter operations manager',
      'Responsable opérations héliportées',
      'Technicien aéronautique hélicoptère',
      'CAMO manager',
      'Responsable navigabilité',
      'Aviation safety manager',
      'Flughelfer',
      'REGA jobs',
      'Swiss Helicopter emploi',
      'Airbus Helicopters carrière',
      'Maintenance PART-145'
    ];
  }

  function setupFilterTabs(containerId, attr) {
    const container = $(`#${containerId}`);
    if (!container) return;
    container.querySelectorAll('.filter-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        container.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        doJobSearch();
      });
    });
  }

  async function loadJobBoards() {
    try {
      const boards = await api('/jobs/boards');
      state.jobBoards = boards;
      renderJobBoards(boards);
    } catch (e) {
      console.error('Failed to load job boards:', e);
    }
  }

  function renderJobBoards(boards) {
    const list = $('#boardsList');
    if (!list) return;

    const countryFilter = document.querySelector('#countryFilter .filter-tab.active')?.dataset.country || 'all';
    const categoryFilter = document.querySelector('#categoryFilter .filter-tab.active')?.dataset.cat || 'all';

    let html = '';

    const countries = {
      switzerland: { flag: '🇨🇭', label: 'Suisse', key: 'ch' },
      france: { flag: '🇫🇷', label: 'France', key: 'fr' },
      international: { flag: '🌍', label: 'International', key: 'intl' }
    };

    for (const [countryKey, info] of Object.entries(countries)) {
      if (countryFilter !== 'all' && countryFilter !== info.key) continue;

      let countryBoards = boards[countryKey] || [];
      if (categoryFilter !== 'all') {
        countryBoards = countryBoards.filter(b => b.type === categoryFilter);
      }
      if (countryBoards.length === 0) continue;

      html += `<div class="section-header"><div class="section-title">${info.flag} ${info.label}</div></div>`;

      for (const board of countryBoards) {
        const typeLabels = {
          aviation_direct: '✈️',
          aviation_specialized: '🔍',
          general: '💼',
          professional: '👔',
          government: '🏛️',
          cadres: '👔'
        };
        const icon = typeLabels[board.type] || '💼';

        html += `
          <a class="board-card" href="${board.searchUrl.replace('{query}', 'helicopter')}" target="_blank" rel="noopener">
            <div class="board-card-icon">${icon}</div>
            <div class="board-card-info">
              <div class="board-card-name">${board.name}</div>
              <div class="board-card-desc">${board.description}</div>
            </div>
            <div class="board-card-arrow">→</div>
          </a>
        `;
      }
    }

    list.innerHTML = html || '<div class="empty-state"><div class="empty-state-text">Aucun résultat pour ces filtres</div></div>';
  }

  async function doJobSearch() {
    const query = $('#jobSearchInput')?.value || '';
    const country = document.querySelector('#countryFilter .filter-tab.active')?.dataset.country || 'all';
    const category = document.querySelector('#categoryFilter .filter-tab.active')?.dataset.cat || 'all';

    if (state.jobBoards) {
      renderJobBoards(state.jobBoards);
    }

    if (query) {
      try {
        const results = await api(`/jobs/search?q=${encodeURIComponent(query)}&country=${country}&category=${category}`);
        state.searchResults = results;
        renderSearchResults(results);
      } catch (e) {
        toast('Erreur de recherche');
      }
    }
  }

  function renderSearchResults(results) {
    const list = $('#boardsList');
    if (!list) return;

    if (!results.allResults?.length) {
      list.innerHTML = '<div class="empty-state"><div class="empty-state-text">Aucun résultat</div></div>';
      return;
    }

    let html = `<div class="section-header"><div class="section-title">Résultats pour "${results.query}" (${results.total})</div></div>`;

    for (const r of results.allResults) {
      const typeLabels = {
        aviation_direct: '✈️ Compagnie',
        aviation_specialized: '🔍 Site aéro',
        general: '💼 Général',
        professional: '👔 Pro',
        government: '🏛️ Public',
        cadres: '👔 Cadres'
      };

      html += `
        <div class="job-card">
          <div class="job-card-title">${r.source}</div>
          <div class="job-card-company">${r.description}</div>
          <div class="job-card-meta">
            <span class="tag tag-blue">${typeLabels[r.type] || r.type}</span>
          </div>
          <div class="job-card-actions">
            <a href="${r.searchUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-sm" style="flex: 1;">
              Voir les offres →
            </a>
            <button class="btn btn-secondary btn-sm" onclick="window._app.saveJob({title: '${r.source}', company: '${r.description}', url: '${r.searchUrl}', source: '${r.source}'})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
            </button>
          </div>
        </div>
      `;
    }

    list.innerHTML = html;
  }

  function searchJobs(term) {
    navigate('jobs');
    setTimeout(() => {
      const input = $('#jobSearchInput');
      if (input) {
        input.value = term;
        doJobSearch();
      }
    }, 100);
  }

  async function saveJob(job) {
    try {
      const result = await api('/jobs/save', {
        method: 'POST',
        body: JSON.stringify(job)
      });
      state.savedJobs.push(result.job);
      toast('Offre sauvegardée !');
    } catch (e) {
      toast('Erreur lors de la sauvegarde');
    }
  }

  // ============================================================
  //  PROFILE PAGE
  // ============================================================
  function renderProfile() {
    const p = state.profile || {};
    const info = p.personalInfo || {};
    const skills = p.skills || {};

    content.innerHTML = `
      <div class="animate-in">
        <!-- Personal info -->
        <div class="card">
          <div class="card-title" style="margin-bottom: 12px;">Informations personnelles</div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div class="form-group">
              <label class="form-label">Prénom</label>
              <input class="form-input" id="pFirstName" value="${info.firstName || ''}">
            </div>
            <div class="form-group">
              <label class="form-label">Nom</label>
              <input class="form-input" id="pLastName" value="${info.lastName || ''}">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input class="form-input" id="pEmail" type="email" value="${info.email || ''}">
          </div>
          <div class="form-group">
            <label class="form-label">Téléphone</label>
            <input class="form-input" id="pPhone" type="tel" value="${info.phone || ''}" placeholder="+974 XXXX XXXX / +41 XX XXX XX XX">
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div class="form-group">
              <label class="form-label">Ville</label>
              <input class="form-input" id="pCity" value="${info.city || ''}">
            </div>
            <div class="form-group">
              <label class="form-label">Pays actuel</label>
              <select class="form-select" id="pCountry">
                <option value="Qatar" ${info.country === 'Qatar' ? 'selected' : ''}>Qatar</option>
                <option value="Suisse" ${info.country === 'Suisse' ? 'selected' : ''}>Suisse</option>
                <option value="France" ${info.country === 'France' ? 'selected' : ''}>France</option>
                <option value="Autre" ${!['Qatar', 'Suisse', 'France', ''].includes(info.country || '') ? 'selected' : ''}>Autre</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">LinkedIn</label>
            <input class="form-input" id="pLinkedIn" value="${info.linkedIn || ''}" placeholder="https://linkedin.com/in/...">
          </div>
        </div>

        <!-- Title & Summary -->
        <div class="card">
          <div class="card-title" style="margin-bottom: 12px;">Titre & Résumé</div>
          <div class="form-group">
            <label class="form-label">Titre professionnel</label>
            <input class="form-input" id="pTitle" value="${p.title || 'Chef de Piste Hélicoptère'}" placeholder="Ex: Chef de Piste Hélicoptère / HLO">
            <div class="form-hint">Titres suggérés : Chef de Piste, Responsable Opérations Héliportées, Helicopter Landing Officer, Responsable Hélistation</div>
          </div>
          <div class="form-group">
            <label class="form-label">Résumé professionnel</label>
            <textarea class="form-textarea" id="pSummary" rows="4" placeholder="Décrivez votre parcours, vos compétences clés et vos objectifs professionnels...">${p.summary || ''}</textarea>
            <div class="form-hint">Conseil : mentionnez votre expérience au Qatar, vos compétences en gestion de flotte et votre volonté de travailler en Suisse/France</div>
          </div>
        </div>

        <!-- Experiences -->
        <div class="section-header">
          <div class="section-title">Expériences professionnelles</div>
          <button class="section-action" onclick="window._app.showExpForm()">+ Ajouter</button>
        </div>
        <div id="expList">
          ${(p.experiences || []).map(exp => renderExpCard(exp)).join('')}
          ${(p.experiences || []).length === 0 ? '<div class="empty-state"><div class="empty-state-icon">💼</div><div class="empty-state-text">Ajoutez vos expériences professionnelles</div></div>' : ''}
        </div>

        <!-- Education -->
        <div class="section-header">
          <div class="section-title">Formation</div>
          <button class="section-action" onclick="window._app.showEduForm()">+ Ajouter</button>
        </div>
        <div id="eduList">
          ${(p.education || []).map(edu => `
            <div class="exp-card">
              <div class="exp-card-title">${edu.degree || edu.title || ''}</div>
              <div class="exp-card-company">${edu.school || ''}</div>
              <div class="exp-card-period">${edu.year || ''}</div>
            </div>
          `).join('')}
          ${(p.education || []).length === 0 ? '<div class="empty-state"><div class="empty-state-icon">🎓</div><div class="empty-state-text">Ajoutez vos formations</div></div>' : ''}
        </div>

        <!-- Skills -->
        <div class="card">
          <div class="card-title" style="margin-bottom: 12px;">Compétences techniques</div>
          <div class="form-group">
            <label class="form-label">Compétences techniques</label>
            <textarea class="form-textarea" id="pTechnical" rows="3" placeholder="Séparez par des virgules : Gestion de flotte hélicoptère, Navigabilité EASA, PART-145...">${(skills.technical || []).join(', ')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Certifications & Habilitations</label>
            <textarea class="form-textarea" id="pCertifications" rows="3" placeholder="Séparez par des virgules : EASA Part-66, OPITO HLO, PART-145...">${(skills.certifications || []).join(', ')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Logiciels & Outils</label>
            <textarea class="form-textarea" id="pSoftware" rows="2" placeholder="Séparez par des virgules : SAP, AMOS, CAMP...">${(skills.software || []).join(', ')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Langues</label>
            <textarea class="form-textarea" id="pLanguages" rows="2" placeholder="Ex: Français (natif), Anglais (courant), Arabe (intermédiaire)...">${(skills.languages || []).join(', ')}</textarea>
          </div>
        </div>

        <!-- Preferences -->
        <div class="card">
          <div class="card-title" style="margin-bottom: 12px;">Préférences de recherche</div>
          <div class="form-group">
            <label class="form-label">Types de contrat souhaités</label>
            <div style="display: flex; flex-wrap: wrap; gap: 6px;" id="jobTypeChips">
              ${['CDI', 'CDD', 'Intérim', 'Freelance'].map(t => `
                <label class="suggestion-pill" style="cursor: pointer;">
                  <input type="checkbox" value="${t}" ${(p.preferences?.jobTypes || []).includes(t) ? 'checked' : ''} style="display:none;">
                  ${t}
                </label>
              `).join('')}
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Prêt à déménager ?</label>
            <select class="form-select" id="pRelocate">
              <option value="true" ${p.preferences?.willingToRelocate !== false ? 'selected' : ''}>Oui</option>
              <option value="false" ${p.preferences?.willingToRelocate === false ? 'selected' : ''}>Non</option>
            </select>
          </div>
        </div>

        <!-- Save -->
        <button class="btn btn-primary btn-block" onclick="window._app.saveProfile()" style="margin-bottom: 20px;">
          Sauvegarder le profil
        </button>
      </div>
    `;

    // Chip toggle behavior
    $$('#jobTypeChips label').forEach(label => {
      const cb = label.querySelector('input');
      if (cb.checked) label.style.background = 'var(--accent)';
      if (cb.checked) label.style.color = '#fff';
      label.addEventListener('click', () => {
        cb.checked = !cb.checked;
        label.style.background = cb.checked ? 'var(--accent)' : '';
        label.style.color = cb.checked ? '#fff' : '';
      });
    });
  }

  function renderExpCard(exp) {
    return `
      <div class="exp-card">
        <div class="exp-card-title">${exp.title || ''}</div>
        <div class="exp-card-company">${exp.company || ''}</div>
        <div class="exp-card-period">${exp.startDate || ''} - ${exp.endDate || 'Présent'} ${exp.location ? '| ' + exp.location : ''}</div>
        ${exp.description ? `<div class="exp-card-desc">${exp.description.replace(/\n/g, '<br>')}</div>` : ''}
        <div class="exp-card-actions">
          <button class="btn btn-secondary btn-sm" onclick="window._app.editExp('${exp.id}')">Modifier</button>
          <button class="btn btn-danger btn-sm" onclick="window._app.deleteExp('${exp.id}')">Supprimer</button>
        </div>
      </div>
    `;
  }

  async function saveProfile() {
    const profile = {
      personalInfo: {
        firstName: $('#pFirstName')?.value || '',
        lastName: $('#pLastName')?.value || '',
        email: $('#pEmail')?.value || '',
        phone: $('#pPhone')?.value || '',
        city: $('#pCity')?.value || '',
        country: $('#pCountry')?.value || 'Qatar',
        linkedIn: $('#pLinkedIn')?.value || '',
        targetCountries: ['Suisse', 'France']
      },
      title: $('#pTitle')?.value || '',
      summary: $('#pSummary')?.value || '',
      experiences: state.profile?.experiences || [],
      education: state.profile?.education || [],
      skills: {
        technical: parseCSV($('#pTechnical')?.value),
        certifications: parseCSV($('#pCertifications')?.value),
        software: parseCSV($('#pSoftware')?.value),
        languages: parseCSV($('#pLanguages')?.value)
      },
      preferences: {
        jobTypes: [...$$('#jobTypeChips input:checked')].map(cb => cb.value),
        willingToRelocate: $('#pRelocate')?.value === 'true',
        sectors: ['Aviation', 'Aéronautique', 'Défense', 'Transport aérien']
      }
    };

    try {
      await api('/profile/', { method: 'PUT', body: JSON.stringify(profile) });
      state.profile = profile;
      updateUserInfo();
      toast('Profil sauvegardé !');
    } catch (e) {
      toast('Erreur lors de la sauvegarde');
    }
  }

  function parseCSV(str) {
    if (!str) return [];
    return str.split(',').map(s => s.trim()).filter(Boolean);
  }

  function showExpForm(existing = null) {
    showModal('Ajouter une expérience', `
      <div class="form-group">
        <label class="form-label">Intitulé du poste</label>
        <input class="form-input" id="expTitle" value="${existing?.title || ''}" placeholder="Ex: Chef de Piste Hélicoptère">
      </div>
      <div class="form-group">
        <label class="form-label">Entreprise / Organisation</label>
        <input class="form-input" id="expCompany" value="${existing?.company || ''}" placeholder="Ex: Qatar Executive Aviation">
      </div>
      <div class="form-group">
        <label class="form-label">Lieu</label>
        <input class="form-input" id="expLocation" value="${existing?.location || ''}" placeholder="Ex: Doha, Qatar">
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
        <div class="form-group">
          <label class="form-label">Date de début</label>
          <input class="form-input" id="expStart" type="month" value="${existing?.startDate || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Date de fin</label>
          <input class="form-input" id="expEnd" type="month" value="${existing?.endDate || ''}" placeholder="Vide = en cours">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Description des missions</label>
        <textarea class="form-textarea" id="expDesc" rows="5" placeholder="Décrivez vos responsabilités, une par ligne :&#10;- Gestion de la flotte de X hélicoptères&#10;- Coordination des opérations au sol&#10;- Suivi de navigabilité...">${existing?.description || ''}</textarea>
      </div>
      <button class="btn btn-primary" onclick="window._app.submitExp('${existing?.id || ''}')">
        ${existing ? 'Modifier' : 'Ajouter'}
      </button>
    `);
  }

  async function submitExp(existingId) {
    const data = {
      title: $('#expTitle')?.value || '',
      company: $('#expCompany')?.value || '',
      location: $('#expLocation')?.value || '',
      startDate: $('#expStart')?.value || '',
      endDate: $('#expEnd')?.value || '',
      description: $('#expDesc')?.value || ''
    };

    try {
      if (existingId) {
        await api(`/profile/experience/${existingId}`, { method: 'PUT', body: JSON.stringify(data) });
        const idx = state.profile.experiences.findIndex(e => e.id === existingId);
        if (idx >= 0) state.profile.experiences[idx] = { ...state.profile.experiences[idx], ...data };
      } else {
        const result = await api('/profile/experience', { method: 'POST', body: JSON.stringify(data) });
        if (!state.profile.experiences) state.profile.experiences = [];
        state.profile.experiences.unshift(result.experience);
      }
      closeModal();
      toast(existingId ? 'Expérience modifiée' : 'Expérience ajoutée');
      renderProfile();
    } catch (e) {
      toast('Erreur');
    }
  }

  async function deleteExp(id) {
    try {
      await api(`/profile/experience/${id}`, { method: 'DELETE' });
      state.profile.experiences = state.profile.experiences.filter(e => e.id !== id);
      toast('Expérience supprimée');
      renderProfile();
    } catch (e) {
      toast('Erreur lors de la suppression');
    }
  }

  function editExp(id) {
    const exp = state.profile?.experiences?.find(e => e.id === id);
    if (exp) showExpForm(exp);
  }

  function showEduForm() {
    showModal('Ajouter une formation', `
      <div class="form-group">
        <label class="form-label">Diplôme / Formation</label>
        <input class="form-input" id="eduDegree" placeholder="Ex: BTS Aéronautique, Licence Pro Maintenance...">
      </div>
      <div class="form-group">
        <label class="form-label">Établissement</label>
        <input class="form-input" id="eduSchool" placeholder="Ex: Lycée Aéronautique, ENAC...">
      </div>
      <div class="form-group">
        <label class="form-label">Année</label>
        <input class="form-input" id="eduYear" type="number" placeholder="Ex: 2018" min="1980" max="2030">
      </div>
      <button class="btn btn-primary" onclick="window._app.submitEdu()">Ajouter</button>
    `);
  }

  async function submitEdu() {
    const data = {
      degree: $('#eduDegree')?.value || '',
      school: $('#eduSchool')?.value || '',
      year: $('#eduYear')?.value || ''
    };

    try {
      const result = await api('/profile/education', { method: 'POST', body: JSON.stringify(data) });
      if (!state.profile.education) state.profile.education = [];
      state.profile.education.unshift(result.education);
      closeModal();
      toast('Formation ajoutée');
      renderProfile();
    } catch (e) {
      toast('Erreur');
    }
  }

  // ============================================================
  //  SAVED JOBS / CANDIDATURES PAGE
  // ============================================================
  function renderSaved() {
    const statusLabels = {
      saved: 'Sauvegardée',
      applied: 'Candidature envoyée',
      interview: 'Entretien',
      rejected: 'Refusée',
      offer: 'Offre reçue'
    };

    const statusColors = {
      saved: 'tag-gray',
      applied: 'tag-blue',
      interview: 'tag-orange',
      rejected: 'tag-red',
      offer: 'tag-green'
    };

    // Pipeline counts
    const counts = {};
    for (const s of ['saved', 'applied', 'interview', 'rejected', 'offer']) {
      counts[s] = state.savedJobs.filter(j => j.status === s).length;
    }

    content.innerHTML = `
      <div class="animate-in">
        <!-- Pipeline -->
        <div class="status-pipeline">
          <div class="status-step ${counts.saved > 0 ? 'active' : ''}">Sauvées<br><strong>${counts.saved}</strong></div>
          <div class="status-step ${counts.applied > 0 ? 'active' : ''}">Postulées<br><strong>${counts.applied}</strong></div>
          <div class="status-step ${counts.interview > 0 ? 'active' : ''}">Entretiens<br><strong>${counts.interview}</strong></div>
          <div class="status-step ${counts.offer > 0 ? 'completed' : ''}">Offres<br><strong>${counts.offer}</strong></div>
        </div>

        <!-- Filter tabs -->
        <div class="filter-tabs" id="savedFilter">
          <button class="filter-tab active" data-status="all">Tout (${state.savedJobs.length})</button>
          <button class="filter-tab" data-status="saved">Sauvées (${counts.saved})</button>
          <button class="filter-tab" data-status="applied">Postulées (${counts.applied})</button>
          <button class="filter-tab" data-status="interview">Entretiens (${counts.interview})</button>
          <button class="filter-tab" data-status="offer">Offres (${counts.offer})</button>
        </div>

        <!-- Jobs list -->
        <div id="savedJobsList">
          ${state.savedJobs.length === 0 ? `
            <div class="empty-state">
              <div class="empty-state-icon">📋</div>
              <div class="empty-state-title">Aucune candidature</div>
              <div class="empty-state-text">Sauvegardez des offres depuis la recherche d'emploi pour commencer à suivre vos candidatures.</div>
              <button class="btn btn-primary btn-sm" onclick="window._app.navigate('jobs')" style="width: auto; margin: 0 auto;">
                Chercher des offres
              </button>
            </div>
          ` : state.savedJobs.map(job => `
            <div class="job-card" data-status="${job.status}">
              <div style="display: flex; justify-content: space-between; align-items: start;">
                <div>
                  <div class="job-card-title">${job.title || 'Sans titre'}</div>
                  <div class="job-card-company">${job.company || ''}</div>
                </div>
                <span class="tag ${statusColors[job.status] || 'tag-gray'}">${statusLabels[job.status] || job.status}</span>
              </div>
              <div class="job-card-meta">
                <span>${job.source || ''}</span>
                <span>${new Date(job.savedDate).toLocaleDateString('fr-FR')}</span>
              </div>
              <div class="job-card-actions">
                <select class="form-select" style="flex: 1; padding: 6px 8px; font-size: 0.78rem;" onchange="window._app.updateJobStatus('${job.savedId}', this.value)">
                  ${Object.entries(statusLabels).map(([val, label]) =>
                    `<option value="${val}" ${job.status === val ? 'selected' : ''}>${label}</option>`
                  ).join('')}
                </select>
                ${job.url ? `<a href="${job.url}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Voir</a>` : ''}
                <button class="btn btn-danger btn-sm" onclick="window._app.deleteSavedJob('${job.savedId}')">✕</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    // Filter behavior
    const container = $('#savedFilter');
    if (container) {
      container.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
          container.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          const status = tab.dataset.status;
          $$('#savedJobsList .job-card').forEach(card => {
            card.style.display = (status === 'all' || card.dataset.status === status) ? '' : 'none';
          });
        });
      });
    }
  }

  async function updateJobStatus(id, status) {
    try {
      await api(`/jobs/saved/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      const job = state.savedJobs.find(j => j.savedId === id);
      if (job) job.status = status;
      toast('Statut mis à jour');
    } catch (e) {
      toast('Erreur');
    }
  }

  async function deleteSavedJob(id) {
    try {
      await api(`/jobs/saved/${id}`, { method: 'DELETE' });
      state.savedJobs = state.savedJobs.filter(j => j.savedId !== id);
      toast('Offre supprimée');
      renderSaved();
    } catch (e) {
      toast('Erreur');
    }
  }

  // ============================================================
  //  MODAL
  // ============================================================
  function showModal(title, bodyHtml) {
    let overlay = $('.modal-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'modal-overlay';
      overlay.innerHTML = `<div class="modal"><div class="modal-handle"></div><div class="modal-title"></div><div class="modal-body"></div></div>`;
      document.body.appendChild(overlay);
      overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
    }
    overlay.querySelector('.modal-title').textContent = title;
    overlay.querySelector('.modal-body').innerHTML = bodyHtml;
    requestAnimationFrame(() => overlay.classList.add('active'));
  }

  function closeModal() {
    const overlay = $('.modal-overlay');
    if (overlay) overlay.classList.remove('active');
  }

  // ============================================================
  //  INIT
  // ============================================================
  window._app = {
    navigate, searchJobs, saveJob, deleteCV, generateCV,
    saveProfile, showExpForm, submitExp, deleteExp, editExp,
    showEduForm, submitEdu, updateJobStatus, deleteSavedJob,
    doJobSearch, showCVDetail: (id) => {}
  };

  // Load data and render
  loadData().then(() => renderDashboard());

})();
