<?php
?>
<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Soul of Sauron</title>
    <link rel="stylesheet" href="assets/styles.css">
</head>
<body>
    <div class="page-bg"></div>
    <div class="scanlines"></div>

    <div class="app-shell">
        <header class="topbar">
            <div class="brand">
                <div class="brand-mark"></div>
                <div class="brand-copy">
                    <h1>Soul of Sauron</h1>
                    <p>Internal intelligence retrieval console</p>
                </div>
            </div>

            <div class="topbar-actions">
                <button id="exportCsvBtn" class="secondary-button hidden" type="button">Export CSV</button>
                <button id="themeToggle" class="theme-toggle" type="button" aria-label="Toggle theme">
                    <span class="theme-track">
                        <span class="theme-thumb"></span>
                    </span>
                    <span class="theme-label">Dark</span>
                </button>
            </div>
        </header>

        <main class="layout">
            <section class="panel panel-left">
                <div class="panel-badge">Augmented Search Interface</div>

                <div class="hero">
                    <h2>Search across internal breach and intelligence datasets.</h2>
                    <p>Enter one or multiple search terms separated by comma, space or line break. Select one or more lookup types, then inspect, paginate and export the results.</p>
                </div>

                <form id="searchForm" class="search-form" autocomplete="off">
                    <div class="field-group">
                        <label for="terms">Search terms</label>
                        <textarea id="terms" name="terms" rows="5" placeholder="example@gmail.com&#10;john_doe&#10;127.0.0.9"></textarea>
                    </div>

                    <div class="field-group">
                        <div class="field-row">
                            <label>Lookup types</label>
                            <button type="button" id="clearTypes" class="text-button">Reset</button>
                        </div>

                        <div id="typeSelector" class="type-grid">
                            <button type="button" class="type-chip active" data-type="email">email</button>
                            <button type="button" class="type-chip" data-type="username">username</button>
                            <button type="button" class="type-chip" data-type="lastip">lastip</button>
                            <button type="button" class="type-chip" data-type="password">password</button>
                            <button type="button" class="type-chip" data-type="hash">hash</button>
                            <button type="button" class="type-chip" data-type="name">name</button>
                            <button type="button" class="type-chip" data-type="_domain">_domain</button>
                        </div>
                    </div>

                    <div class="actions">
                        <button id="submitBtn" type="submit" class="primary-button">
                            <span class="btn-text">Search</span>
                            <span class="btn-loader hidden"></span>
                        </button>
                    </div>
                </form>
            </section>

            <section class="panel panel-right">
                <div class="results-header">
                    <div>
                        <h3>Results</h3>
                        <p id="resultsMeta">No search has been performed yet.</p>
                    </div>

                    <div class="results-actions">
                        <button type="button" id="newSearchBtn" class="secondary-button hidden">New search</button>
                    </div>
                </div>

                <div id="statusBox" class="status-box hidden"></div>

                <div id="resultsContainer" class="results-empty">
                    <div class="empty-icon"></div>
                    <div class="empty-copy">
                        <h4>Awaiting query</h4>
                        <p>Search results from the internal API will appear here.</p>
                    </div>
                </div>

                <div id="paginationBar" class="pagination-bar hidden">
                    <div class="pagination-meta" id="paginationMeta"></div>
                    <div class="pagination-controls">
                        <button type="button" id="prevPageBtn" class="secondary-button pagination-button">Previous</button>
                        <div class="page-indicator" id="pageIndicator">Page 1 / 1</div>
                        <button type="button" id="nextPageBtn" class="secondary-button pagination-button">Next</button>
                    </div>
                </div>
            </section>
        </main>
    </div>

    <script src="assets/app.js"></script>
</body>
</html>