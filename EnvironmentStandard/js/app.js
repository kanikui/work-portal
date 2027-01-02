(function () {
  'use strict';

  const data = window.ENV_DATA;
  if (!data || !data.meta || !data.sections) {
    console.error('ENV_DATA failed to load.');
    return;
  }

  const state = {
    category: 'all',
    query: '',
    cityId: '',
    statusFilter: 'all',
    showOtherCities: false,
    expandedSections: new Set()
  };

  // DOM refs
  const els = {
    title: document.getElementById('site-title'),
    subtitle: document.getElementById('site-subtitle'),
    lastCheckedPill: document.getElementById('last-checked-pill'),
    footerChecked: document.getElementById('footer-checked'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    citySelect: document.getElementById('city-select'),
    categoryNav: document.getElementById('category-nav'),
    cityBanner: document.getElementById('city-banner'),
    statusFilters: document.getElementById('status-filters'),
    toggleOtherWrap: document.getElementById('toggle-other-cities-wrap'),
    toggleOther: document.getElementById('toggle-other-cities'),
    resultSummary: document.getElementById('result-summary'),
    muniDirectoryWrap: document.getElementById('municipality-directory-wrap'),
    standardsList: document.getElementById('standards-list'),
    emptyState: document.getElementById('empty-state'),
    resetBtn: document.getElementById('reset-filters-btn')
  };

  const categoryMap = Object.fromEntries(data.meta.categories.map((c) => [c.id, c]));
  const cityMap = Object.fromEntries((data.municipalities || []).map((m) => [m.id, m]));

  // Helpers
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlightText(text, query) {
    const raw = String(text ?? '');
    if (!query) return escapeHtml(raw);
    const terms = splitTerms(query);
    if (!terms.length) return escapeHtml(raw);

    const escapedTerms = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const re = new RegExp(`(${escapedTerms.join('|')})`, 'gi');
    const parts = raw.split(re);
    return parts
      .map((part, idx) => (idx % 2 === 1 ? `<mark>${escapeHtml(part)}</mark>` : escapeHtml(part)))
      .join('');
  }

  function splitTerms(q) {
    return String(q || '')
      .trim()
      .toLowerCase()
      .replace(/　/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }

  function matchesAllTerms(haystack, terms) {
    if (!terms.length) return true;
    const lower = haystack.toLowerCase();
    return terms.every((t) => lower.includes(t));
  }

  function getRowKeys(columnCount) {
    // 柔軟に最大7列まで対応（note は最終列に配置されることが多い）
    const keys = ['item', 'value', 'c2', 'c3', 'c4', 'c5', 'c6'];
    return keys.slice(0, columnCount);
  }

  function rowToCells(row, columns) {
    const keys = getRowKeys(columns.length);
    const cells = keys.map((k) => (row[k] !== undefined ? row[k] : ''));
    // note が最後の列に未反映なら最終列へ割り当てる
    if (row.note !== undefined && row.note !== '') {
      const lastKey = keys[keys.length - 1];
      if (row[lastKey] === undefined || row[lastKey] === '') {
        cells[cells.length - 1] = row.note;
      }
    }
    return cells;
  }

  function getRowSearchText(row, columns) {
    const cells = rowToCells(row, columns);
    return `${cells.join(' ')} ${row.note || ''}`;
  }

  function renderStatusBadge(statusKey, inline) {
    const def = data.meta.statuses[statusKey];
    if (!def) return '';
    return `<span class="badge ${def.className}${inline ? ' badge-inline' : ''}" title="${escapeHtml(def.desc)}">${escapeHtml(def.label)}</span>`;
  }

  function loadHashState() {
    const raw = window.location.hash.replace(/^#/, '');
    if (!raw) return;
    const params = new URLSearchParams(raw);
    const cat = params.get('cat');
    const city = params.get('city');
    const q = params.get('q');
    const st = params.get('status');
    if (cat && categoryMap[cat]) state.category = cat;
    if (city && cityMap[city]) state.cityId = city;
    if (q) state.query = q;
    if (st && (st === 'all' || data.meta.statuses[st])) state.statusFilter = st;
  }

  function syncHashState() {
    const params = new URLSearchParams();
    if (state.category !== 'all') params.set('cat', state.category);
    if (state.cityId) params.set('city', state.cityId);
    if (state.query.trim()) params.set('q', state.query.trim());
    if (state.statusFilter !== 'all') params.set('status', state.statusFilter);
    const hash = params.toString();
    if (hash) {
      history.replaceState(null, '', '#' + hash);
    } else {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  // Filter logic
  function isSectionVisibleByCity(sec) {
    if (!state.cityId || state.showOtherCities) return true;
    if (sec.scopeType === 'city' && sec.municipalityId && sec.municipalityId !== state.cityId) {
      return false;
    }
    return true;
  }

  function filterSection(sec, terms) {
    if (!isSectionVisibleByCity(sec)) return null;
    if (state.statusFilter !== 'all') {
      const secMatch = (sec.statuses || []).includes(state.statusFilter);
      const rowMatch = sec.rows.some((r) => r.status === state.statusFilter);
      if (!secMatch && !rowMatch) return null;
    }

    if (!terms.length) {
      return {
        section: sec,
        matchedRows: sec.rows,
        allRowsCount: sec.rows.length,
        isFilteredRows: false
      };
    }

    const headerText = [
      sec.title,
      sec.group,
      sec.scope,
      sec.basis,
      categoryMap[sec.category]?.label || '',
      (sec.remarks || []).join(' ')
    ].join(' ');

    const headerMatches = matchesAllTerms(headerText, terms);
    const matchedRows = sec.rows.filter((row) =>
      matchesAllTerms(getRowSearchText(row, sec.columns), terms)
    );

    if (matchedRows.length > 0) {
      return {
        section: sec,
        matchedRows,
        allRowsCount: sec.rows.length,
        isFilteredRows: !state.expandedSections.has(sec.id) && matchedRows.length < sec.rows.length
      };
    }

    // ヘッダのみ一致（例：「水道」「鹿児島県」など）
    if (headerMatches) {
      return {
        section: sec,
        matchedRows: sec.rows,
        allRowsCount: sec.rows.length,
        isFilteredRows: false
      };
    }

    return null;
  }

  // Initializers
  function initHeaderMeta() {
    els.title.textContent = data.meta.title;
    els.subtitle.textContent = data.meta.subtitle;
    els.lastCheckedPill.textContent = `最終確認: ${data.meta.lastChecked}`;
    els.footerChecked.textContent = `最終確認日: ${data.meta.lastChecked}`;
  }

  function initCitySelect() {
    const groups = new Map();
    data.municipalities.forEach((m) => {
      if (!groups.has(m.bureau)) groups.set(m.bureau, []);
      groups.get(m.bureau).push(m);
    });

    const frag = document.createDocumentFragment();
    groups.forEach((list, bureau) => {
      const og = document.createElement('optgroup');
      og.label = `${bureau}（${list.length}）`;
      list.forEach((m) => {
        const opt = document.createElement('option');
        opt.value = m.id;
        const badge = m.odorMethod === 'index' ? ' [臭気指数]' : m.hasDetail ? ' [詳細あり]' : '';
        opt.textContent = `${m.name}${badge}`;
        og.appendChild(opt);
      });
      frag.appendChild(og);
    });

    els.citySelect.appendChild(frag);
    els.citySelect.value = state.cityId;
  }

  function initStatusFilters() {
    const items = [
      { id: 'all', label: 'すべて' },
      { id: 'revised', label: '最新改正済' },
      { id: 'interim', label: '暫定・経過措置' },
      { id: 'upcoming', label: '改正予定' },
      { id: 'local', label: '県・市町村基準' },
      { id: 'r45_check', label: 'R4〜5年時点確認' }
    ];

    els.statusFilters.innerHTML = items
      .map(
        (it) =>
          `<button type="button" class="filter-chip${state.statusFilter === it.id ? ' active' : ''}" data-status="${it.id}">${escapeHtml(it.label)}</button>`
      )
      .join('');
  }

  // Renderers
  function renderCategoryNav(allFilteredEntries) {
    const counts = { all: allFilteredEntries.length };
    data.meta.categories.forEach((c) => {
      if (c.id !== 'all') counts[c.id] = 0;
    });
    allFilteredEntries.forEach((e) => {
      counts[e.section.category] = (counts[e.section.category] || 0) + 1;
    });

    els.categoryNav.innerHTML = data.meta.categories
      .map((c) => {
        const active = state.category === c.id;
        return `<button type="button" class="cat-tab${active ? ' active' : ''}" data-cat="${c.id}" title="${escapeHtml(c.desc)}">
          <span>${c.icon}</span>
          <span>${escapeHtml(c.shortLabel)}</span>
          <span class="cat-count">${counts[c.id] || 0}</span>
        </button>`;
      })
      .join('');
  }

  function renderCityBanner() {
    if (!state.cityId || !cityMap[state.cityId]) {
      els.cityBanner.hidden = true;
      els.toggleOtherWrap.hidden = true;
      return;
    }

    const m = cityMap[state.cityId];
    els.toggleOtherWrap.hidden = false;
    els.cityBanner.hidden = false;

    const odorChipClass =
      m.odorMethod === 'index'
        ? 'odor-chip odor-chip-index'
        : m.odorMethod === 'substance'
        ? 'odor-chip odor-chip-substance'
        : 'odor-chip odor-chip-verify';

    const watershedsText =
      m.watersheds && m.watersheds.length
        ? m.watersheds.join(' ／ ')
        : '県上乗せ排水基準の指定8水域はなし（国一律基準が基本・念のため県HP確認）';

    const detailHtml = m.hasDetail
      ? `<span class="badge badge-local">詳細データ登録済</span>`
      : `<span class="badge badge-r45">規制方式・窓口登録済（詳細は順次拡充）</span>`;

    const linkHtml = m.url
      ? `<a class="source-link" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">自治体公式HP ↗</a>`
      : `<a class="source-link" href="https://www.pref.kagoshima.jp/" target="_blank" rel="noopener noreferrer">鹿児島県公式HP ↗</a>`;

    els.cityBanner.innerHTML = `
      <div class="city-banner-head">
        <h2 class="city-banner-title">
          ${escapeHtml(m.name)}
          <span class="city-bureau-tag">${escapeHtml(m.bureau)}</span>
          ${detailHtml}
        </h2>
        ${linkHtml}
      </div>
      <div class="city-grid">
        <div class="city-item">
          <div class="city-item-label">悪臭防止法 規制方式</div>
          <div class="city-item-val">
            <span class="${odorChipClass}">${escapeHtml(m.odorLabel)}</span>
            <div style="margin-top:4px;font-size:12px;color:#526673;">${escapeHtml(m.odorDetail)}</div>
          </div>
        </div>
        <div class="city-item">
          <div class="city-item-label">騒音・振動・悪臭の主な窓口</div>
          <div class="city-item-val">${escapeHtml(m.noiseContact)}</div>
        </div>
        <div class="city-item">
          <div class="city-item-label">関連する県上乗せ排水水域</div>
          <div class="city-item-val">${escapeHtml(watershedsText)}</div>
        </div>
      </div>
      ${m.note ? `<p class="city-note">※ ${escapeHtml(m.note)}</p>` : ''}
    `;
  }

  function renderMunicipalityDirectory() {
    const showDir = state.category === 'odor' || state.category === 'noise' || state.category === 'vibration' || (!state.cityId && state.category === 'all' && !state.query.trim());
    if (!showDir) {
      els.muniDirectoryWrap.hidden = true;
      return;
    }

    const terms = splitTerms(state.query);
    const list = data.municipalities.filter((m) => {
      if (!terms.length) return true;
      return matchesAllTerms(`${m.name} ${m.bureau} ${m.odorLabel} ${m.odorDetail} ${m.noiseContact} ${(m.watersheds || []).join(' ')}`, terms);
    });

    if (state.query.trim() && list.length === 0) {
      els.muniDirectoryWrap.hidden = true;
      return;
    }

    const openAttr = state.category === 'odor' ? ' open' : '';
    const rowsHtml = list
      .map((m) => {
        const chipCls =
          m.odorMethod === 'index'
            ? 'odor-chip odor-chip-index'
            : m.odorMethod === 'substance'
            ? 'odor-chip odor-chip-substance'
            : 'odor-chip odor-chip-verify';
        return `<tr${state.cityId === m.id ? ' class="row-revised"' : ''}>
          <td class="cell-strong">${highlightText(m.name, state.query)}</td>
          <td>${highlightText(m.bureau, state.query)}</td>
          <td><span class="${chipCls}">${highlightText(m.odorLabel, state.query)}</span></td>
          <td class="cell-note">${highlightText(m.odorDetail, state.query)}</td>
          <td class="cell-note">${highlightText(m.noiseContact, state.query)}</td>
          <td><button type="button" class="muni-pick-btn" data-pick-city="${m.id}">選択</button></td>
        </tr>`;
      })
      .join('');

    els.muniDirectoryWrap.hidden = false;
    els.muniDirectoryWrap.innerHTML = `
      <details class="muni-details"${openAttr}>
        <summary>
          <span>鹿児島県 全${data.municipalities.length}市町村 規制方式・管轄窓口一覧（${list.length}件表示）</span>
          <span style="font-size:12px;font-weight:500;color:#526673;">クリックで開閉</span>
        </summary>
        <div class="table-wrap">
          <table class="std-table">
            <thead>
              <tr>
                <th>市町村</th>
                <th>振興局・支庁</th>
                <th>悪臭規制方式</th>
                <th>悪臭補足・区分</th>
                <th>騒音・振動・悪臭 窓口</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </details>
    `;
  }

  function renderSectionCard(entry) {
    const { section: sec, matchedRows, allRowsCount, isFilteredRows } = entry;
    const cat = categoryMap[sec.category];
    const scopeCls =
      sec.scopeType === 'prefecture'
        ? 'scope-tag scope-prefecture'
        : sec.scopeType === 'city'
        ? 'scope-tag scope-city'
        : 'scope-tag';

    const badgesHtml = (sec.statuses || []).map((s) => renderStatusBadge(s, false)).join('');
    const rowsToRender = isFilteredRows ? matchedRows : state.expandedSections.has(sec.id) ? sec.rows : matchedRows;

    const matchBarHtml = isFilteredRows
      ? `<div class="card-match-bar">
          <span>検索一致：<strong>${matchedRows.length}</strong> / ${allRowsCount} 行を表示中</span>
          <button type="button" class="btn-link" data-expand="${sec.id}">全${allRowsCount}行を表示</button>
        </div>`
      : state.expandedSections.has(sec.id) && state.query.trim() && matchedRows.length < allRowsCount
      ? `<div class="card-match-bar">
          <span>全${allRowsCount}行を表示中（うち検索一致 ${matchedRows.length} 行）</span>
          <button type="button" class="btn-link" data-collapse="${sec.id}">一致行のみに戻す</button>
        </div>`
      : '';

    const theadHtml = sec.columns.map((col) => `<th>${escapeHtml(col)}</th>`).join('');
    const tbodyHtml = rowsToRender
      .map((row) => {
        const cells = rowToCells(row, sec.columns);
        const trCls = row.status === 'revised' ? ' class="row-revised"' : '';
        const tds = cells
          .map((val, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === cells.length - 1;
            const tdCls = isFirst ? 'cell-strong' : isLast ? 'cell-note' : '';
            const inlineBadge = idx === 0 && row.status ? renderStatusBadge(row.status, true) : '';
            return `<td${tdCls ? ` class="${tdCls}"` : ''}>${highlightText(val, state.query)}${inlineBadge}</td>`;
          })
          .join('');
        return `<tr${trCls}>${tds}</tr>`;
      })
      .join('');

    const remarksHtml = (sec.remarks || []).length
      ? `<ul class="remarks-list">${sec.remarks.map((r) => `<li>${highlightText(r, state.query)}</li>`).join('')}</ul>`
      : '<div></div>';

    const sourceHtml = sec.sourceUrl
      ? `<a class="source-link" href="${escapeHtml(sec.sourceUrl)}" target="_blank" rel="noopener noreferrer">公式情報・出典 ↗</a>`
      : '';

    return `
      <article class="standard-card" id="sec-${escapeHtml(sec.id)}">
        <div class="card-header">
          <div class="card-top-row">
            <div class="card-title-wrap">
              <div class="card-breadcrumb">
                <span>${cat ? `${cat.icon} ${escapeHtml(cat.label)}` : ''}</span>
                <span>›</span>
                <span>${escapeHtml(sec.group)}</span>
                <span class="${scopeCls}">${escapeHtml(sec.scope)}</span>
              </div>
              <h3 class="card-title">${highlightText(sec.title, state.query)}</h3>
            </div>
            <div class="card-badges">${badgesHtml}</div>
          </div>
          <p class="card-basis">根拠：${highlightText(sec.basis, state.query)} ／ 確認日：${escapeHtml(sec.checkedDate)}</p>
        </div>
        ${matchBarHtml}
        <div class="table-wrap">
          <table class="std-table">
            <thead><tr>${theadHtml}</tr></thead>
            <tbody>${tbodyHtml}</tbody>
          </table>
        </div>
        <div class="card-footer">
          ${remarksHtml}
          ${sourceHtml}
        </div>
      </article>
    `;
  }

  function render() {
    const terms = splitTerms(state.query);
    els.searchClear.hidden = !state.query;

    const allFiltered = [];
    data.sections.forEach((sec) => {
      const res = filterSection(sec, terms);
      if (res) allFiltered.push(res);
    });

    // 選択市町村の詳細基準を先頭付近に表示
    if (state.cityId) {
      allFiltered.sort((a, b) => {
        const aCity = a.section.municipalityId === state.cityId ? 0 : a.section.scopeType === 'prefecture' ? 1 : 2;
        const bCity = b.section.municipalityId === state.cityId ? 0 : b.section.scopeType === 'prefecture' ? 1 : 2;
        return aCity - bCity;
      });
    }

    renderCategoryNav(allFiltered);
    renderCityBanner();
    renderMunicipalityDirectory();

    const visible =
      state.category === 'all'
        ? allFiltered
        : allFiltered.filter((e) => e.section.category === state.category);

    const totalRows = visible.reduce((acc, e) => acc + e.matchedRows.length, 0);
    els.resultSummary.textContent = `${visible.length} 基準表 ／ ${totalRows} 項目表示`;

    if (visible.length === 0) {
      els.standardsList.innerHTML = '';
      els.emptyState.hidden = false;
    } else {
      els.emptyState.hidden = true;
      els.standardsList.innerHTML = visible.map(renderSectionCard).join('');
    }

    syncHashState();
  }

  // Events
  els.searchInput.addEventListener('input', (e) => {
    state.query = e.target.value;
    state.expandedSections.clear();
    render();
  });

  els.searchClear.addEventListener('click', () => {
    state.query = '';
    els.searchInput.value = '';
    state.expandedSections.clear();
    els.searchInput.focus();
    render();
  });

  els.citySelect.addEventListener('change', (e) => {
    state.cityId = e.target.value;
    state.showOtherCities = false;
    els.toggleOther.checked = false;
    render();
  });

  els.toggleOther.addEventListener('change', (e) => {
    state.showOtherCities = e.target.checked;
    render();
  });

  els.categoryNav.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    state.category = btn.dataset.cat;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  els.statusFilters.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-status]');
    if (!btn) return;
    state.statusFilter = btn.dataset.status;
    els.statusFilters.querySelectorAll('.filter-chip').forEach((el) => {
      el.classList.toggle('active', el.dataset.status === state.statusFilter);
    });
    render();
  });

  els.standardsList.addEventListener('click', (e) => {
    const exp = e.target.closest('[data-expand]');
    if (exp) {
      state.expandedSections.add(exp.dataset.expand);
      render();
      return;
    }
    const col = e.target.closest('[data-collapse]');
    if (col) {
      state.expandedSections.delete(col.dataset.collapse);
      render();
    }
  });

  els.muniDirectoryWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick-city]');
    if (!btn) return;
    state.cityId = btn.dataset.pickCity;
    els.citySelect.value = state.cityId;
    state.showOtherCities = false;
    els.toggleOther.checked = false;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  els.resetBtn.addEventListener('click', () => {
    state.category = 'all';
    state.query = '';
    state.cityId = '';
    state.statusFilter = 'all';
    state.showOtherCities = false;
    state.expandedSections.clear();
    els.searchInput.value = '';
    els.citySelect.value = '';
    els.toggleOther.checked = false;
    initStatusFilters();
    render();
  });

  // Boot
  loadHashState();
  initHeaderMeta();
  initCitySelect();
  initStatusFilters();
  els.searchInput.value = state.query;
  render();
})();
