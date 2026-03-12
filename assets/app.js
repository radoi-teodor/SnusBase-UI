const html = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const themeLabel = document.querySelector('.theme-label');
const searchForm = document.getElementById('searchForm');
const termsInput = document.getElementById('terms');
const typeSelector = document.getElementById('typeSelector');
const clearTypesBtn = document.getElementById('clearTypes');
const statusBox = document.getElementById('statusBox');
const resultsContainer = document.getElementById('resultsContainer');
const resultsMeta = document.getElementById('resultsMeta');
const submitBtn = document.getElementById('submitBtn');
const btnText = submitBtn.querySelector('.btn-text');
const btnLoader = submitBtn.querySelector('.btn-loader');
const newSearchBtn = document.getElementById('newSearchBtn');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const paginationBar = document.getElementById('paginationBar');
const paginationMeta = document.getElementById('paginationMeta');
const pageIndicator = document.getElementById('pageIndicator');
const prevPageBtn = document.getElementById('prevPageBtn');
const nextPageBtn = document.getElementById('nextPageBtn');

const storageKey = 'soul-of-sauron-theme';
const pageSize = 20;

let latestPayload = null;
let flattenedResults = [];
let currentPage = 1;

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function setTheme(theme) {
    html.setAttribute('data-theme', theme);
    localStorage.setItem(storageKey, theme);
    themeLabel.textContent = theme === 'dark' ? 'Dark' : 'Light';
}

function initTheme() {
    const stored = localStorage.getItem(storageKey);

    if (stored === 'dark' || stored === 'light') {
        setTheme(stored);
        return;
    }

    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(prefersDark ? 'dark' : 'light');
}

function parseTerms(value) {
    return value
        .split(/[\n,\s]+/g)
        .map(item => item.trim())
        .filter(Boolean);
}

function getSelectedTypes() {
    return Array.from(typeSelector.querySelectorAll('.type-chip.active')).map(button => button.dataset.type);
}

function showStatus(message, type) {
    statusBox.className = `status-box ${type}`;
    statusBox.textContent = message;
    statusBox.classList.remove('hidden');
}

function clearStatus() {
    statusBox.className = 'status-box hidden';
    statusBox.textContent = '';
}

function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    btnText.textContent = isLoading ? 'Searching...' : 'Search';
    btnLoader.classList.toggle('hidden', !isLoading);
}

function formatValue(value) {
    if (value === null) {
        return '<span class="v-null">null</span>';
    }

    if (typeof value === 'boolean') {
        return `<span class="v-bool">${value}</span>`;
    }

    if (typeof value === 'number') {
        return `<span class="v-number">${value}</span>`;
    }

    if (typeof value === 'string') {
        return `<span class="v-string">${escapeHtml(value)}</span>`;
    }

    return `<code>${escapeHtml(JSON.stringify(value))}</code>`;
}

function flattenResults(data) {
    const results = data && data.results && typeof data.results === 'object' ? data.results : {};
    const items = [];

    Object.keys(results).forEach(datasetName => {
        const datasetRecords = Array.isArray(results[datasetName]) ? results[datasetName] : [];

        datasetRecords.forEach((record, index) => {
            items.push({
                dataset: datasetName,
                datasetIndex: index + 1,
                record: record && typeof record === 'object' ? record : {}
            });
        });
    });

    return items;
}

function getAllColumns(items) {
    const columns = new Set();
    columns.add('dataset');
    columns.add('dataset_record');

    items.forEach(item => {
        Object.keys(item.record || {}).forEach(key => columns.add(key));
    });

    return Array.from(columns);
}

function csvEscape(value) {
    const stringValue = value === null || typeof value === 'undefined' ? '' : String(value);
    return `"${stringValue.replace(/"/g, '""')}"`;
}

function exportAllToCsv() {
    if (!flattenedResults.length) {
        showStatus('There is no data available for CSV export.', 'error');
        return;
    }

    const columns = getAllColumns(flattenedResults);

    const rows = flattenedResults.map(item => {
        const row = {
            dataset: item.dataset,
            dataset_record: item.datasetIndex
        };

        columns.forEach(column => {
            if (column !== 'dataset' && column !== 'dataset_record') {
                const value = Object.prototype.hasOwnProperty.call(item.record, column) ? item.record[column] : '';
                row[column] = typeof value === 'object' && value !== null ? JSON.stringify(value) : value;
            }
        });

        return row;
    });

    const csvLines = [];
    csvLines.push(columns.map(csvEscape).join(','));

    rows.forEach(row => {
        csvLines.push(columns.map(column => csvEscape(row[column])).join(','));
    });

    const csvContent = '\uFEFF' + csvLines.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

    link.href = url;
    link.download = `soul-of-sauron-export-${timestamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function renderRecordTable(record) {
    const entries = Object.entries(record || {});

    if (!entries.length) {
        return '<div class="empty-mini">Empty record</div>';
    }

    const rows = entries.map(([key, value]) => {
        return `
            <tr>
                <td>${escapeHtml(key)}</td>
                <td>${formatValue(value)}</td>
            </tr>
        `;
    }).join('');

    return `
        <div class="record-table-wrap">
            <table class="record-table">
                <tbody>
                    ${rows}
                </tbody>
            </table>
        </div>
    `;
}

function renderPaginatedRecords(items) {
    if (!items.length) {
        return `
            <section class="no-results-card">
                <h4>No matches found</h4>
                <p>The API returned an empty results object.</p>
            </section>
        `;
    }

    const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
    currentPage = Math.min(Math.max(1, currentPage), totalPages);

    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    const pageItems = items.slice(start, end);

    const cards = pageItems.map((item, index) => {
        const globalIndex = start + index + 1;

        return `
            <article class="record-card">
                <div class="record-card-header">
                    <div class="record-title-wrap">
                        <div class="record-index">#${globalIndex}</div>
                        <div class="record-dataset">${escapeHtml(item.dataset)}</div>
                    </div>
                    <div class="record-subindex">Dataset record ${item.datasetIndex}</div>
                </div>
                ${renderRecordTable(item.record)}
            </article>
        `;
    }).join('');

    paginationMeta.textContent = `Showing ${start + 1}-${Math.min(end, items.length)} of ${items.length} records`;
    pageIndicator.textContent = `Page ${currentPage} / ${totalPages}`;
    prevPageBtn.disabled = currentPage <= 1;
    nextPageBtn.disabled = currentPage >= totalPages;
    paginationBar.classList.remove('hidden');

    return `
        <div class="records-stack">
            ${cards}
        </div>
    `;
}

function renderStructuredResults(data) {
    if (!data || typeof data !== 'object') {
        paginationBar.classList.add('hidden');
        return `
            <div class="fallback-card">
                <h4>Response</h4>
                <pre>${escapeHtml(JSON.stringify(data, null, 2))}</pre>
            </div>
        `;
    }

    const took = typeof data.took !== 'undefined' ? data.took : null;
    const size = typeof data.size !== 'undefined' ? data.size : null;
    const datasetCount = data.results && typeof data.results === 'object' ? Object.keys(data.results).length : 0;

    const summary = `
        <section class="summary-grid">
            <div class="summary-card">
                <span class="summary-label">Took</span>
                <strong>${took !== null ? escapeHtml(String(took)) + ' ms' : '—'}</strong>
            </div>
            <div class="summary-card">
                <span class="summary-label">Size</span>
                <strong>${size !== null ? escapeHtml(String(size)) : '—'}</strong>
            </div>
            <div class="summary-card">
                <span class="summary-label">Datasets</span>
                <strong>${datasetCount}</strong>
            </div>
        </section>
    `;

    const paginated = renderPaginatedRecords(flattenedResults);

    return `
        ${summary}
        ${paginated}
    `;
}

function renderResults(payload) {
    latestPayload = payload;
    const req = payload.request || {};
    const data = payload.data || {};

    flattenedResults = flattenResults(data);

    const termsCount = Array.isArray(req.terms) ? req.terms.length : 0;
    const typesCount = Array.isArray(req.types) ? req.types.length : 0;

    resultsMeta.textContent = `HTTP ${payload.status || '—'} • ${termsCount} term${termsCount === 1 ? '' : 's'} • ${typesCount} type${typesCount === 1 ? '' : 's'} • ${flattenedResults.length} record${flattenedResults.length === 1 ? '' : 's'}`;
    newSearchBtn.classList.remove('hidden');
    exportCsvBtn.classList.toggle('hidden', flattenedResults.length === 0);

    const requestHtml = `
        <section class="request-card">
            <div class="request-head">
                <div class="request-pill ${payload.ok ? 'ok' : 'error'}">${payload.ok ? 'Success' : 'Error'}</div>
                <div class="request-status">HTTP ${payload.status || '—'}</div>
            </div>

            <div class="request-grid">
                <div class="request-group">
                    <span class="request-label">Terms</span>
                    <div class="token-list">
                        ${(req.terms || []).map(term => `<span class="token">${escapeHtml(term)}</span>`).join('') || '<span class="token token-muted">None</span>'}
                    </div>
                </div>

                <div class="request-group">
                    <span class="request-label">Types</span>
                    <div class="token-list">
                        ${(req.types || []).map(type => `<span class="token">${escapeHtml(type)}</span>`).join('') || '<span class="token token-muted">None</span>'}
                    </div>
                </div>
            </div>
        </section>
    `;

    const responseHtml = renderStructuredResults(data);

    resultsContainer.className = 'results-content';
    resultsContainer.innerHTML = `
        ${requestHtml}
        ${responseHtml}
    `;
}

function rerenderCurrentPage() {
    if (!latestPayload) {
        return;
    }

    renderResults(latestPayload);
}

function resetResultsState() {
    latestPayload = null;
    flattenedResults = [];
    currentPage = 1;

    resultsMeta.textContent = 'No search has been performed yet.';
    resultsContainer.className = 'results-empty';
    resultsContainer.innerHTML = `
        <div class="empty-icon"></div>
        <div class="empty-copy">
            <h4>Awaiting query</h4>
            <p>Search results from the internal API will appear here.</p>
        </div>
    `;

    newSearchBtn.classList.add('hidden');
    exportCsvBtn.classList.add('hidden');
    paginationBar.classList.add('hidden');
    clearStatus();
}

themeToggle.addEventListener('click', () => {
    const current = html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    setTheme(current === 'dark' ? 'light' : 'dark');
});

typeSelector.addEventListener('click', event => {
    const button = event.target.closest('.type-chip');

    if (!button) {
        return;
    }

    button.classList.toggle('active');
});

clearTypesBtn.addEventListener('click', () => {
    typeSelector.querySelectorAll('.type-chip').forEach(button => {
        button.classList.remove('active');
    });
});

newSearchBtn.addEventListener('click', () => {
    termsInput.focus();
    termsInput.select();
});

exportCsvBtn.addEventListener('click', exportAllToCsv);

prevPageBtn.addEventListener('click', () => {
    if (currentPage > 1) {
        currentPage -= 1;
        rerenderCurrentPage();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
});

nextPageBtn.addEventListener('click', () => {
    const totalPages = Math.max(1, Math.ceil(flattenedResults.length / pageSize));

    if (currentPage < totalPages) {
        currentPage += 1;
        rerenderCurrentPage();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
});

searchForm.addEventListener('submit', async event => {
    event.preventDefault();
    clearStatus();

    const terms = parseTerms(termsInput.value);
    const types = getSelectedTypes();

    if (!terms.length) {
        showStatus('Please enter at least one search term.', 'error');
        termsInput.focus();
        return;
    }

    if (!types.length) {
        showStatus('Please select at least one lookup type.', 'error');
        return;
    }

    setLoading(true);
    currentPage = 1;

    try {
        const response = await fetch('search.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ terms, types })
        });

        const payload = await response.json();

        if (payload.ok) {
            showStatus('Search completed successfully.', 'success');
        } else {
            showStatus(payload.message || 'The API returned an error.', 'error');
        }

        renderResults(payload);
    } catch (error) {
        showStatus('Network error or invalid server response.', 'error');
        resultsMeta.textContent = 'The request could not be completed.';
        resultsContainer.className = 'results-content';
        resultsContainer.innerHTML = `
            <section class="fallback-card">
                <h4>Error</h4>
                <pre>${escapeHtml(error.message || 'Unknown error')}</pre>
            </section>
        `;
        exportCsvBtn.classList.add('hidden');
        paginationBar.classList.add('hidden');
    } finally {
        setLoading(false);
    }
});

initTheme();
resetResultsState();