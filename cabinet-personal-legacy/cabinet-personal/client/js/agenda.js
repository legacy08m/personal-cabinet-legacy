// jurnal personal cu spatii si pagini; 4 tipuri de blocuri: paragraf, titlu, lista cu puncte, lista de sarcini

// iese din fullscreen daca a fost activat accidental, doar in tab-ul Agenda
document.addEventListener('fullscreenchange', () => {
    if (AppState.currentTab === 'agenda' && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
    }
});

// starea modulului Agenda (spatiu curent, pagina curenta, continut)
const agendaState = {
    spaces: [],
    currentSpaceId: null,
    pages: [],
    currentPageId: null,
    currentPageContent: [],
    sidebarCollapsed: false,
    currentFocusedBlockIndex: null,
    editorContainer: null
};

function renderAgenda() {
    updateHeader('Agendă', '');

    const agendaHTML = `
    <div class="agenda-header">
      <button id="btn-toggle-sidebar" class="btn-toggle-sidebar">☰</button>
      <span class="separator">|</span>
      <h2 id="page-header-title" class="page-header-title">Agendă</h2>
      <div id="page-header-actions" class="page-header-actions"></div>
    </div>
    <div id="agenda-main-layout" class="agenda-layout ${agendaState.sidebarCollapsed ? 'sidebar-collapsed' : 'sidebar-expanded'}">
      <div id="spaces-panel" class="agenda-sidebar ${agendaState.sidebarCollapsed ? 'collapsed' : 'expanded'}">
        <div id="spaces-header" class="spaces-header">
          <h3>Spații</h3>
          <button id="btn-new-space" class="btn-action">+</button>
        </div>
        <div id="spaces-list"></div>
      </div>
      <div class="content-area">
        <div class="pages-panel">
          <div class="pages-header">
            <h3 id="pages-title">Alege un spațiu</h3>
            <button id="btn-new-page" class="btn-action">+ Pagină nouă</button>
          </div>
          <div id="pages-list" class="pages-list"></div>
          <div id="empty-pages-state" class="empty-state">
            <p>Nu există încă pagini în acest spațiu</p>
            <button id="btn-create-first-page" class="btn-action btn-action-primary">+ Creează prima pagină</button>
          </div>
        </div>
        <div id="editor-container" class="editor-container"></div>
        <div id="empty-state-no-space" class="empty-state-full">
          <div class="empty-icon"></div>
          <h4>Alege un spațiu</h4>
          <p>Selectează un spațiu din stânga sau creează unul nou pentru a începe</p>
        </div>
        <div id="empty-state-no-page" class="empty-state-full" style="display: none;">
          <div class="empty-icon"></div>
          <h4>Nu există pagini</h4>
          <p>Creează o pagină nouă pentru a începe</p>
        </div>
      </div>
    </div>
  `;

    DOM.contentBody.innerHTML = agendaHTML;
    agendaState.editorContainer = document.getElementById('editor-container');
  
    // previne pierderea focusului din editor cand se apasa butonul de sidebar
    document.getElementById('btn-toggle-sidebar')?.addEventListener('mousedown', (e) => {
        e.preventDefault();
    });
  
    addModalToDOM();
    loadSpaces();
}

function addModalToDOM() {
    if (document.getElementById('modal-create-item')) return;
    const modal = document.createElement('div');
    modal.id = 'modal-create-item';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
    <div class="modal-content">
      <h3 id="modal-title" class="modal-title">Creează</h3>
      <input id="modal-input" type="text" placeholder="Titlu..." class="modal-input" />
      <div class="modal-actions">
        <button id="modal-cancel-btn" class="btn-secondary">Anulează</button>
        <button id="modal-submit-btn" class="btn-primary">Creează</button>
      </div>
    </div>
  `;
    document.body.appendChild(modal);
    modal.querySelector('#modal-cancel-btn').addEventListener('click', () => { modal.style.display = 'none'; });
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
}

async function loadSpaces() {
    try {
        const savedSpaceId = agendaState.currentSpaceId;
        const savedPageId  = agendaState.currentPageId;

        const response = await authFetch('/api/journal/spaces');
        if (!response) return;
        const result = await response.json();
        if (result.success) {
            agendaState.spaces = result.data;
            renderSpacesList();
            attachAgendaListeners();

            if (savedSpaceId && agendaState.spaces.some(s => s.id === savedSpaceId)) {
                const pagesRes = await authFetch(`/api/journal/spaces/${savedSpaceId}/pages`);
                if (!pagesRes) return;
                const pagesResult = await pagesRes.json();
                if (pagesResult.success) {
                    agendaState.currentSpaceId = savedSpaceId;
                    agendaState.pages = pagesResult.data;
                    if (savedPageId && pagesResult.data.some(p => p.id === savedPageId)) {
                        await loadPage(savedPageId);
                    } else {
                        agendaState.currentPageId = null;
                        agendaState.currentPageContent = [];
                        agendaState.currentFocusedBlockIndex = null;
                        renderPagesList();
                        updatePageContent();
                    }
                }
            } else {
                agendaState.currentSpaceId = null;
                agendaState.currentPageId  = null;
                updatePageContent();
            }
        }
    } catch (error) { console.error('Eroare la incarcarea spatiilor:', error); }
}

function renderSpacesList() {
    const spacesList = document.getElementById('spaces-list');
    if (!spacesList) return;
    spacesList.innerHTML = agendaState.spaces.map(space => `
    <div class="agenda-space-item${space.id === agendaState.currentSpaceId ? ' active' : ''}" data-space-id="${space.id}">
      <span>${escapeHtml(space.title || '')}</span>
      <button class="btn-delete-space" data-space-id="${space.id}">×</button>
    </div>
  `).join('');
}

async function loadPagesForSpace(spaceId) {
    try {
        agendaState.currentSpaceId = spaceId;
        const response = await authFetch(`/api/journal/spaces/${spaceId}/pages`);
        if (!response) return;
        const result = await response.json();
        if (result.success) {
            agendaState.pages = result.data;
            agendaState.currentPageId = null;
            agendaState.currentPageContent = [];
            agendaState.currentFocusedBlockIndex = null;
            renderSpacesList();
            renderPagesList();
            updatePageContent();
        }
    } catch (error) { console.error('Eroare la incarcarea paginilor:', error); }
}

function renderPagesList() {
    const pagesList = document.getElementById('pages-list');
    const emptyPagesState = document.getElementById('empty-pages-state');
    if (!pagesList) return;
    if (agendaState.pages.length === 0) {
        pagesList.innerHTML = '';
        if (emptyPagesState) emptyPagesState.style.display = 'block';
        return;
    }
    if (emptyPagesState) emptyPagesState.style.display = 'none';
    pagesList.innerHTML = agendaState.pages.map(page => `
    <div class="agenda-page-item${page.id === agendaState.currentPageId ? ' active' : ''}" data-page-id="${page.id}">
      <span>${escapeHtml(page.title || 'Fără titlu')}</span>
      <button class="btn-delete-page" data-page-id="${page.id}">X</button>
    </div>
  `).join('');
}

async function loadPage(pageId) {
    try {
        const response = await authFetch(`/api/journal/pages/${pageId}`);
        if (!response) return;
        const result = await response.json();
        if (result.success) {
            agendaState.currentPageId = pageId;
            agendaState.currentFocusedBlockIndex = null;
            let content = result.data.content;
            if (typeof content === 'string') {
                try { content = JSON.parse(content); } 
                catch (e) { content = [{id: 'b1', type: 'paragraph', text: ''}]; }
            }
            if (!Array.isArray(content) || content.length === 0) {
                content = [{id: 'b1', type: 'paragraph', text: ''}];
            }
            agendaState.currentPageContent = content;
            renderPagesList();
            updatePageContent();
        }
    } catch (error) { console.error('Eroare la incarcarea paginii:', error); }
}

function updatePageContent() {
    const editorContainer = document.getElementById('editor-container');
    const emptyStateNoSpace = document.getElementById('empty-state-no-space');
    const emptyStateNoPage = document.getElementById('empty-state-no-page');
    const newPageBtn = document.getElementById('btn-new-page');
    const pagesTitle = document.getElementById('pages-title');
    const pageHeaderTitle = document.getElementById('page-header-title');
    const pageHeaderActions = document.getElementById('page-header-actions');

    if (!agendaState.currentSpaceId) {
        if (editorContainer) editorContainer.style.display = 'none';
        if (emptyStateNoSpace) emptyStateNoSpace.style.display = 'flex';
        if (emptyStateNoPage) emptyStateNoPage.style.display = 'none';
        if (newPageBtn) newPageBtn.style.display = 'none';
        if (pagesTitle) pagesTitle.textContent = 'Alege un spațiu';
        if (pageHeaderTitle) pageHeaderTitle.textContent = 'Agendă';
        if (pageHeaderActions) pageHeaderActions.innerHTML = '';
        return;
    }

    const currentSpace = agendaState.spaces.find(s => s.id === agendaState.currentSpaceId);
    if (pagesTitle && currentSpace) {
        pagesTitle.innerHTML = `${escapeHtml(currentSpace.title)} <button id="btn-rename-space" title="Redenumește" style="background:none;border:none;color:rgba(255,255,255,0.35);cursor:pointer;font-size:13px;padding:0 4px;vertical-align:middle;">✎</button>`;
        document.getElementById('btn-rename-space')?.addEventListener('click', () => startRenameSpace(currentSpace));
    }
    if (newPageBtn) newPageBtn.style.display = 'inline-block';

    if (!agendaState.currentPageId) {
        if (editorContainer) editorContainer.style.display = 'none';
        if (emptyStateNoSpace) emptyStateNoSpace.style.display = 'none';
        if (emptyStateNoPage) emptyStateNoPage.style.display = 'flex';
        if (pageHeaderTitle) pageHeaderTitle.textContent = currentSpace ? currentSpace.title : 'Agendă';
        if (pageHeaderActions) pageHeaderActions.innerHTML = '';
        return;
    }

    if (editorContainer) editorContainer.style.display = 'block';
    if (emptyStateNoSpace) emptyStateNoSpace.style.display = 'none';
    if (emptyStateNoPage) emptyStateNoPage.style.display = 'none';

    const currentPage = agendaState.pages.find(p => p.id === agendaState.currentPageId);
    if (!currentPage) return;

    if (pageHeaderTitle) pageHeaderTitle.textContent = currentPage.title || 'Fără titlu';
    if (pageHeaderActions) {
        pageHeaderActions.innerHTML = `
      <button id="btn-save-page" class="btn-primary">Salvează</button>
      <button id="btn-delete-page" class="btn-danger">Șterge</button>
    `;
    }

    let editorHTML = `
    <div class="editor-wrapper">
      <input id="page-title" type="text" value="${escapeHtml(currentPage.title || '')}" placeholder="Titlu pagină" class="page-title" />
      <div class="editor-toolbar" id="editor-toolbar">
        <button class="toolbar-btn" data-type="paragraph" title="Text">T</button>
        <span style="color:rgba(255,255,255,0.15);margin:0 2px;">|</span>
        <button class="toolbar-btn" data-type="h1" title="Heading 1">H1</button>
        <button class="toolbar-btn" data-type="h2" title="Heading 2">H2</button>
        <button class="toolbar-btn" data-type="h3" title="Heading 3">H3</button>
        <span style="color:rgba(255,255,255,0.15);margin:0 2px;">|</span>
        <button class="toolbar-btn" data-type="bullets" title="Bulleted list">•</button>
        <button class="toolbar-btn" data-type="numbered" title="Numbered list">1.</button>
        <button class="toolbar-btn" data-type="todo" title="To-do list">✓</button>
        <button class="toolbar-btn" data-type="toggle" title="Toggle list">▶</button>
      </div>
      <div id="blocks-container" class="blocks-container">
        ${renderBlocks(agendaState.currentPageContent)}
      </div>
    </div>
  `;

    editorContainer.innerHTML = editorHTML;
    attachBlockListeners();
    attachSaveListeners();
}

function renderBlocks(blocks) {
    if (!Array.isArray(blocks) || blocks.length === 0) {
        return '<p class="empty-blocks-message">Gol. Tastați pentru a începe.</p>';
    }
    return blocks.map((block, idx) => {
        const blockId = `b_${idx}`;
        if (block.type === 'paragraph') {
            return `<div class="editor-block" data-block-id="${blockId}" data-block-index="${idx}" data-type="paragraph">
        <p contenteditable="true" class="block-content paragraph-block">${escapeHtml(block.text || '')}</p></div>`;
        }
        // headinguri h1-h4; 'heading' e tratat ca h2
        if (block.type === 'heading' || block.type === 'h2') {
            return `<div class="editor-block" data-block-id="${blockId}" data-block-index="${idx}" data-type="h2">
        <h2 contenteditable="true" class="block-content heading-block">${escapeHtml(block.text || '')}</h2></div>`;
        }
        if (block.type === 'h1') {
            return `<div class="editor-block" data-block-id="${blockId}" data-block-index="${idx}" data-type="h1">
        <h1 contenteditable="true" class="block-content h1-block" style="font-size:2em;font-weight:800;margin:12px 0 4px;">${escapeHtml(block.text || '')}</h1></div>`;
        }
        if (block.type === 'h3') {
            return `<div class="editor-block" data-block-id="${blockId}" data-block-index="${idx}" data-type="h3">
        <h3 contenteditable="true" class="block-content h3-block" style="font-size:1.2em;font-weight:700;margin:10px 0 4px;">${escapeHtml(block.text || '')}</h3></div>`;
        }
        if (block.type === 'h4') {
            return `<div class="editor-block" data-block-id="${blockId}" data-block-index="${idx}" data-type="h4">
        <h4 contenteditable="true" class="block-content h4-block" style="font-size:1em;font-weight:700;margin:8px 0 4px;color:rgba(255,255,255,0.7);">${escapeHtml(block.text || '')}</h4></div>`;
        }
        if (block.type === 'numbered') {
            const itemsHTML = (block.items || []).map((item, i) =>
                `<li contenteditable="true" class="numbered-item" data-item-idx="${i}">${escapeHtml(item.text || '')}</li>`).join('');
            return `<div class="editor-block" data-block-id="${blockId}" data-block-index="${idx}" data-type="numbered">
        <ol class="numbered-list" style="padding-left:24px;margin:4px 0;">${itemsHTML || '<li contenteditable="true" class="numbered-item"></li>'}</ol></div>`;
        }
        if (block.type === 'toggle') {
            const collapsed = block.collapsed !== false;
            const bodyDisplay = collapsed ? 'none' : 'block';
            const arrow = collapsed ? '▶' : '▼';
            return `<div class="editor-block" data-block-id="${blockId}" data-block-index="${idx}" data-type="toggle">
        <div style="display:flex;align-items:flex-start;gap:6px;">
          <button class="toggle-arrow" data-block-index="${idx}" style="background:none;border:none;color:rgba(255,255,255,0.5);cursor:pointer;font-size:10px;padding:4px 2px;flex-shrink:0;line-height:1.6;">${arrow}</button>
          <div contenteditable="true" class="block-content toggle-title" style="flex:1;font-weight:600;">${escapeHtml(block.text || '')}</div>
        </div>
        <div class="toggle-body" style="display:${bodyDisplay};margin-left:22px;border-left:2px solid rgba(255,255,255,0.1);padding-left:10px;margin-top:4px;">
          <div contenteditable="true" class="toggle-body-content" style="min-height:24px;color:rgba(255,255,255,0.75);">${escapeHtml(block.body || '')}</div>
        </div>
      </div>`;
        }
        if (block.type === 'bullets') {
            const itemsHTML = (block.items || []).map(item => 
                `<li contenteditable="true" class="bullet-item">${escapeHtml(item.text || '')}</li>`).join('');
            return `<div class="editor-block" data-block-id="${blockId}" data-block-index="${idx}" data-type="bullets">
        <ul class="bullets-list">${itemsHTML || '<li class="bullet-item" contenteditable="true"></li>'}</ul></div>`;
        }
        if (block.type === 'todo') {
            const itemsHTML = (block.items || []).map((item, itemIdx) => `
        <li class="todo-item-wrapper">
          <input type="checkbox" class="todo-checkbox" data-block-index="${idx}" data-item-idx="${itemIdx}" ${item.checked ? 'checked' : ''} />
          <span contenteditable="true" class="todo-item" data-item-idx="${itemIdx}">${escapeHtml(item.text || '')}</span>
        </li>`).join('');
            return `<div class="editor-block" data-block-id="${blockId}" data-block-index="${idx}" data-type="todo">
        <ul class="todo-list">${itemsHTML || '<li class="todo-item-wrapper"><input type="checkbox" class="todo-checkbox" /><span contenteditable="true" class="todo-item"></span></li>'}</ul></div>`;
        }
        return '';
    }).join('');
}

function getFocusedBlockIndex() {
    const activeEl = document.activeElement;
    if (!activeEl) return null;
    const block = activeEl.closest('.editor-block');
    if (!block) return null;
    const index = parseInt(block.dataset.blockIndex);
    return isNaN(index) ? null : index;
}


function addBlockAfterFocused(type) {
    agendaState.currentPageContent = collectBlocksFromUI();
    const insertIndex = agendaState.currentFocusedBlockIndex !== null ? agendaState.currentFocusedBlockIndex + 1 : agendaState.currentPageContent.length;
    const newBlock = { id: `b_${Date.now()}`, type, text: '', items: [] };
    if (['paragraph','h1','h2','h3','h4'].includes(type)) {
        newBlock.text = '';
    } else if (type === 'bullets' || type === 'numbered') {
        newBlock.items = [{ id: 'i1', text: '' }];
    } else if (type === 'todo') {
        newBlock.items = [{ id: 't1', text: '', checked: false }];
    } else if (type === 'toggle') {
        newBlock.text = '';
        newBlock.body = '';
        newBlock.collapsed = false;
    }
    agendaState.currentPageContent.splice(insertIndex, 0, newBlock);
    updatePageContent();
    setTimeout(() => {
        const newBlockEl = document.querySelector(`.editor-block[data-block-index="${insertIndex}"]`);
        if (newBlockEl) {
            const editable = newBlockEl.querySelector('[contenteditable="true"]');
            if (editable) editable.focus();
        }
    }, 50);
}

function deleteBlockAtIndex(index) {
    if (agendaState.currentPageContent.length <= 1) {
        console.warn('Nu se poate șterge ultimul bloc');
        return;
    }
    agendaState.currentPageContent.splice(index, 1);
    updatePageContent();
    const newFocusIndex = Math.max(0, index - 1);
    setTimeout(() => {
        const focusBlock = document.querySelector(`.editor-block[data-block-index="${newFocusIndex}"]`);
        if (focusBlock) {
            const editable = focusBlock.querySelector('[contenteditable="true"]');
            if (editable) editable.focus();
        }
    }, 50);
}

function changeBlockType(index, newType) {
    agendaState.currentPageContent = collectBlocksFromUI();
    const block = agendaState.currentPageContent[index];
    if (!block) return;
    const currentText = block.text || (block.items?.[0]?.text) || '';
    const isTextType = ['paragraph','h1','h2','h3','h4'].includes(newType);
    const isListType = ['bullets','numbered'].includes(newType);
    const newBlock = {
        ...block,
        type: newType,
        text: isTextType || newType === 'toggle' ? currentText : '',
        body: newType === 'toggle' ? (block.body || '') : undefined,
        collapsed: newType === 'toggle' ? false : undefined,
        items: isListType ? (currentText ? [{id:'i1', text:currentText}] : [{id:'i1', text:''}])
                  : newType === 'todo' ? (currentText ? [{id:'t1', text:currentText, checked:false}] : [{id:'t1', text:'', checked:false}])
                  : []
    };
    agendaState.currentPageContent[index] = newBlock;
    updatePageContent();
    setTimeout(() => {
        const blockEl = document.querySelector(`.editor-block[data-block-index="${index}"]`);
        if (blockEl) {
            const editable = blockEl.querySelector('[contenteditable="true"]');
            if (editable) editable.focus();
        }
    }, 50);
}

function collectBlocksFromUI() {
    const blocks = [];
    const blockElements = document.querySelectorAll('.editor-block');
    blockElements.forEach((el, idx) => {
        const type = el.dataset.type;
        const blockId = `b_${idx}`;
        if (['paragraph','h1','h2','h3','h4','heading'].includes(type)) {
            const content = el.querySelector('.block-content');
            // 'heading' devine 'h2'
            blocks.push({ id: blockId, type: type === 'heading' ? 'h2' : type, text: content?.innerText || '' });
        } else if (type === 'bullets') {
            const items = Array.from(el.querySelectorAll('.bullet-item')).map((li, i) => ({id: `i_${i}`, text: li.innerText || ''}));
            blocks.push({ id: blockId, type, items });
        } else if (type === 'numbered') {
            const items = Array.from(el.querySelectorAll('.numbered-item')).map((li, i) => ({id: `i_${i}`, text: li.innerText || ''}));
            blocks.push({ id: blockId, type, items });
        } else if (type === 'todo') {
            const items = Array.from(el.querySelectorAll('.todo-item-wrapper')).map((li, i) => ({
                id: `t_${i}`,
                text: li.querySelector('.todo-item')?.innerText || '',
                checked: li.querySelector('input[type="checkbox"]')?.checked || false
            }));
            blocks.push({ id: blockId, type, items });
        } else if (type === 'toggle') {
            const title = el.querySelector('.toggle-title')?.innerText || '';
            const body  = el.querySelector('.toggle-body-content')?.innerText || '';
            const collapsed = el.querySelector('.toggle-body')?.style.display === 'none';
            blocks.push({ id: blockId, type, text: title, body, collapsed });
        }
    });
    return blocks;
}

async function savePage() {
    if (!agendaState.currentPageId) return;
    // salvare manuala: anulez autosave-ul in asteptare ca sa nu se suprapuna
    if (agendaAutosaveTimer) { clearTimeout(agendaAutosaveTimer); agendaAutosaveTimer = null; }
    agendaDirty = false;
    const title = document.getElementById('page-title')?.value || 'Fără titlu';
    const content = collectBlocksFromUI();
    try {
        const response = await authFetch(`/api/journal/pages/${agendaState.currentPageId}`, {
            method: 'PUT',
            body: JSON.stringify({ title, content })
        });
        if (!response) return;
        const result = await response.json();
        if (result.success) {
            const page = agendaState.pages.find(p => p.id === agendaState.currentPageId);
            if (page) page.title = title;
            renderPagesList();
            const pageHeaderTitle = document.getElementById('page-header-title');
            if (pageHeaderTitle) pageHeaderTitle.textContent = title;
        }
    } catch (error) { console.error('Eroare la salvarea paginii:', error); }
}

// autosave: salveaza pagina automat ca sa nu se piarda notele la schimbarea tab-ului
let agendaAutosaveTimer = null;
let agendaDirty = false;

// programeaza un autosave la 1.5s dupa ultima tastare (debounce)
function scheduleAgendaAutosave() {
    agendaDirty = true;
    if (agendaAutosaveTimer) clearTimeout(agendaAutosaveTimer);
    agendaAutosaveTimer = setTimeout(() => { agendaAutosaveTimer = null; autosaveAgendaPage(); }, 1500);
}

// forteaza salvarea imediat daca exista modificari nesalvate
function flushAgendaAutosave() {
    if (agendaAutosaveTimer) { clearTimeout(agendaAutosaveTimer); agendaAutosaveTimer = null; }
    if (agendaDirty) autosaveAgendaPage();
}

// salveaza pagina fara sa re-randeze editorul, ca sa nu deranjeze cursorul
async function autosaveAgendaPage() {
    if (!agendaState.currentPageId) return;
    // nu salvez daca editorul nu e randat inca (evita suprascrierea cu gol inainte de randare)
    if (!document.getElementById('blocks-container')) return;
    const content = collectBlocksFromUI();
    // o pagina golita intentionat (0 blocuri) se salveaza, la fel ca la salvarea manuala;
    // garda pe blocks-container de mai sus acopera deja cazul „editor nerandat"
    agendaDirty = false;
    const title = document.getElementById('page-title')?.value || 'Fără titlu';
    try {
        const response = await authFetch(`/api/journal/pages/${agendaState.currentPageId}`, {
            method: 'PUT',
            body: JSON.stringify({ title, content })
        });
        if (!response) return;
        const result = await response.json();
        if (result.success) {
            const page = agendaState.pages.find(p => p.id === agendaState.currentPageId);
            if (page) page.title = title;
            // Țin starea locală sincronizată ca un re-render ulterior să nu piardă conținutul
            agendaState.currentPageContent = content;
        }
    } catch (error) { console.error('Eroare la autosave:', error); }
}

async function deletePage(pageId) {
    const idToDelete = pageId || agendaState.currentPageId;
    if (!idToDelete) return;
    if (!window.confirm('Sigur dorești să ștergi această pagină?')) return;
    try {
        const response = await authFetch(`/api/journal/pages/${idToDelete}`, { method: 'DELETE' });
        if (!response) return;
        const result = await response.json();
        if (result.success) {
            if (idToDelete === agendaState.currentPageId) agendaState.currentPageId = null;
            loadPagesForSpace(agendaState.currentSpaceId);
        }
    } catch (error) { console.error('Eroare la stergerea paginii:', error); }
}

function showCreateSpaceModal() {
    const modal = document.getElementById('modal-create-item');
    if (!modal) return;
    const submitBtn = modal.querySelector('#modal-submit-btn');
    const titleSpan = modal.querySelector('#modal-title');

    // clonăm și butonul și input-ul ca să ștergem listenerii vechi
    const input = modal.querySelector('#modal-input');
    const newInput = input.cloneNode(true);
    input.parentNode.replaceChild(newInput, input);

    titleSpan.textContent = 'Creează un spațiu nou';
    newInput.placeholder = 'Titlul spațiului...';
    newInput.value = '';
    modal.style.display = 'flex';
    newInput.focus();

    const newSubmitBtn = submitBtn.cloneNode(true);
    submitBtn.parentNode.replaceChild(newSubmitBtn, submitBtn);
    newSubmitBtn.addEventListener('click', async () => {
        const title = newInput.value.trim();
        if (!title) { alert('Te rugăm să introduci un titlu'); return; }
        modal.style.display = 'none';
        await createNewSpace(title);
    });
    // enter = click pe buton
    newInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') newSubmitBtn.click(); });
}

async function createNewSpace(title) {
    try {
        const response = await authFetch('/api/journal/spaces', {
            method: 'POST',
            body: JSON.stringify({ title: title.trim(), description: '' })
        });
        if (!response) return;
        const result = await response.json();
        if (result.success) {
            loadSpaces();
        } else console.error('N-a mers crearea spatiului:', result.message);
    } catch (error) { console.error('Eroare la crearea spatiului:', error); }
}

function showCreatePageModal() {
    if (!agendaState.currentSpaceId) { console.warn('No space selected'); return; }
    const modal = document.getElementById('modal-create-item');
    if (!modal) return;
    const submitBtn = modal.querySelector('#modal-submit-btn');
    const titleSpan = modal.querySelector('#modal-title');

    // clonăm input-ul ca să ștergem listenerii de la deschiderile anterioare
    const input = modal.querySelector('#modal-input');
    const newInput = input.cloneNode(true);
    input.parentNode.replaceChild(newInput, input);

    titleSpan.textContent = 'Creează o pagină nouă';
    newInput.placeholder = 'Titlul paginii...';
    newInput.value = '';
    modal.style.display = 'flex';
    newInput.focus();

    const newSubmitBtn = submitBtn.cloneNode(true);
    submitBtn.parentNode.replaceChild(newSubmitBtn, submitBtn);
    newSubmitBtn.addEventListener('click', async () => {
        const title = newInput.value.trim();
        if (!title) { alert('Te rugăm să introduci un titlu'); return; }
        modal.style.display = 'none';
        await createNewPage(title);
    });
    newInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') newSubmitBtn.click(); });
}

async function createNewPage(title) {
    if (!agendaState.currentSpaceId) return;
    try {
        const response = await authFetch('/api/journal/pages', {
            method: 'POST',
            body: JSON.stringify({
                spaceId: agendaState.currentSpaceId,
                title: title.trim(),
                content: JSON.stringify([{ id: 'b1', type: 'paragraph', text: '' }])
            })
        });
        if (!response) return;
        const result = await response.json();
        if (result.success) {
            loadPagesForSpace(agendaState.currentSpaceId);
        } else console.error('N-a mers crearea paginii:', result.message);
    } catch (error) { console.error('Eroare la crearea paginii:', error); }
}

async function deleteSpace(spaceId) {
    if (!window.confirm('Sigur dorești să ștergi acest spațiu și toate paginile lui?')) return;
    try {
        const response = await authFetch(`/api/journal/spaces/${spaceId}`, { method: 'DELETE' });
        if (!response) return;
        const result = await response.json();
        if (result.success) {
            agendaState.currentSpaceId = null;
            loadSpaces();
        }
    } catch (error) { console.error('Eroare la stergerea spatiului:', error); }
}

function handleToggleSidebar(e) {
    if (e.target?.id !== 'btn-toggle-sidebar' && !e.target?.closest('#btn-toggle-sidebar')) return;
    e.preventDefault();
    e.stopPropagation();

    // salvez continutul editorului inainte de schimbarea de layout
    if (agendaState.currentPageId) {
        agendaState.currentPageContent = collectBlocksFromUI();
    }

    agendaState.sidebarCollapsed = !agendaState.sidebarCollapsed;
    const spacesPanel = document.getElementById('spaces-panel');
    const mainLayout = document.getElementById('agenda-main-layout');
    if (spacesPanel && mainLayout) {
        if (agendaState.sidebarCollapsed) {
            spacesPanel.classList.remove('expanded');
            spacesPanel.classList.add('collapsed');
            mainLayout.classList.remove('sidebar-expanded');
            mainLayout.classList.add('sidebar-collapsed');
        } else {
            spacesPanel.classList.remove('collapsed');
            spacesPanel.classList.add('expanded');
            mainLayout.classList.remove('sidebar-collapsed');
            mainLayout.classList.add('sidebar-expanded');
        }
        agendaState.editorContainer = document.getElementById('editor-container');

        // daca o pagina era deschisa si editorul s-a golit, il restaurez din stare
        if (agendaState.currentPageId) {
            const editorContainer = agendaState.editorContainer;
            if (editorContainer) {
                editorContainer.style.display = 'block';
                if (!editorContainer.querySelector('.editor-wrapper')) {
                    updatePageContent();
                }
            }
        }
    }
}

// leaga evenimentele de sidebar, butoane si liste prin event delegation
function attachAgendaListeners() {
    // un singur listener pe document pentru toggle sidebar
    document.removeEventListener('click', handleToggleSidebar);
    document.addEventListener('click', handleToggleSidebar);

    // butoane pentru spatiu nou / pagina noua
    document.getElementById('btn-new-space')?.addEventListener('click', showCreateSpaceModal);
    document.getElementById('btn-new-page')?.addEventListener('click', showCreatePageModal);
    document.getElementById('btn-create-first-page')?.addEventListener('click', showCreatePageModal);

    document.getElementById('spaces-list')?.addEventListener('click', function(e) {
        const deleteBtn = e.target.closest('.btn-delete-space');
        const spaceItem = e.target.closest('.agenda-space-item');
        if (deleteBtn) {
            e.stopPropagation();
            deleteSpace(parseInt(deleteBtn.dataset.spaceId));
            return;
        }
        if (spaceItem) {
            loadPagesForSpace(parseInt(spaceItem.dataset.spaceId));
        }
    });

    document.getElementById('pages-list')?.addEventListener('click', function(e) {
        const deleteBtn = e.target.closest('.btn-delete-page');
        const pageItem = e.target.closest('.agenda-page-item');
        if (deleteBtn) {
            e.stopPropagation();
            deletePage(parseInt(deleteBtn.dataset.pageId));
            return;
        }
        if (pageItem) {
            loadPage(parseInt(pageItem.dataset.pageId));
        }
    });
}

function attachBlockListeners() {
    if (!agendaState.editorContainer) return;
    const blocksContainer = agendaState.editorContainer.querySelector('#blocks-container');
    if (!blocksContainer) return;

    // mousedown (nu click) ca sa nu pierd focusul din editor cand schimb tipul blocului
    const toolbarBtns = document.querySelectorAll('#editor-toolbar .toolbar-btn');
    toolbarBtns.forEach(btn => {
        btn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            const newType = btn.dataset.type;
            const focusedIndex = getFocusedBlockIndex();
            if (focusedIndex !== null) {
                changeBlockType(focusedIndex, newType);
            } else {
                // niciun bloc focusat -> adaug unul nou la final
                addBlockAfterFocused(newType);
            }
        });
    });

    // Enter si Backspace tratate explicit pentru fiecare tip de bloc
    document.querySelectorAll('#blocks-container [contenteditable="true"]').forEach(el => {
        el.addEventListener('keydown', function(e) {
            const block = this.closest('.editor-block');
            if (!block) return;
            const blockType = block.dataset.type;
            const allBlocks = Array.from(document.querySelectorAll('.editor-block'));
            const blockIndex = allBlocks.indexOf(block);

            if (e.key === 'Enter' && !e.shiftKey) {

                // pe titlul toggle: muta focusul in corpul lui
                if (blockType === 'toggle' && this.classList.contains('toggle-title')) {
                    e.preventDefault();
                    const bodyEl = block.querySelector('.toggle-body');
                    const bodyContent = block.querySelector('.toggle-body-content');
                    if (bodyEl) bodyEl.style.display = 'block';
                    const arrowBtn = block.querySelector('.toggle-arrow');
                    if (arrowBtn) arrowBtn.textContent = '▼';
                    if (bodyContent) { bodyContent.focus(); const r = document.createRange(); r.selectNodeContents(bodyContent); r.collapse(false); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); }
                    return;
                }

                // in corpul toggle: linie noua; daca ultima linie e goala, iese din toggle
                if (blockType === 'toggle' && this.classList.contains('toggle-body-content')) {
                    e.preventDefault();

                    // dupa insertLineBreak, innerText se termina cu \n cand linia e goala
                    const raw = this.innerText || '';
                    const onEmptyLine = raw === '' || raw.endsWith('\n');

                    if (onEmptyLine) {
                        // sterge ultimul \n si iese din toggle
                        this.innerText = raw.replace(/\n$/, '');
                        agendaState.currentPageContent = collectBlocksFromUI();
                        agendaState.currentPageContent.splice(blockIndex + 1, 0, { id: `b_${Date.now()}`, type: 'paragraph', text: '' });
                        updatePageContent();
                        setTimeout(() => {
                            const el = document.querySelectorAll('.editor-block')[blockIndex + 1];
                            el?.querySelector('[contenteditable="true"]')?.focus();
                        }, 30);
                    } else {
                        document.execCommand('insertLineBreak');
                    }
                    return;
                }

                e.preventDefault();

                // heading sau paragraf: paragraf nou dedesubt
                if (['paragraph','h1','h2','h3','h4','heading'].includes(blockType)) {
                    agendaState.currentPageContent = collectBlocksFromUI();
                    agendaState.currentPageContent.splice(blockIndex + 1, 0, { id: `b_${Date.now()}`, type: 'paragraph', text: '' });
                    updatePageContent();
                    setTimeout(() => {
                        const el = document.querySelectorAll('.editor-block')[blockIndex + 1];
                        el?.querySelector('[contenteditable="true"]')?.focus();
                    }, 30);
                    return;
                }

                // lista cu puncte/numerotata: item nou; daca itemul curent e gol, iese din lista
                if (blockType === 'bullets' || blockType === 'numbered') {
                    const li = this.closest('li');
                    const text = this.innerText?.trim() || '';
                    agendaState.currentPageContent = collectBlocksFromUI();
                    const blockData = agendaState.currentPageContent[blockIndex];
                    if (!blockData) return;

                    if (!text && blockData.items.length > 1) {
                        // item gol -> iese din lista si creeaza un paragraf nou
                        blockData.items.splice(blockData.items.length - 1, 1);
                        agendaState.currentPageContent.splice(blockIndex + 1, 0, { id: `b_${Date.now()}`, type: 'paragraph', text: '' });
                        updatePageContent();
                        setTimeout(() => {
                            const el = document.querySelectorAll('.editor-block')[blockIndex + 1];
                            el?.querySelector('[contenteditable="true"]')?.focus();
                        }, 30);
                    } else {
                        // item cu text -> adauga item nou dupa cel curent
                        const liIndex = li ? Array.from(li.parentElement.children).indexOf(li) : blockData.items.length - 1;
                        blockData.items.splice(liIndex + 1, 0, { id: `i_${Date.now()}`, text: '' });
                        updatePageContent();
                        setTimeout(() => {
                            const blockEl = document.querySelector(`.editor-block[data-block-index="${blockIndex}"]`);
                            const selector = blockType === 'bullets' ? '.bullet-item' : '.numbered-item';
                            blockEl?.querySelectorAll(selector)[liIndex + 1]?.focus();
                        }, 30);
                    }
                    return;
                }

                // lista de sarcini: item nou; daca e gol, iese din lista
                if (blockType === 'todo') {
                    const li = this.closest('li');
                    const text = this.innerText?.trim() || '';
                    agendaState.currentPageContent = collectBlocksFromUI();
                    const blockData = agendaState.currentPageContent[blockIndex];
                    if (!blockData) return;

                    if (!text && blockData.items.length > 1) {
                        blockData.items.splice(blockData.items.length - 1, 1);
                        agendaState.currentPageContent.splice(blockIndex + 1, 0, { id: `b_${Date.now()}`, type: 'paragraph', text: '' });
                        updatePageContent();
                        setTimeout(() => {
                            const el = document.querySelectorAll('.editor-block')[blockIndex + 1];
                            el?.querySelector('[contenteditable="true"]')?.focus();
                        }, 30);
                    } else {
                        const liIndex = li ? Array.from(li.parentElement.children).indexOf(li) : blockData.items.length - 1;
                        blockData.items.splice(liIndex + 1, 0, { id: `t_${Date.now()}`, text: '', checked: false });
                        updatePageContent();
                        setTimeout(() => {
                            const blockEl = document.querySelector(`.editor-block[data-block-index="${blockIndex}"]`);
                            blockEl?.querySelectorAll('.todo-item')[liIndex + 1]?.focus();
                        }, 30);
                    }
                    return;
                }
            }

            // backspace pe bloc gol: sterge blocul (ramane minim unul)
            if (e.key === 'Backspace') {
                const text = this.innerText?.trim();
                if (!text && blockIndex > 0 && agendaState.currentPageContent.length > 1) {
                    e.preventDefault();
                    agendaState.currentPageContent = collectBlocksFromUI();
                    agendaState.currentPageContent.splice(blockIndex, 1);
                    updatePageContent();
                    setTimeout(() => {
                        const prev = document.querySelectorAll('.editor-block')[blockIndex - 1];
                        prev?.querySelector('[contenteditable="true"]')?.focus();
                    }, 30);
                }
            }
        });
    });

    // sageata din blocul toggle: extinde sau colapseaza continutul
    blocksContainer.querySelectorAll('.toggle-arrow').forEach(btn => {
        btn.addEventListener('click', function() {
            const blockEl = this.closest('.editor-block');
            if (!blockEl) return;
            const body = blockEl.querySelector('.toggle-body');
            if (!body) return;
            const isCollapsed = body.style.display === 'none';
            body.style.display = isCollapsed ? 'block' : 'none';
            this.textContent = isCollapsed ? '▼' : '▶';
        });
    });

    // bifarea unui todo: actualizeaza starea si taie textul cu o linie
    const todoCheckboxes = blocksContainer.querySelectorAll('.todo-checkbox');
    todoCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            const blockIndex = parseInt(e.target.dataset.blockIndex);
            const itemIndex = parseInt(e.target.dataset.itemIdx);
            if (!isNaN(blockIndex) && !isNaN(itemIndex)) {
                agendaState.currentPageContent[blockIndex].items[itemIndex].checked = e.target.checked;
                const itemSpan = e.target.nextElementSibling;
                if (itemSpan) itemSpan.style.textDecoration = e.target.checked ? 'line-through' : 'none';
            }
        });
    });

}


let _ctrlSHandler = null;

function attachSaveListeners() {
    document.getElementById('btn-save-page')?.addEventListener('click', savePage);
    document.getElementById('btn-delete-page')?.addEventListener('click', () => deletePage(agendaState.currentPageId));

    // leg autosave-ul (input + focusout) o singura data pe containerul stabil al editorului
    const editor = agendaState.editorContainer || document.getElementById('editor-container');
    if (editor && !editor.dataset.autosaveBound) {
        editor.addEventListener('input', scheduleAgendaAutosave);
        editor.addEventListener('focusout', flushAgendaAutosave);
        editor.dataset.autosaveBound = '1';
    }

    // ctrl+s pentru salvare rapida; scot listenerul vechi ca sa nu se acumuleze
    if (_ctrlSHandler) document.removeEventListener('keydown', _ctrlSHandler);
    _ctrlSHandler = (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            if (agendaState.currentPageId) savePage();
        }
    };
    document.addEventListener('keydown', _ctrlSHandler);
  
    // subliniaza titlul paginii la focus
    const underline = document.getElementById('page-title-underline');
    if (underline) {
        document.getElementById('page-title')?.addEventListener('focus', function() {
            this.style.borderBottomColor = 'var(--color-primary)';
            underline.style.borderBottomColor = 'var(--color-primary)';
        });
        document.getElementById('page-title')?.addEventListener('blur', function() {
            this.style.borderBottomColor = 'transparent';
            underline.style.borderBottomColor = 'transparent';
        });
    }
}

// redenumeste un spatiu printr-un prompt
async function startRenameSpace(space) {
    const newTitle = window.prompt('Nume nou pentru spațiu:', space.title);
    if (!newTitle || !newTitle.trim() || newTitle.trim() === space.title) return;

    const res = await authFetch(`/api/journal/spaces/${space.id}`, {
        method: 'PUT',
        body: JSON.stringify({ title: newTitle.trim() })
    });
    if (!res) return;
    const data = await res.json();
    if (data.success) {
        const spaceInState = agendaState.spaces.find(s => s.id === space.id);
        if (spaceInState) spaceInState.title = newTitle.trim();
        renderSpacesList();
        updatePageContent();
    }
}
