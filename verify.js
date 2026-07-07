const fs = require('fs');
const checks = {
  server:  fs.readFileSync('server.js','utf8'),
  auth:    fs.readFileSync('routes/authRoutes.js','utf8'),
  app:     fs.readFileSync('public/app.js','utf8'),
  html:    fs.readFileSync('public/index.html','utf8'),
  landing: fs.existsSync('public/landing.html'),
  login:   fs.existsSync('public/login.html'),
  signup:  fs.existsSync('public/signup.html'),
};
const items = [
  ['landing.html exists',          checks.landing],
  ['login.html exists',            checks.login],
  ['signup.html exists',           checks.signup],
  ['server: session middleware',   checks.server.includes('express-session')],
  ['server: requireAuth',          checks.server.includes('requireAuth')],
  ['server: /api/me',              checks.server.includes('/me')],
  ['server: /api/logout',          checks.server.includes('/logout')],
  ['server: crop-prices-summary',  checks.server.includes('crop-prices-summary')],
  ['server: mh-schemes',           checks.server.includes('mh-schemes')],
  ['server: landing.html root',    checks.server.includes('landing.html')],
  ['auth: bcrypt',                 checks.auth.includes('bcrypt')],
  ['auth: session.user',           checks.auth.includes('req.session.user')],
  ['app: authGuard',               checks.app.includes('authGuard')],
  ['app: SECTION_REDIRECTS',       checks.app.includes('SECTION_REDIRECTS')],
  ['app: fetchDashboardWeather',   checks.app.includes('fetchDashboardWeather')],
  ['app: fetchHeroPriceCard',      checks.app.includes('fetchHeroPriceCard')],
  ['app: renderPriceTicker',       checks.app.includes('renderPriceTicker')],
  ['app: switchXAITab',            checks.app.includes('switchXAITab')],
  ['app: inner-tab wiring',        checks.app.includes('inner-tab')],
  ['app: logout-btn',              checks.app.includes('logout-btn')],
  ['app: renderMHSchemes',         checks.app.includes('renderMHSchemes')],
  ['app: fetchProfitRiskSnapshot', checks.app.includes('fetchProfitRiskSnapshot')],
  ['app: renderCropWeatherAlert',  checks.app.includes('renderCropWeatherAlert')],
  ['app: updateXAICenter',         checks.app.includes('updateXAICenter')],
  ['html: section-market-intel',   checks.html.includes('section-market-intel')],
  ['html: section-storage-profit', checks.html.includes('section-storage-profit')],
  ['html: section-ai-research',    checks.html.includes('section-ai-research')],
  ['html: sidebar-user',           checks.html.includes('sidebar-user')],
  ['html: price-ticker',           checks.html.includes('price-ticker')],
  ['html: wx-temp',                checks.html.includes('wx-temp')],
  ['html: pnl-profit',             checks.html.includes('pnl-profit')],
  ['html: xai-center',             checks.html.includes('xai-center')],
  ['html: inner-tabs',             checks.html.includes('inner-tabs')],
  ['html: mobile 5 tabs',          (checks.html.match(/class="mobile-tab/g)||[]).length === 5],
  ['html: 8+ nav items',           (checks.html.match(/data-section=/g)||[]).length >= 8],
];
let pass=0, fail=0;
items.forEach(([k,v])=>{
  const ok = v === true || (typeof v === 'number' && v > 0);
  console.log((ok ? 'PASS' : 'FAIL'), k, typeof v === 'number' ? '('+v+')' : '');
  if(ok) pass++; else fail++;
});
console.log('\n' + pass + '/' + items.length + ' checks passed, ' + fail + ' failed');
