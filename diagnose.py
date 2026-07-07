import re, os, json

ROOT = os.path.dirname(os.path.abspath(__file__))

def read(path):
    try:
        with open(os.path.join(ROOT, path), encoding='utf-8') as f:
            return f.read()
    except Exception as e:
        return f"__MISSING__: {e}"

app_js  = read('public/app.js')
html    = read('public/index.html')
css     = read('public/style.css')
server  = read('server.js')
auth    = read('routes/authRoutes.js')

issues = []
ok     = []

def chk(cond, label, severity='CRITICAL'):
    if cond: ok.append('OK: ' + label)
    else:    issues.append(f'{severity}: {label}')

# ── server.js checks ──────────────────────────────────────────────
chk('127.0.0.1:8000' in server,       'ML URL is 127.0.0.1:8000')
chk('80000' not in server,            'No wrong port 80000')
chk(server.count('app.listen') == 1,  'Single app.listen call')
chk(server.index('requireAuth') < server.index('authRoutes'), 'requireAuth registered before routes')
chk(server.index('splat') < server.rindex('app.listen'),      'Catchall before app.listen')
chk('express-session' in server,      'Session middleware present')
chk('crop-prices-summary' in server,  'crop-prices-summary endpoint')
chk('mh-schemes' in server,           'mh-schemes endpoint')
chk('landing.html' in server,         'Landing page served at root')

# ── app.js checks ─────────────────────────────────────────────────
chk('async async' not in app_js,      'No double async keyword')
chk('n.dataset.section === sectionId' not in app_js, 'No orphaned sectionId code')
chk('credentials' in app_js,          'credentials:include in fetch calls')
chk('async function apiPost' in app_js, 'apiPost is async')
chk('async function apiGet' in app_js,  'apiGet is async')
chk('credentials' in app_js[app_js.index('async function apiPost'):app_js.index('async function apiPost')+300],
    'apiPost has credentials:include')
chk('credentials' in app_js[app_js.index('async function apiGet'):app_js.index('async function apiGet')+300],
    'apiGet has credentials:include')
chk('authGuard' in app_js,            'authGuard present')
chk('SECTION_REDIRECTS' in app_js,    'SECTION_REDIRECTS map present')
chk('fetchHeroPriceCard' in app_js,   'fetchHeroPriceCard present')
chk('fetchDashboardWeather' in app_js,'fetchDashboardWeather present')
chk('async function fetchProfitRiskSnapshot' in app_js, 'fetchProfitRiskSnapshot is async')
chk('renderMHSchemes' in app_js,      'renderMHSchemes present')
chk('switchXAITab' in app_js,         'switchXAITab present')
chk('logout-btn' in app_js,           'logout-btn wired')
chk('inner-tab' in app_js,            'inner-tab switching wired')
chk('renderCropWeatherAlert' in app_js,'renderCropWeatherAlert present')
chk('updateXAICenter' in app_js,      'updateXAICenter present')

# Check renderPriceForecast wrap (double-wrap bug)
wrap_count = app_js.count('renderPriceForecast')
chk(wrap_count <= 4, f'renderPriceForecast not over-wrapped (count={wrap_count})')

# ── HTML checks ───────────────────────────────────────────────────
required_ids = [
    'hero-current-price','hero-crop','hero-badges','hero-mandi',
    'wx-temp','wx-humid','wx-rain','wx-wind','wx-crop-alert',
    'pnl-profit','pnl-risk','pnl-action',
    'price-ticker','ticker-content',
    'mh-schemes-grid','shap-chart','xai-quick','xai-research',
    'user-name-display','user-email-display','logout-btn',
    'status-dot','status-text','offline-banner','topbar-title',
    'section-dashboard','section-market-intel','section-storage-profit',
    'section-alerts','section-crop-rec','section-weather','section-msp','section-ai-research',
    'inner-price-forecast','inner-sell-timing','inner-mandi-compare',
    'inner-storage','inner-profit','inner-arrival',
    'pf-btn','pf-price','pf-results','chart-price-forecast',
    'st-btn','st-results','nm-btn','nm-results',
    'sa-btn','sa-results','pd-btn','pd-results',
    'af-btn','af-results','al-btn','al-results',
    'msp-crop','msp-price','msp-bar-compare',
    'cr-btn','cr-results',
]
for rid in required_ids:
    chk(f'id="{rid}"' in html or f"id='{rid}'" in html, f'HTML has id={rid}', 'HTML_MISSING')

# Check 8 nav items
nav_count = html.count('data-section=')
chk(nav_count >= 8, f'8+ nav items (found {nav_count})')

# Check mobile tab bar has 5 tabs
mobile_count = html.count('class="mobile-tab')
chk(mobile_count == 5, f'Mobile tab bar has 5 tabs (found {mobile_count})')

# ── CSS checks ────────────────────────────────────────────────────
css_required = [
    '--primary', '--surface', '--border', '--text-muted',
    '--green-dark', '--saffron', '--gray-100', '--gray-200',
    '.glass-card', '.inner-panel.active', '.xai-panel.active',
    '.dashboard-panels-grid', '.price-ticker-container',
    '.wx-grid', '.pnl-grid', '.sidebar-user', '.btn-logout',
    '.inner-tabs', '.inner-tab', '.inner-tab.active',
]
for cls in css_required:
    chk(cls in css, f'CSS has {cls}', 'CSS_MISSING')

# ── auth routes checks ────────────────────────────────────────────
chk('bcrypt' in auth,           'bcrypt in authRoutes')
chk('req.session.user' in auth, 'session.user set on login')
chk('/me' in auth,              '/api/me endpoint')
chk('/logout' in auth,          '/api/logout endpoint')

# ── data files ────────────────────────────────────────────────────
chk(os.path.exists(os.path.join(ROOT,'data/msp_data.json')),      'msp_data.json exists')
chk(os.path.exists(os.path.join(ROOT,'data/mh_schemes.json')),    'mh_schemes.json exists')
chk(os.path.exists(os.path.join(ROOT,'data/harvest_calendar.json')),'harvest_calendar.json exists')
chk(os.path.exists(os.path.join(ROOT,'data/cropPrices.json')),    'cropPrices.json exists')
chk(os.path.exists(os.path.join(ROOT,'public/landing.html')),     'landing.html exists')
chk(os.path.exists(os.path.join(ROOT,'public/login.html')),       'login.html exists')
chk(os.path.exists(os.path.join(ROOT,'public/signup.html')),      'signup.html exists')

# ── ML service checks ─────────────────────────────────────────────
ml_app = read('ml_service/app.py')
chk('__MISSING__' not in ml_app, 'ml_service/app.py readable')
if '__MISSING__' not in ml_app:
    import ast
    try:
        ast.parse(ml_app)
        ok.append('OK: ml_service/app.py syntax valid')
    except SyntaxError as e:
        issues.append(f'CRITICAL: ml_service/app.py syntax error: {e}')

# ── Print results ─────────────────────────────────────────────────
print('\n' + '='*60)
print(f'ISSUES ({len(issues)}):')
for i in issues: print(' ', i)
print(f'\nPASSED ({len(ok)}):')
for o in ok: print(' ', o)
print('='*60)
