/**
 * KisanBuddhiमान — Frontend Application
 * Pure HTML/CSS/JS SPA with Chart.js
 */

'use strict';

// ══════════════════════════════════════════════════════════════════
// TASK 1d — Auth Guard (runs immediately on page load)
// ══════════════════════════════════════════════════════════════════
(async function authGuard() {
  try {
    const res  = await fetch('/api/me', { credentials: 'include' });
    const data = await res.json();
    if (!data.loggedIn) {
      window.location.href = 'landing.html';
      return;
    }
    window.currentUser = data.user;
    const nameEl  = document.getElementById('user-name-display');
    const emailEl = document.getElementById('user-email-display');
    if (nameEl)  nameEl.textContent  = data.user.name;
    if (emailEl) emailEl.textContent = data.user.email;
  } catch (e) {
    window.location.href = 'landing.html';
  }
})();

// ── Constants ──────────────────────────────────────────────────────────────
const API_BASE = '';  // same origin via Express proxy

// ══════════════════════════════════════════════════════════════════
// CHANGE 7 — Maharashtra Defaults
// ══════════════════════════════════════════════════════════════════
const MH_DEFAULTS = {
  state: "Maharashtra",
  defaultLat: 19.7515,
  defaultLon: 75.7139,
  defaultCrop: "onion",
  defaultMandi: "Lasalgaon",
  defaultTransportCostPerKm: 8,
  defaultQuantity: 50,
  defaultStorageCostPerWeek: 150,
  cropList: ["Onion","Tomato","Soybean","Cotton","Wheat","Rice",
             "Sugarcane","Tur (Arhar)","Banana","Grapes","Orange",
             "Jowar","Maize","Potato","Groundnut"],
  seasons: {
    kharif: { label: "☀️ खरीप (Kharif) — Jun to Oct", months: [6,7,8,9,10] },
    rabi:   { label: "❄️ रब्बी (Rabi) — Nov to Mar",  months: [11,12,1,2,3] },
    zaid:   { label: "🌤️ उन्हाळी (Zaid) — Mar to Jun", months: [3,4,5,6] },
  },
  mandiChargesNote: "Includes Maharashtra APMC market fee, supervision fee, hamali & weighing charges"
};

const MSP_2024_25 = {
  wheat: 2275, rice: 2183, maize: 2090, soybean: 4892,
  groundnut: 6377, cotton: 7121, cotton_long: 7521,
  onion: 800, tomato: 600, potato: 700,
  tur_arhar: 7550, moong: 8682, urad: 7400,
  sunflower: 7280, mustard: 5650, jowar: 3371, bajra: 2625
};

const CROP_EMOJIS = {
  rice: '🌾', wheat: '🌿', maize: '🌽', soybean: '🫘',
  groundnut: '🥜', cotton: '🌸', onion: '🧅', tomato: '🍅',
  potato: '🥔', default: '🌱'
};

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// ── i18n Dictionary ────────────────────────────────────────────────────────
let currentLang = 'en';
const i18n = {
  en: {
    nav_dashboard: 'Dashboard', nav_price: 'Price Forecast', nav_sell: 'Sell Timing',
    nav_alerts: 'Alerts', nav_mandi: 'Mandi Compare', nav_crop: 'Crop Advisor',
    nav_storage: 'Storage Advisor', nav_weather: 'Weather Impact',
    nav_profit: 'Profit Dashboard', nav_arrival: 'Arrival Intel', nav_msp: 'MSP Protection',
    hero_sub: 'Make smarter selling decisions with AI-powered market insights',
    stat_best_price: "Today's Best Price", stat_alerts: 'Active Alerts',
    stat_alerts_sub: 'Market warnings', stat_rec_crop: 'Recommended Crop',
    stat_rec_sub: 'Best for your soil', stat_sentiment: 'Market Sentiment',
    quick_check_title: 'Quick MSP Price Check',
    lbl_crop: 'Crop / Commodity', lbl_mandi: 'Mandi Name', lbl_month: 'Month',
    lbl_prev_price: 'Current/Last Price (₹/quintal)', lbl_curr_price: 'Current Price (₹/quintal)',
    lbl_your_price: 'Your Selling Price (₹/quintal)', lbl_qty: 'Quantity (quintals)',
    lbl_storage_cost: 'Storage Cost (₹/quintal/week)', lbl_max_weeks: 'Max Weeks',
    lbl_state: 'State', lbl_district: 'District', lbl_transport: 'Transport Cost (₹/km)',
    lbl_season: 'Season', lbl_land: 'Land Area (acres)', lbl_perishable: 'Perishable?',
    lbl_shelf_life: 'Shelf Life (days)', lbl_monsoon: 'Monsoon Season?',
    lbl_weeks_wait: 'Weeks to Wait', lbl_year: 'Year', lbl_yes_no: 'Yes / No',
    btn_predict: 'Predict Price', btn_get_rec: 'Get Recommendation',
    btn_check_alerts: 'Check Alerts', btn_find_mandi: 'Find Best Mandi',
    btn_recommend: 'Recommend Crops', btn_analyze: 'Analyze Storage',
    btn_weather: 'Check Weather Impact', btn_calc_profit: 'Calculate Profit',
    btn_forecast: 'Forecast Arrivals',
    sec_price_title: 'Price Forecast', sec_price_sub: 'AI-powered 4-week price prediction',
    sec_sell_title: 'Sell Timing Advisor', sec_sell_sub: 'AI recommends optimal sell week',
    sec_alerts_title: 'Alerts & Distress Prevention', sec_alerts_sub: 'Real-time market warnings',
    sec_mandi_title: 'Mandi Comparison (DMA)', sec_mandi_sub: 'Find most profitable mandi',
    sec_crop_title: 'Crop Recommendation', sec_crop_sub: 'AI recommends best crops',
    sec_storage_title: 'Storage & Holding Advisor', sec_storage_sub: 'Optimize storage duration',
    sec_weather_title: 'Weather Impact Analysis', sec_weather_sub: 'Weather effects on prices',
    sec_profit_title: 'Profit Dashboard', sec_profit_sub: 'Compare sell-now vs sell-later',
    sec_arrival_title: 'Arrival & Supply Intelligence', sec_arrival_sub: 'Forecast market arrivals',
    sec_msp_title: 'MSP Protection', sec_msp_sub: 'Check government MSP protection',
    price_inputs: 'Prediction Inputs', price_result: 'Prediction Result',
    weekly_forecast: '4-Week Forecast', why_price: 'Why this price?',
    show_details: 'Show Details', per_quintal: 'per quintal',
    sell_inputs: 'Selling Details', sell_timeline: 'Week Timeline',
    sell_now: 'Sell Now', sell_later: 'Sell at Optimal',
    additional_income: 'Estimated Additional Income using AI',
    price_change: 'Expected price change', weeks: 'weeks',
    msp_below_title: '⚠️ You are selling BELOW MSP!',
    msp_below_msg: 'Legal protection available. Contact government procurement center.',
    msp_above_title: '✅ Price is above MSP',
  },
  hi: {
    nav_dashboard: 'डैशबोर्ड', nav_price: 'मूल्य पूर्वानुमान', nav_sell: 'बेचने का समय',
    nav_alerts: 'अलर्ट', nav_mandi: 'मंडी तुलना', nav_crop: 'फसल सलाहकार',
    nav_storage: 'भंडारण सलाहकार', nav_weather: 'मौसम प्रभाव',
    nav_profit: 'लाभ डैशबोर्ड', nav_arrival: 'आवक जानकारी', nav_msp: 'MSP सुरक्षा',
    hero_sub: 'AI-संचालित बाजार अंतर्दृष्टि के साथ स्मार्ट बिक्री निर्णय लें',
    stat_best_price: 'आज का सर्वोत्तम मूल्य', stat_alerts: 'सक्रिय अलर्ट',
    stat_alerts_sub: 'बाजार चेतावनियां', stat_rec_crop: 'अनुशंसित फसल',
    stat_rec_sub: 'आपकी मिट्टी के लिए सर्वोत्तम', stat_sentiment: 'बाजार भावना',
    quick_check_title: 'त्वरित MSP मूल्य जांच',
    lbl_crop: 'फसल / वस्तु', lbl_mandi: 'मंडी का नाम', lbl_month: 'महीना',
    lbl_prev_price: 'वर्तमान/पिछला मूल्य (₹/क्विंटल)', lbl_curr_price: 'वर्तमान मूल्य (₹/क्विंटल)',
    lbl_your_price: 'आपका बिक्री मूल्य (₹/क्विंटल)', lbl_qty: 'मात्रा (क्विंटल)',
    lbl_storage_cost: 'भंडारण लागत (₹/क्विंटल/सप्ताह)', lbl_max_weeks: 'अधिकतम सप्ताह',
    lbl_state: 'राज्य', lbl_district: 'जिला', lbl_transport: 'परिवहन लागत (₹/किमी)',
    lbl_season: 'मौसम', lbl_land: 'भूमि क्षेत्र (एकड़)', lbl_perishable: 'नाशवान?',
    lbl_shelf_life: 'शेल्फ जीवन (दिन)', lbl_monsoon: 'मानसून मौसम?',
    lbl_weeks_wait: 'प्रतीक्षा सप्ताह', lbl_year: 'वर्ष', lbl_yes_no: 'हाँ / नहीं',
    btn_predict: 'मूल्य पूर्वानुमान करें', btn_get_rec: 'सिफारिश प्राप्त करें',
    btn_check_alerts: 'अलर्ट जांचें', btn_find_mandi: 'सर्वोत्तम मंडी खोजें',
    btn_recommend: 'फसलें सुझाएं', btn_analyze: 'भंडारण विश्लेषण',
    btn_weather: 'मौसम प्रभाव जांचें', btn_calc_profit: 'लाभ गणना करें',
    btn_forecast: 'आवक पूर्वानुमान',
    sec_price_title: 'मूल्य पूर्वानुमान', sec_price_sub: 'AI-संचालित 4-सप्ताह मूल्य पूर्वानुमान',
    sec_sell_title: 'बेचने का समय सलाहकार', sec_sell_sub: 'AI इष्टतम बिक्री सप्ताह की सिफारिश करता है',
    sec_alerts_title: 'अलर्ट और संकट निवारण', sec_alerts_sub: 'वास्तविक समय बाजार चेतावनियां',
    sec_mandi_title: 'मंडी तुलना (DMA)', sec_mandi_sub: 'सबसे लाभदायक मंडी खोजें',
    sec_crop_title: 'फसल सिफारिश', sec_crop_sub: 'AI सर्वोत्तम फसलें सुझाता है',
    sec_storage_title: 'भंडारण और होल्डिंग सलाहकार', sec_storage_sub: 'भंडारण अवधि अनुकूलित करें',
    sec_weather_title: 'मौसम प्रभाव विश्लेषण', sec_weather_sub: 'मौसम का मूल्यों पर प्रभाव',
    sec_profit_title: 'लाभ डैशबोर्ड', sec_profit_sub: 'अभी बेचें बनाम बाद में बेचें',
    sec_arrival_title: 'आवक और आपूर्ति जानकारी', sec_arrival_sub: 'बाजार आवक का पूर्वानुमान',
    sec_msp_title: 'MSP सुरक्षा', sec_msp_sub: 'सरकारी MSP सुरक्षा जांचें',
    price_inputs: 'पूर्वानुमान इनपुट', price_result: 'पूर्वानुमान परिणाम',
    weekly_forecast: '4-सप्ताह पूर्वानुमान', why_price: 'यह मूल्य क्यों?',
    show_details: 'विवरण दिखाएं', per_quintal: 'प्रति क्विंटल',
    sell_inputs: 'बिक्री विवरण', sell_timeline: 'सप्ताह टाइमलाइन',
    sell_now: 'अभी बेचें', sell_later: 'इष्टतम समय पर बेचें',
    additional_income: 'AI का उपयोग करके अनुमानित अतिरिक्त आय',
    price_change: 'अपेक्षित मूल्य परिवर्तन', weeks: 'सप्ताह',
    msp_below_title: '⚠️ आप MSP से नीचे बेच रहे हैं!',
    msp_below_msg: 'कानूनी सुरक्षा उपलब्ध है। सरकारी खरीद केंद्र से संपर्क करें।',
    msp_above_title: '✅ मूल्य MSP से ऊपर है',
  }
};

// ── State ──────────────────────────────────────────────────────────────────
const state = {
  currentSection: 'dashboard',
  mlOnline: false,
  activeAlerts: [],
  charts: {}
};

// ══════════════════════════════════════════════════════════════════
// CHANGE 8 — Marathi language support
// ══════════════════════════════════════════════════════════════════
const MARATHI_LABELS = {
  "Find Best Mandis Near Me":  "माझ्या जवळचे सर्वोत्तम बाजार शोधा",
  "Recommend Crops for Me":    "माझ्यासाठी पिके सुचवा",
  "Net Profit":                "निव्वळ नफा",
  "Total Expenses":            "एकूण खर्च",
  "Transport Cost":            "वाहतूक खर्च",
  "Mandi Charges":             "बाजार शुल्क",
  "Loading/Unloading":         "लोडिंग/अनलोडिंग",
  "Hamali Charges":            "हमाली शुल्क",
  "Distance":                  "अंतर",
  "Sell Now":                  "आत्ता विका",
  "Hold":                      "थांबा",
  "Sell Urgent":               "तातडीने विका",
  "High arrivals expected":    "जास्त आवक अपेक्षित",
  "Price Rising":              "भाव वाढत आहे",
  "Price Falling":             "भाव घसरत आहे",
  "Stable":                    "स्थिर",
  "Below MSP Warning":         "हमीभावापेक्षा कमी — सरकारी खरेदी केंद्राशी संपर्क साधा",
  "Season":                    "हंगाम",
  "Kharif":                    "खरीप",
  "Rabi":                      "रब्बी",
  "Zaid":                      "उन्हाळी",
  "Land Area (acres)":         "जमीन (एकर)",
  "Your Location":             "तुमचे ठिकाण",
  "Best Mandi":                "सर्वोत्तम बाजार",
  "Arrival Level":             "आवक पातळी",
  "Oversupply Risk":           "जास्त पुरवठ्याचा धोका",
  "Crop Recommendation":       "पीक शिफारस",
  "Expected Profit":           "अपेक्षित नफा",
  "Risk Level":                "जोखीम पातळी",
  "MSP Protection":            "हमीभाव संरक्षण",
  "Why this crop?":            "हे पीक का?",
  "Weather Data":              "हवामान डेटा",
  "Temperature":               "तापमान",
  "Rainfall":                  "पाऊस",
  "Humidity":                  "आर्द्रता",
};

// ── Utility Functions ──────────────────────────────────────────────────────
function fmt(n) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return '₹' + Math.round(n).toLocaleString('en-IN');
}
function fmtNum(n, dec = 0) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return parseFloat(n).toFixed(dec);
}
function pct(n) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  const sign = n >= 0 ? '+' : '';
  return sign + parseFloat(n).toFixed(1) + '%';
}

function showEl(id)  { const el = document.getElementById(id); if (el) el.classList.remove('hidden'); }
function hideEl(id)  { const el = document.getElementById(id); if (el) el.classList.add('hidden'); }
function toggleEl(id){ const el = document.getElementById(id); if (el) el.classList.toggle('hidden'); }

function setLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = loading;
  btn.style.opacity = loading ? '0.6' : '1';
}

function showSkeleton(id) { showEl(id); }
function hideSkeleton(id) { hideEl(id); }

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function destroyChart(key) {
  if (state.charts[key]) {
    state.charts[key].destroy();
    delete state.charts[key];
  }
}

// ── Language Toggle ────────────────────────────────────────────────────────
function toggleLanguage() {
  currentLang = currentLang === 'en' ? 'hi' : 'en';
  document.getElementById('lang-label').textContent = currentLang === 'en' ? 'हिंदी में देखें' : 'English';
  applyTranslations();
}

let i18nInitialized = false;

function applyTranslations() {
  if (!i18nInitialized) {
    const cleanText = (text) => {
      return text
        .replace(/[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDC00-\uDFFF]/g, '')
        .replace(/[🔮⚡🏛️⚖️🔬🌱📦🏪⏰📊📈🌿🌸🧅🍅🥔🏠🚨🌦️ℹ️🗺️🤖📅🌱👋⚙️]/g, '')
        .replace(/^\s*[^\w\s\(\)\/\-₹!]+\s*/, '')
        .replace(/\s*[^\w\s\(\)\/\-₹!]+\s*$/, '')
        .trim()
        .toLowerCase();
    };

    const textToKey = {};
    for (const [key, val] of Object.entries(i18n.en)) {
      textToKey[cleanText(val)] = key;
    }

    // Traverse all potential text containers in the DOM
    const elements = document.querySelectorAll(
      'span, label, button, div.section-title, div.section-sub, div.card-title, th, h1, h2, h3, h4, h5, option, div.ticker-label'
    );
    
    elements.forEach(el => {
      if (el.classList.contains('nav-item') || el.classList.contains('mobile-tab')) {
        return;
      }
      
      // Get only the direct text nodes of this element (ignoring nested elements)
      let textContent = '';
      el.childNodes.forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) {
          textContent += node.textContent;
        }
      });
      if (!textContent.trim()) {
        textContent = el.textContent;
      }
      
      const cleaned = cleanText(textContent);
      if (textToKey[cleaned]) {
        el.setAttribute('data-i18n', textToKey[cleaned]);
      }
    });

    // Manually handle sidebar navigation and mobile tabs to be 100% correct
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(el => {
      const labelEl = el.querySelector('.nav-label');
      if (labelEl) {
        const text = cleanText(labelEl.textContent);
        if (text === 'dashboard') labelEl.setAttribute('data-i18n', 'nav_dashboard');
        else if (text === 'market intelligence') labelEl.setAttribute('data-i18n', 'nav_price');
        else if (text === 'alerts') labelEl.setAttribute('data-i18n', 'nav_alerts');
        else if (text === 'crop advisor') labelEl.setAttribute('data-i18n', 'nav_crop');
        else if (text === 'storage & profit hub') labelEl.setAttribute('data-i18n', 'nav_storage');
        else if (text === 'weather impact') labelEl.setAttribute('data-i18n', 'nav_weather');
        else if (text === 'msp protection') labelEl.setAttribute('data-i18n', 'nav_msp');
      }
    });

    document.querySelectorAll('.mobile-tabbar .mobile-tab, .mobile-tabs-container .mobile-tab').forEach(el => {
      const labelEl = el.querySelector('span');
      if (labelEl) {
        const text = cleanText(labelEl.textContent);
        if (text === 'home') labelEl.setAttribute('data-i18n', 'nav_dashboard');
        else if (text === 'market') labelEl.setAttribute('data-i18n', 'nav_price');
        else if (text === 'alerts') labelEl.setAttribute('data-i18n', 'nav_alerts');
        else if (text === 'crops') labelEl.setAttribute('data-i18n', 'nav_crop');
        else if (text === 'msp') labelEl.setAttribute('data-i18n', 'nav_msp');
      }
    });

    i18nInitialized = true;
  }

  const dict = i18n[currentLang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) {
      const innerHTML = el.innerHTML;
      const childSpan = el.querySelector('span:not(.nav-icon):not(.tab-icon)');
      
      const leadingMatch = innerHTML.match(/^(\s*(?:<span class="(?:nav-icon|tab-icon)">.*?<\/span>|[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDC00-\uDFFF]|[🔮⚡🏛️⚖️🔬🌱📦🏪⏰📊📈🌿🌸🧅🍅🥔🏠🚨🌦️ℹ️🗺️🤖📅🌱👋⚙️])+)/);
      const leading = leadingMatch ? leadingMatch[0] : '';
      
      if (childSpan) {
        const spanHTML = childSpan.outerHTML;
        el.innerHTML = (leading ? leading + ' ' : '') + dict[key] + ' ' + spanHTML;
      } else if (leading) {
        el.innerHTML = leading + ' ' + dict[key];
      } else {
        el.textContent = dict[key];
      }
    }
  });
}

function t(key) {
  return i18n[currentLang][key] || i18n.en[key] || key;
}

// ── SPA Router ─────────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════
// TASK 3 — Section redirect map (old IDs → new combined sections)
// ══════════════════════════════════════════════════════════════════
const SECTION_REDIRECTS = {
  'price-forecast': 'market-intel',
  'sell-timing':    'market-intel',
  'mandi-compare':  'market-intel',
  'storage':        'storage-profit',
  'profit':         'storage-profit',
  'arrival':        'storage-profit',
};

// Inner panel to activate when redirecting to a combined section
const INNER_PANEL_MAP = {
  'price-forecast': 'price-forecast',
  'sell-timing':    'sell-timing',
  'mandi-compare':  'mandi-compare',
  'storage':        'storage',
  'profit':         'profit',
  'arrival':        'arrival',
};

function navigateTo(sectionId) {
  const resolved = SECTION_REDIRECTS[sectionId] || sectionId;

  // Hide all sections
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  // Show target
  const target = document.getElementById('section-' + resolved);
  if (target) target.classList.add('active');

  // If redirected to a combined section, activate the right inner panel
  if (SECTION_REDIRECTS[sectionId] && target) {
    const innerKey = INNER_PANEL_MAP[sectionId];
    target.querySelectorAll('.inner-tab').forEach(t => t.classList.remove('active'));
    target.querySelectorAll('.inner-panel').forEach(p => p.classList.remove('active'));
    const innerTab   = target.querySelector(`.inner-tab[data-inner="${innerKey}"]`);
    const innerPanel = target.querySelector(`#inner-${innerKey}`);
    if (innerTab)   innerTab.classList.add('active');
    if (innerPanel) innerPanel.classList.add('active');
  }

  // Update nav items
  document.querySelectorAll('.nav-item').forEach(n => {
    n.classList.toggle('active', n.dataset.section === resolved);
  });
  document.querySelectorAll('.mobile-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.section === resolved);
  });

  // Update topbar title
  const navItem = document.querySelector(`.nav-item[data-section="${resolved}"]`);
  if (navItem) {
    document.getElementById('topbar-title').textContent =
      navItem.querySelector('.nav-label').textContent;
  }

  state.currentSection = resolved;
  window.location.hash = resolved;
  closeSidebar();
}

// ── Sidebar ────────────────────────────────────────────────────────────────
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebar-overlay').classList.toggle('show');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('show');
}

// ── ML Service Status ──────────────────────────────────────────────────────
async function checkStatus() {
  const dot = document.getElementById('status-dot');
  const txt = document.getElementById('status-text');
  const banner = document.getElementById('offline-banner');
  dot.className = 'status-dot loading';
  txt.textContent = 'Checking...';
  try {
    const r = await fetch('/api/status');
    const d = await r.json();
    if (d.ml_service === 'online') {
      state.mlOnline = true;
      dot.className = 'status-dot';
      txt.textContent = 'ML Service Online';
      banner.classList.remove('show');
    } else {
      throw new Error('offline');
    }
  } catch {
    state.mlOnline = false;
    dot.className = 'status-dot offline';
    txt.textContent = 'ML Service Offline';
    banner.classList.add('show');
  }
}

// ── API Helper ─────────────────────────────────────────────────────────────
async function apiPost(endpoint, body) {
  const r = await fetch(`${API_BASE}/api/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

async function apiGet(endpoint, params = {}) {
  const qs = new URLSearchParams(params).toString();
  const r = await fetch(`${API_BASE}/api/${endpoint}${qs ? '?' + qs : ''}`, {
    credentials: 'include'
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

// ── Dashboard Init ─────────────────────────────────────────────────────────
function initDashboard() {
  // MSP reference table
  const tbl = document.getElementById('msp-reference-table');
  if (tbl) {
    tbl.innerHTML = Object.entries(MSP_2024_25).map(([k, v]) =>
      '<span style="color:#616161;text-transform:capitalize">' + k.replace(/_/g,' ') + '</span>'
      + '<span style="font-weight:700">₹' + v.toLocaleString('en-IN') + '</span>'
    ).join('');
  }
  // Dashboard panels
  fetchHeroPriceCard();
  fetchDashboardWeather();
  fetchProfitRiskSnapshot();
  renderMHSchemes();
  initFeatureImportanceChart();
  startAlertTicker();
  // Set welcome message
  if (window.currentUser) {
    const nameEl = document.getElementById('user-name-display');
    const emailEl = document.getElementById('user-email-display');
    if (nameEl) nameEl.textContent = window.currentUser.name;
    if (emailEl) emailEl.textContent = window.currentUser.email;
  }
}

// ── Alert Ticker ───────────────────────────────────────────────────────────
const tickerMessages = [
  '🌾 Wheat prices rising — MSP ₹2,275 | Current avg ₹2,380',
  '🧅 Onion arrivals HIGH in Maharashtra — expect price dip',
  '🌽 Maize: Good time to sell — prices near seasonal peak',
  '⚠️ Tomato prices below MSP in Nashik — avoid distress selling',
  '📈 Soybean trending UP — hold for 2 more weeks',
  '🌾 Rice harvest season approaching — arrivals will increase'
];
let tickerIdx = 0;

function startAlertTicker() {
  const el = document.getElementById('ticker-content');
  if (!el) return;
  el.textContent = tickerMessages.join('   •   ');
}

// ── Quick MSP Check ────────────────────────────────────────────────────────
function quickMSPCheck() {
  const crop = document.getElementById('qc-crop').value;
  const price = parseFloat(document.getElementById('qc-price').value);
  const result = document.getElementById('qc-result');
  if (!price || isNaN(price)) { result.classList.remove('show'); return; }

  const msp = MSP_2024_25[crop] || 0;
  result.classList.add('show');
  if (msp === 0) {
    result.className = 'quick-check-result show';
    result.style.background = 'var(--gray-100)';
    result.innerHTML = `<strong>No MSP data</strong> for ${crop}. Sell at market price.`;
    return;
  }
  const diff = price - msp;
  const diffPct = ((diff / msp) * 100).toFixed(1);
  if (price < msp) {
    result.className = 'quick-check-result show below';
    result.innerHTML = `⚠️ <strong>BELOW MSP!</strong> Your price ₹${price.toLocaleString('en-IN')} is ₹${Math.abs(diff).toLocaleString('en-IN')} (${Math.abs(diffPct)}%) below MSP of ₹${msp.toLocaleString('en-IN')}. <strong>Avoid selling!</strong>`;
  } else {
    result.className = 'quick-check-result show above';
    result.innerHTML = `✅ <strong>Above MSP!</strong> Your price ₹${price.toLocaleString('en-IN')} is ₹${diff.toLocaleString('en-IN')} (${diffPct}%) above MSP of ₹${msp.toLocaleString('en-IN')}.`;
  }
}

// ── XAI Toggle ────────────────────────────────────────────────────────────
function toggleXAI(panelId) {
  const panel = document.getElementById(panelId);
  if (panel) panel.classList.toggle('open');
}

// ── Toggle Shelf Life ──────────────────────────────────────────────────────
function toggleShelfLife() {
  const checked = document.getElementById('sa-perishable').checked;
  const group = document.getElementById('sa-shelf-group');
  if (group) group.classList.toggle('hidden', !checked);
}

// ── Section 2: Price Forecast ──────────────────────────────────────────────
async function predictPrice() {
  const crop = document.getElementById('pf-crop').value;
  const mandi = document.getElementById('pf-mandi').value || 'nashik';
  const month = parseInt(document.getElementById('pf-month').value);
  const prevPrice = parseFloat(document.getElementById('pf-prev-price').value);

  if (!prevPrice || isNaN(prevPrice)) { showToast('Please enter current price', 'warning'); return; }

  setLoading('pf-btn', true);
  hideEl('pf-results');
  showSkeleton('pf-skeleton');

  try {
    const data = await apiPost('predict-price', {
      commodity: crop, mandi, month, prev_month_price: prevPrice
    });
    hideSkeleton('pf-skeleton');
    renderPriceForecast(data, crop, month);
    showEl('pf-results');
    if (data._fallback) showToast('Using JS estimate — ML service offline', 'warning');
  } catch (e) {
    hideSkeleton('pf-skeleton');
    showToast('Prediction failed: ' + e.message, 'error');
  }
  setLoading('pf-btn', false);
}

function renderPriceForecast(data, crop, month) {
  const price = data.predicted_price || 0;
  const low = data.confidence_lower || price * 0.9;
  const high = data.confidence_upper || price * 1.1;

  document.getElementById('pf-price').textContent = fmt(price);
  document.getElementById('pf-low').textContent = fmt(low);
  document.getElementById('pf-high').textContent = fmt(high);

  // Range bar fill position
  const range = high - low;
  const fillLeft = range > 0 ? ((price - low) / range * 80 + 10) : 50;
  document.getElementById('pf-range-fill').style.left = '10%';
  document.getElementById('pf-range-fill').style.width = '80%';

  // Trend badge
  const trendBadge = document.getElementById('pf-trend-badge');
  const trend = data.trend_direction || '→';
  if (trend === '↑') { trendBadge.className = 'badge badge-green'; trendBadge.textContent = '↑ Increasing'; }
  else if (trend === '↓') { trendBadge.className = 'badge badge-red'; trendBadge.textContent = '↓ Decreasing'; }
  else { trendBadge.className = 'badge badge-gray'; trendBadge.textContent = '→ Stable'; }

  // Volatility badge
  const volBadge = document.getElementById('pf-vol-badge');
  const vol = data.volatility_level || 'LOW';
  const volColors = { LOW: 'badge-green', MEDIUM: 'badge-saffron', HIGH: 'badge-red' };
  volBadge.className = 'badge ' + (volColors[vol] || 'badge-gray');
  volBadge.textContent = 'Volatility: ' + vol;

  // Fallback badge
  if (data._fallback) showEl('pf-fallback-badge'); else hideEl('pf-fallback-badge');

  // Weekly forecast chart
  const weekly = data.weekly_forecast || [price, price * 1.01, price * 1.02, price * 1.03];
  const labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
  const lows = weekly.map(p => p * 0.95);
  const highs = weekly.map(p => p * 1.05);

  destroyChart('price-forecast');
  const ctx = document.getElementById('chart-price-forecast').getContext('2d');
  state.charts['price-forecast'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'Predicted Price', data: weekly, borderColor: '#1B5E20', backgroundColor: 'rgba(27,94,32,0.1)', borderWidth: 2.5, pointRadius: 5, pointBackgroundColor: '#1B5E20', tension: 0.4, fill: false },
        { label: 'Upper Band', data: highs, borderColor: 'rgba(255,143,0,0.4)', borderDash: [5,5], borderWidth: 1.5, pointRadius: 0, fill: '+1', backgroundColor: 'rgba(255,143,0,0.08)', tension: 0.4 },
        { label: 'Lower Band', data: lows, borderColor: 'rgba(255,143,0,0.4)', borderDash: [5,5], borderWidth: 1.5, pointRadius: 0, fill: false, tension: 0.4 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => fmt(ctx.raw) } } },
      scales: {
        y: { ticks: { callback: v => '₹' + v.toLocaleString('en-IN') }, grid: { color: 'rgba(0,0,0,0.05)' } },
        x: { grid: { display: false } }
      }
    }
  });

  // XAI bars
  const shap = data.shap_explanations || [];
  const barsEl = document.getElementById('pf-xai-bars');
  const detailEl = document.getElementById('pf-xai-detail');
  barsEl.innerHTML = '';
  detailEl.innerHTML = '';
  shap.slice(0, 3).forEach(s => {
    const isPos = s.direction === 'increases_price';
    const impactNum = parseInt((s.impact || '0').replace(/[^0-9-]/g, '')) || 0;
    const maxImpact = 500;
    const barW = Math.min(Math.abs(impactNum) / maxImpact * 100, 100);
    barsEl.innerHTML += `
      <div class="xai-bar-row">
        <div class="xai-label">${s.factor}</div>
        <div class="xai-bar-wrap"><div class="xai-bar-fill ${isPos ? 'positive' : 'negative'}" style="width:${barW}%"></div></div>
        <div class="xai-impact" style="color:${isPos ? 'var(--green-dark)' : 'var(--red-dark)'}">${s.impact}</div>
      </div>`;
    detailEl.innerHTML += `<p style="font-size:0.82rem;margin-bottom:8px;color:var(--text-secondary)"><strong>${s.factor}:</strong> ${s.reason}</p>`;
  });

  updateXAICenter(
    data.shap_explanations,
    data.predicted_price,
    data.confidence_lower,
    data.confidence_upper,
    data.confidence,
    data.data_freshness
  );
  state.currentCrop = crop;
}

// ── Section 3: Sell Timing ─────────────────────────────────────────────────
async function getSellTiming() {
  const crop = document.getElementById('st-crop').value;
  const mandi = document.getElementById('st-mandi').value || 'nashik';
  const price = parseFloat(document.getElementById('st-price').value);
  const qty = parseFloat(document.getElementById('st-qty').value);
  const storage = parseFloat(document.getElementById('st-storage').value);
  const weeks = parseInt(document.getElementById('st-weeks').value);

  if (!price || !qty) { showToast('Please fill all required fields', 'warning'); return; }

  setLoading('st-btn', true);
  hideEl('st-results');

  try {
    const data = await apiPost('sell-timing', {
      commodity: crop, mandi, current_price: price,
      quantity_quintals: qty, storage_cost_per_week: storage,
      weeks_willing_to_wait: weeks
    });
    renderSellTiming(data, price, qty, weeks);
    showEl('st-results');
    if (data._fallback) showToast('Using estimate — ML service offline', 'warning');
  } catch (e) {
    showToast('Failed: ' + e.message, 'error');
  }
  setLoading('st-btn', false);
}

function renderSellTiming(data, currentPrice, qty, maxWeeks) {
  const rec = data.recommendation || 'HOLD';
  const card = document.getElementById('st-decision-card');
  const icon = document.getElementById('st-icon');
  const label = document.getElementById('st-label');
  const sub = document.getElementById('st-sub');

  if (rec === 'SELL_NOW') {
    card.className = 'decision-card sell-now mb-12';
    icon.textContent = '💰'; label.textContent = 'SELL NOW';
    sub.textContent = 'Current price is near seasonal peak';
  } else if (rec === 'SELL_URGENT') {
    card.className = 'decision-card sell-urgent mb-12';
    icon.textContent = '🚨'; label.textContent = 'SELL URGENT';
    sub.textContent = 'Price may crash — sell immediately!';
  } else {
    card.className = 'decision-card hold mb-12';
    icon.textContent = '⏳'; label.textContent = 'HOLD';
    sub.textContent = 'Wait for better prices';
  }

  // Timeline
  const optimalWeek = Math.min(data.optimal_sell_week || 3, maxWeeks);
  const timeline = document.getElementById('st-timeline');
  timeline.innerHTML = '';
  for (let w = 1; w <= Math.min(maxWeeks, 12); w++) {
    const isOptimal = w === optimalWeek;
    const isCurrent = w === 1;
    const div = document.createElement('div');
    div.className = 'timeline-week' + (isCurrent ? ' current' : '') + (isOptimal ? ' optimal' : '');
    div.innerHTML = `<div class="wk-num">W${w}</div>${isOptimal ? '<div class="wk-star">★</div>' : ''}`;
    timeline.appendChild(div);
  }

  // Profit comparison
  const sellNow = currentPrice * qty;
  const sellLater = (data.expected_price_at_optimal || currentPrice * 1.08) * qty - (data.storage_cost_per_week || 30) * optimalWeek * qty;
  document.getElementById('st-sell-now').textContent = fmt(sellNow);
  document.getElementById('st-sell-later').textContent = fmt(sellLater);

  // Risk gauge
  const risk = Math.min((data.risk_score || 0.3) * 100, 100);
  const gaugeEl = document.getElementById('st-gauge-fill');
  const circumference = 188.5;
  const offset = circumference - (risk / 100) * circumference;
  gaugeEl.style.strokeDashoffset = offset;
  const riskColor = risk > 60 ? '#C62828' : risk > 35 ? '#FF8F00' : '#4CAF50';
  gaugeEl.setAttribute('stroke', riskColor);
  document.getElementById('st-risk-val').textContent = Math.round(risk) + '%';
  document.getElementById('st-risk-label').textContent = risk > 60 ? 'High Risk' : risk > 35 ? 'Medium Risk' : 'Low Risk';

  // Explanation
  document.getElementById('st-explanation').textContent = data.explanation || '';
  document.getElementById('st-hindi').textContent = data.local_message || '';
}

// ── Section 4: Alerts ─────────────────────────────────────────────────────
async function checkAlerts() {
  const crop = document.getElementById('al-crop').value;
  const mandi = document.getElementById('al-mandi').value || 'nashik';
  const price = parseFloat(document.getElementById('al-price').value);
  const state_val = document.getElementById('al-state').value;
  const month = parseInt(document.getElementById('al-month').value);

  if (!price) { showToast('Please enter current price', 'warning'); return; }

  setLoading('al-btn', true);
  hideEl('al-results');

  try {
    const [alertsData, distressData] = await Promise.all([
      apiGet('market-alerts', { commodity: crop, state: state_val }),
      apiPost('distress-alert', { commodity: crop, mandi, month, current_price: price })
    ]);
    renderAlerts(alertsData, distressData, crop, price);
    showEl('al-results');
    const count = (alertsData.alerts_list || []).length;
    document.getElementById('alert-count').textContent = count;
    document.getElementById('stat-alerts').textContent = count;
  } catch (e) {
    showToast('Failed: ' + e.message, 'error');
  }
  setLoading('al-btn', false);
}

function renderAlerts(alertsData, distressData, crop, price) {
  const alerts = alertsData.alerts_list || [];
  const cards = document.getElementById('al-cards');
  cards.innerHTML = '';

  // Urgent banner
  const urgentBanner = document.getElementById('al-urgent-banner');
  if (distressData.avoid_selling) {
    urgentBanner.classList.add('show');
  } else {
    urgentBanner.classList.remove('show');
  }

  // Alert cards
  if (alerts.length === 0) {
    cards.innerHTML = '<div class="alert-card ok"><div class="alert-icon">✅</div><div class="alert-body"><div class="alert-title">No Active Alerts</div><div class="alert-msg">Market conditions are stable for ' + crop + '.</div></div></div>';
  } else {
    alerts.forEach(a => {
      const sev = (a.severity || '').toLowerCase();
      const cls = sev === 'critical' ? 'distress' : sev === 'warning' ? 'caution' : 'info';
      const icons = { distress: '🚨', caution: '⚠️', info: 'ℹ️', ok: '✅' };
      cards.innerHTML += `
        <div class="alert-card ${cls}">
          <div class="alert-icon">${icons[cls] || 'ℹ️'}</div>
          <div class="alert-body">
            <div class="alert-title">${a.type || 'Alert'}</div>
            <div class="alert-msg">${a.message || ''}</div>
            ${a.action_recommended ? `<div class="alert-action"><span class="badge badge-saffron">${a.action_recommended}</span></div>` : ''}
          </div>
        </div>`;
    });
  }

  // MSP comparison bar
  const msp = MSP_2024_25[crop] || 0;
  const mspCompare = document.getElementById('al-msp-compare');
  if (msp > 0) {
    const maxVal = Math.max(price, msp) * 1.1;
    const priceW = (price / maxVal * 100).toFixed(1);
    const mspW = (msp / maxVal * 100).toFixed(1);
    mspCompare.innerHTML = `
      <div class="msp-bar-row">
        <div class="msp-bar-label">Your Price</div>
        <div class="msp-bar-outer"><div class="msp-bar-inner current" style="width:${priceW}%"></div></div>
        <div class="msp-bar-val" style="color:${price < msp ? 'var(--red-dark)' : 'var(--green-dark)'}">${fmt(price)}</div>
      </div>
      <div class="msp-bar-row">
        <div class="msp-bar-label">MSP</div>
        <div class="msp-bar-outer"><div class="msp-bar-inner msp" style="width:${mspW}%"></div></div>
        <div class="msp-bar-val text-green">${fmt(msp)}</div>
      </div>`;
  } else {
    mspCompare.innerHTML = '<div class="text-muted" style="font-size:0.85rem">No MSP data available for this crop.</div>';
  }

  // Hindi message
  document.getElementById('al-hindi').textContent = distressData.local_message || 'कोई विशेष चेतावनी नहीं।';
}

// ── Section 5: Mandi Comparison ────────────────────────────────────────────
async function compareMandis() {
  const crop = document.getElementById('mc-crop').value;
  const state_val = document.getElementById('mc-state').value;
  const district = document.getElementById('mc-district').value;
  const qty = parseFloat(document.getElementById('mc-qty').value);
  const transport = parseFloat(document.getElementById('mc-transport').value);

  if (!qty) { showToast('Please enter quantity', 'warning'); return; }

  setLoading('mc-btn', true);
  hideEl('mc-results');

  try {
    const data = await apiPost('mandi-comparison', {
      commodity: crop, state: state_val, district,
      quantity_quintals: qty, transport_cost_per_km: transport
    });
    renderMandiComparison(data);
    showEl('mc-results');
  } catch (e) {
    showToast('Failed: ' + e.message, 'error');
  }
  setLoading('mc-btn', false);
}

function renderMandiComparison(data) {
  const mandis = data.mandi_list || [];
  document.getElementById('mc-best-name').textContent = data.best_mandi || '—';
  const diff = data.price_difference_from_worst || 0;
  document.getElementById('mc-price-diff').textContent = `₹${Math.round(diff).toLocaleString('en-IN')} more than worst mandi`;

  const list = document.getElementById('mc-mandi-list');
  const rankClasses = ['r1', 'r2', 'r3', 'rn'];
  const rankCardClasses = ['rank-1', 'rank-2', 'rank-3', ''];
  list.innerHTML = mandis.map((m, i) => `
    <div class="mandi-card ${rankCardClasses[i] || ''} mb-8">
      <div class="rank-badge ${rankClasses[i] || 'rn'}">#${m.rank}</div>
      <div class="mandi-info">
        <div class="mandi-name">${m.mandi_name}</div>
        <div class="mandi-dist">📍 ${m.distance_km} km | Transport: ${fmt(m.transport_cost)}</div>
      </div>
      <div class="mandi-prices">
        <div class="mandi-net">${fmt(m.net_price)}</div>
        <div class="mandi-gross">Gross: ${fmt(m.current_price)}/q</div>
      </div>
    </div>`).join('');

  // Bar chart
  destroyChart('mandi-compare');
  const ctx = document.getElementById('chart-mandi-compare').getContext('2d');
  state.charts['mandi-compare'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: mandis.map(m => m.mandi_name.split(' ').slice(0, 2).join(' ')),
      datasets: [{
        label: 'Net Price (₹)',
        data: mandis.map(m => m.net_price),
        backgroundColor: mandis.map((m, i) => i === 0 ? '#1B5E20' : i === 1 ? '#4CAF50' : i === 2 ? '#FF8F00' : '#BDBDBD'),
        borderRadius: 6
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => fmt(ctx.raw) } } },
      scales: { y: { ticks: { callback: v => '₹' + (v/1000).toFixed(0) + 'k' } }, x: { grid: { display: false } } }
    }
  });
}

// ── Section 6: Crop Recommendation ────────────────────────────────────────
async function getCropRecommendation() {
  const N = parseFloat(document.getElementById('cr-n').value);
  const P = parseFloat(document.getElementById('cr-p').value);
  const K = parseFloat(document.getElementById('cr-k').value);
  const temp = parseFloat(document.getElementById('cr-temp').value);
  const hum = parseFloat(document.getElementById('cr-hum').value);
  const ph = parseFloat(document.getElementById('cr-ph').value);
  const rain = parseFloat(document.getElementById('cr-rain').value);
  const state_val = document.getElementById('cr-state').value;
  const season = document.getElementById('cr-season').value;
  const land = parseFloat(document.getElementById('cr-land').value) || 1;

  setLoading('cr-btn', true);
  hideEl('cr-results');

  try {
    const data = await apiPost('crop-recommendation', {
      N, P, K, temperature: temp, humidity: hum, ph, rainfall: rain,
      state: state_val, season, land_area_acres: land
    });
    renderCropRecommendation(Array.isArray(data) ? data : [data]);
    showEl('cr-results');
  } catch (e) {
    showToast('Failed: ' + e.message, 'error');
  }
  setLoading('cr-btn', false);
}

function renderCropRecommendation(crops) {
  const container = document.getElementById('cr-crop-cards');
  container.innerHTML = '';

  // Filter out any fruits that slipped through (client-side safety net)
  const FRUIT_EXCLUSIONS = new Set(['apple','mango','grapes','banana','watermelon',
    'muskmelon','pomegranate','papaya','coconut','orange']);
  const seasonal = crops.filter(c => !FRUIT_EXCLUSIONS.has((c.crop_name || '').toLowerCase()));

  seasonal.slice(0, 5).forEach((c, i) => {
    const emoji = CROP_EMOJIS[c.crop_name?.toLowerCase()] || '🌱';
    // confidence_score is now a composite suitability score (0-1)
    const conf = Math.round((c.confidence_score || 0) * 100);
    // Color the ring: green ≥60%, saffron 35-59%, red <35%
    const ringColor = conf >= 60 ? '#4CAF50' : conf >= 35 ? '#FF8F00' : '#C62828';
    const riskColors = { LOW: 'badge-green', MEDIUM: 'badge-saffron', HIGH: 'badge-red' };
    const riskColor = riskColors[c.risk_level] || 'badge-gray';
    const xaiItems = (c.shap_explanation || []).map(s => `<li>${s}</li>`).join('');
    const zoneBadge = c.zone_suitable ? '<span class="badge badge-green">✅ Zone Match</span>' : '';
    const mspBadge  = c.msp_protection ? `<span class="badge badge-blue">MSP ₹${(c.msp_value||0).toLocaleString('en-IN')}</span>` : '';

    container.innerHTML += `
      <div class="crop-card ${i === 0 ? 'rank-1' : ''}">
        <div class="crop-emoji">${emoji}</div>
        <div class="crop-name">${c.crop_name}</div>
        <div class="flex-center gap-8 mt-8">
          <div class="circle-progress">
            <svg width="70" height="70" viewBox="0 0 70 70">
              <circle class="track" cx="35" cy="35" r="28" />
              <circle class="fill" cx="35" cy="35" r="28"
                stroke="${ringColor}"
                stroke-dasharray="${2 * Math.PI * 28}"
                stroke-dashoffset="${2 * Math.PI * 28 * (1 - conf / 100)}" />
            </svg>
            <div class="label">${conf}%</div>
          </div>
          <div>
            <div style="font-size:0.7rem;color:var(--text-secondary);margin-bottom:2px">Suitability</div>
            <div class="crop-profit">₹${Math.round(c.expected_profit_per_acre || 0).toLocaleString('en-IN')}/acre</div>
            <div class="flex-center gap-8 mt-4" style="flex-wrap:wrap">
              <span class="badge ${riskColor}">${c.risk_level || 'LOW'} Risk</span>
              ${mspBadge}${zoneBadge}
            </div>
          </div>
        </div>
        <button class="xai-toggle" onclick="this.nextElementSibling.classList.toggle('open')">▼ Why this crop?</button>
        <div class="crop-xai">
          <strong>Expected harvest price:</strong> ${fmt(c.expected_price_at_harvest)}<br/>
          ${c.key_mandis_mh && c.key_mandis_mh.length ? `<strong>Key mandis:</strong> ${c.key_mandis_mh.slice(0,3).map(m=>m.charAt(0).toUpperCase()+m.slice(1)).join(', ')}<br/>` : ''}
          <strong>Key factors:</strong><ul style="margin-top:4px;padding-left:16px">${xaiItems}</ul>
        </div>
      </div>`;
  });

  if (seasonal.length === 0) {
    container.innerHTML = '<div class="alert-card info" style="display:flex"><div class="alert-icon">ℹ️</div><div class="alert-body">No seasonal crops matched your soil profile. Try adjusting N/P/K values.</div></div>';
  }

  // Ranking chart — use filtered seasonal array
  destroyChart('crop-ranking');
  const ctx = document.getElementById('chart-crop-ranking').getContext('2d');
  const chartCrops = seasonal.slice(0, 5);
  state.charts['crop-ranking'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: chartCrops.map(c => c.crop_name),
      datasets: [{
        label: 'Expected Profit/Acre (₹)',
        data: chartCrops.map(c => c.expected_profit_per_acre || 0),
        backgroundColor: ['#1B5E20','#2E7D32','#4CAF50','#FF8F00','#BDBDBD'],
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => fmt(ctx.raw) } } },
      scales: { x: { ticks: { callback: v => '₹' + (v/1000).toFixed(0) + 'k' } }, y: { grid: { display: false } } }
    }
  });
}

// ── Section 7: Storage Analysis ────────────────────────────────────────────
async function analyzeStorage() {
  const crop = document.getElementById('sa-crop').value;
  const price = parseFloat(document.getElementById('sa-price').value);
  const qty = parseFloat(document.getElementById('sa-qty').value);
  const storage = parseFloat(document.getElementById('sa-storage').value);
  const maxWeeks = parseInt(document.getElementById('sa-max-weeks').value);
  const isPerishable = document.getElementById('sa-perishable').checked;
  const shelfLife = parseInt(document.getElementById('sa-shelf').value) || 14;

  if (!price || !qty) { showToast('Please fill required fields', 'warning'); return; }

  setLoading('sa-btn', true);
  hideEl('sa-results');

  try {
    const data = await apiPost('storage-analysis', {
      commodity: crop, current_price: price, quantity_quintals: qty,
      storage_cost_per_week: storage, max_weeks: maxWeeks,
      is_perishable: isPerishable, shelf_life_days: shelfLife
    });
    renderStorageAnalysis(data, price, qty, storage, maxWeeks);
    showEl('sa-results');
  } catch (e) {
    showToast('Failed: ' + e.message, 'error');
  }
  setLoading('sa-btn', false);
}

function renderStorageAnalysis(data, currentPrice, qty, storageCost, maxWeeks) {
  const weeks = data.recommended_hold_weeks || 0;
  document.getElementById('sa-weeks-big').textContent = weeks;

  const urgency = data.urgency || 'CAN_WAIT';
  const urgBadge = document.getElementById('sa-urgency-badge');
  if (urgency === 'SELL_IMMEDIATELY') {
    urgBadge.className = 'badge badge-red mt-8'; urgBadge.textContent = '🚨 SELL IMMEDIATELY';
  } else if (urgency === 'HOLD_RECOMMENDED') {
    urgBadge.className = 'badge badge-green mt-8'; urgBadge.textContent = '✅ HOLD RECOMMENDED';
  } else {
    urgBadge.className = 'badge badge-saffron mt-8'; urgBadge.textContent = '⏳ CAN WAIT';
  }

  document.getElementById('sa-cost').textContent = fmt(data.storage_cost_total);
  document.getElementById('sa-gain').textContent = fmt(data.expected_price_gain);
  const net = data.net_benefit || 0;
  const netEl = document.getElementById('sa-net');
  netEl.textContent = fmt(net);
  netEl.style.color = net >= 0 ? 'var(--green-dark)' : 'var(--red-dark)';

  // Perishability warning
  if (data.perishability_warning) {
    showEl('sa-perish-warning');
    document.getElementById('sa-perish-msg').textContent = data.perishability_warning;
  } else {
    hideEl('sa-perish-warning');
  }

  // Break-even chart
  const wLabels = Array.from({ length: maxWeeks }, (_, i) => `W${i + 1}`);
  const costs = wLabels.map((_, i) => storageCost * (i + 1) * qty);
  const gains = wLabels.map((_, i) => currentPrice * 0.005 * (i + 1) * qty);

  destroyChart('storage-breakeven');
  const ctx = document.getElementById('chart-storage-breakeven').getContext('2d');
  state.charts['storage-breakeven'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: wLabels,
      datasets: [
        { label: 'Cumulative Cost', data: costs, borderColor: '#C62828', backgroundColor: 'rgba(198,40,40,0.1)', borderWidth: 2, tension: 0.3, fill: true },
        { label: 'Cumulative Gain', data: gains, borderColor: '#1B5E20', backgroundColor: 'rgba(27,94,32,0.1)', borderWidth: 2, tension: 0.3, fill: true }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'top', labels: { font: { size: 11 } } }, tooltip: { callbacks: { label: ctx => fmt(ctx.raw) } } },
      scales: { y: { ticks: { callback: v => '₹' + (v/1000).toFixed(0) + 'k' } }, x: { grid: { display: false } } }
    }
  });
}

// ── Section 8: Weather Impact ──────────────────────────────────────────────
async function checkWeatherImpact() {
  const crop = document.getElementById('wi-crop').value;
  const state_val = document.getElementById('wi-state').value;
  const rain = parseFloat(document.getElementById('wi-rain').value);
  const temp = parseFloat(document.getElementById('wi-temp').value);
  const monsoon = document.getElementById('wi-monsoon').checked;

  setLoading('wi-btn', true);
  hideEl('wi-results');

  try {
    const data = await apiPost('weather-impact', {
      commodity: crop, state: state_val,
      rainfall_mm: rain, temperature_celsius: temp,
      is_monsoon_season: monsoon
    });
    renderWeatherImpact(data);
    showEl('wi-results');
  } catch (e) {
    showToast('Failed: ' + e.message, 'error');
  }
  setLoading('wi-btn', false);
}

function renderWeatherImpact(data) {
  const impact = data.price_impact_pct || 0;
  const impactEl = document.getElementById('wi-impact');
  impactEl.textContent = pct(impact);
  impactEl.style.color = impact >= 0 ? 'var(--green-dark)' : 'var(--red-dark)';

  const shock = Math.round((data.shock_probability || 0) * 100);
  const shockBar = document.getElementById('wi-shock-bar');
  shockBar.style.width = shock + '%';
  shockBar.textContent = shock + '%';
  shockBar.className = 'arrival-bar-fill ' + (shock > 60 ? 'very_high' : shock > 40 ? 'high' : shock > 20 ? 'moderate' : 'low');
  document.getElementById('wi-shock-val').textContent = `Shock probability: ${shock}%`;

  document.getElementById('wi-window').textContent = data.safe_harvest_window || '—';

  const alertCard = document.getElementById('wi-alert-card');
  const alertMsg = data.alert || 'Normal conditions.';
  const isHigh = shock > 40;
  alertCard.className = 'alert-card ' + (isHigh ? 'distress' : 'ok');
  document.getElementById('wi-alert-icon').textContent = isHigh ? '⚠️' : '✅';
  document.getElementById('wi-alert-title').textContent = isHigh ? 'Weather Warning' : 'Normal Conditions';
  document.getElementById('wi-alert-msg').textContent = alertMsg;

  document.getElementById('wi-hindi').textContent = data.local_message || '';
}

// ── Section 9: Profit Dashboard ────────────────────────────────────────────
async function getProfitDashboard() {
  const crop = document.getElementById('pd-crop').value;
  const mandi = document.getElementById('pd-mandi').value || 'nashik';
  const price = parseFloat(document.getElementById('pd-price').value);
  const qty = parseFloat(document.getElementById('pd-qty').value);
  const weeks = parseInt(document.getElementById('pd-weeks').value);
  const storage = parseFloat(document.getElementById('pd-storage').value);

  if (!price || !qty) { showToast('Please fill required fields', 'warning'); return; }

  setLoading('pd-btn', true);
  hideEl('pd-results');

  try {
    const data = await apiPost('profit-dashboard', {
      commodity: crop, mandi, current_price: price,
      quantity_quintals: qty, weeks_to_wait: weeks,
      storage_cost_per_week: storage
    });
    renderProfitDashboard(data);
    showEl('pd-results');
  } catch (e) {
    showToast('Failed: ' + e.message, 'error');
  }
  setLoading('pd-btn', false);
}

function renderProfitDashboard(data) {
  document.getElementById('pd-sell-now').textContent = fmt(data.sell_now_income);
  document.getElementById('pd-sell-later').textContent = fmt(data.sell_later_income);

  const add = data.additional_income || 0;
  const addEl = document.getElementById('pd-additional');
  addEl.textContent = (add >= 0 ? '+' : '') + fmt(add);
  addEl.style.color = add >= 0 ? 'var(--green-dark)' : 'var(--red-dark)';

  const impBadge = document.getElementById('pd-improvement');
  const imp = data.improvement_pct || 0;
  impBadge.className = 'badge mt-8 ' + (imp >= 0 ? 'badge-green' : 'badge-red');
  impBadge.textContent = pct(imp) + ' improvement';

  document.getElementById('pd-recommendation').textContent = data.recommendation || '';
  document.getElementById('pd-breakeven').textContent = data.breakeven_weeks || '—';

  // Bar chart
  destroyChart('profit-compare');
  const ctx = document.getElementById('chart-profit-compare').getContext('2d');
  state.charts['profit-compare'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Sell Now', 'Sell Later (Net)'],
      datasets: [{
        data: [data.sell_now_income, data.sell_later_income],
        backgroundColor: ['#C62828', '#1B5E20'],
        borderRadius: 8
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => fmt(ctx.raw) } } },
      scales: { y: { ticks: { callback: v => '₹' + (v/1000).toFixed(0) + 'k' } }, x: { grid: { display: false } } }
    }
  });
}

// ── Section 10: Arrival Forecast ───────────────────────────────────────────
async function getArrivalForecast() {
  const crop = document.getElementById('af-crop').value;
  const month = parseInt(document.getElementById('af-month').value);
  const year = parseInt(document.getElementById('af-year').value);

  setLoading('af-btn', true);
  hideEl('af-results');

  try {
    const data = await apiPost('arrival-forecast', { commodity: crop, month, year });
    renderArrivalForecast(data, month);
    showEl('af-results');
  } catch (e) {
    showToast('Failed: ' + e.message, 'error');
  }
  setLoading('af-btn', false);
}

function renderArrivalForecast(data, currentMonth) {
  const idx = data.expected_arrival_index || 0;
  const level = (data.arrival_level || 'LOW').toLowerCase().replace('_', '_');
  const pct_val = Math.round(idx * 100);

  const bar = document.getElementById('af-bar');
  bar.style.width = pct_val + '%';
  bar.textContent = data.arrival_level || 'LOW';
  bar.className = 'arrival-bar-fill ' + level;

  const levelBadge = document.getElementById('af-level-badge');
  const levelColors = { low: 'badge-green', moderate: 'badge-saffron', high: 'badge-saffron', very_high: 'badge-red' };
  levelBadge.className = 'badge ' + (levelColors[level] || 'badge-gray');
  levelBadge.textContent = data.arrival_level || '—';

  const impactBadge = document.getElementById('af-impact-badge');
  const impact = data.price_impact || 'NEUTRAL';
  const impColors = { POSITIVE: 'badge-green', NEUTRAL: 'badge-gray', NEGATIVE: 'badge-red' };
  impactBadge.className = 'badge ' + (impColors[impact] || 'badge-gray');
  impactBadge.textContent = 'Price Impact: ' + impact;

  // Harvest calendar
  const peakMonths = data.harvest_peak_months || [];
  const strip = document.getElementById('af-harvest-strip');
  strip.innerHTML = MONTH_NAMES.map((name, i) => {
    const m = i + 1;
    const isPeak = peakMonths.includes(m);
    const isCurrent = m === currentMonth;
    return `<div class="harvest-month ${isPeak ? 'peak' : ''}" style="${isCurrent ? 'border:2px solid var(--green-dark)' : ''}">
      <div class="hm-num">${m}</div>
      <div>${name}</div>
    </div>`;
  }).join('');

  document.getElementById('af-explanation').textContent = data.explanation || '';
}

// ── Section 11: MSP Check ──────────────────────────────────────────────────
let mspDebounceTimer = null;

function debouncedMSPCheck() {
  clearTimeout(mspDebounceTimer);
  mspDebounceTimer = setTimeout(runMSPCheck, 300);
}

async function runMSPCheck() {
  const crop = document.getElementById('msp-crop').value;
  const price = parseFloat(document.getElementById('msp-price').value);

  if (!price || isNaN(price)) {
    hideEl('msp-below-alert'); hideEl('msp-above-alert');
    return;
  }

  try {
    const data = await apiGet('msp-check', { commodity: crop, current_price: price });
    renderMSPCheck(data, crop, price);
  } catch {
    // Fallback to local MSP data
    const msp = MSP_2024_25[crop] || 0;
    renderMSPCheck({
      msp_value: msp,
      price_vs_msp_pct: msp > 0 ? ((price - msp) / msp * 100) : 0,
      is_below_msp: msp > 0 && price < msp,
      alert: msp > 0 && price < msp ? `Price below MSP of ₹${msp}` : 'Price above MSP',
      local_message: msp > 0 && price < msp ? `कीमत MSP ₹${msp} से कम है।` : 'कीमत MSP से ऊपर है।',
      advice: msp > 0 && price < msp ? 'Seek government procurement centers.' : 'Sell at current market price.'
    }, crop, price);
  }
}

function renderMSPCheck(data, crop, price) {
  const msp = data.msp_value || 0;
  const isBelow = data.is_below_msp;

  if (isBelow) {
    showEl('msp-below-alert'); hideEl('msp-above-alert');
  } else {
    hideEl('msp-below-alert'); showEl('msp-above-alert');
    document.getElementById('msp-above-msg').textContent =
      `Your price ${fmt(price)} is ${pct(data.price_vs_msp_pct)} above MSP of ${fmt(msp)}.`;
  }

  // MSP bar comparison
  const maxVal = Math.max(price, msp) * 1.1;
  const priceW = msp > 0 ? (price / maxVal * 100).toFixed(1) : 50;
  const mspW = msp > 0 ? (msp / maxVal * 100).toFixed(1) : 50;
  document.getElementById('msp-bar-compare').innerHTML = `
    <div class="msp-bar-row">
      <div class="msp-bar-label">Your Price</div>
      <div class="msp-bar-outer"><div class="msp-bar-inner current" style="width:${priceW}%"></div></div>
      <div class="msp-bar-val" style="color:${isBelow ? 'var(--red-dark)' : 'var(--green-dark)'}">${fmt(price)}</div>
    </div>
    <div class="msp-bar-row">
      <div class="msp-bar-label">MSP 2024-25</div>
      <div class="msp-bar-outer"><div class="msp-bar-inner msp" style="width:${mspW}%"></div></div>
      <div class="msp-bar-val text-green">${fmt(msp)}</div>
    </div>`;

  document.getElementById('msp-advice').textContent = data.advice || '';
  document.getElementById('msp-hindi').textContent = data.local_message || '';
}

// ══════════════════════════════════════════════════════════════════
// ── LOCATION & GPS UTILITIES ──────────────────────────────────────
// ══════════════════════════════════════════════════════════════════

// Shared location state per prefix
const locationState = {};

/**
 * Detect GPS location for a given section prefix (nm, cr, wi)
 * Updates hidden lat/lon inputs and the location pill UI
 */
function detectLocation(prefix) {
  const pill   = document.getElementById(`${prefix}-location-pill`);
  const text   = document.getElementById(`${prefix}-loc-text`);
  const btn    = document.getElementById(`${prefix}-loc-btn`);
  const latEl  = document.getElementById(`${prefix}-lat`);
  const lonEl  = document.getElementById(`${prefix}-lon`);

  if (!navigator.geolocation) {
    pill.className = 'location-pill error mb-16';
    text.textContent = 'Geolocation not supported by your browser';
    return;
  }

  text.textContent = 'Detecting location…';
  btn.disabled = true;
  btn.textContent = '⏳ Detecting…';

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = pos.coords.latitude.toFixed(5);
      const lon = pos.coords.longitude.toFixed(5);
      latEl.value = lat;
      lonEl.value = lon;
      locationState[prefix] = { lat: parseFloat(lat), lon: parseFloat(lon) };

      // Reverse geocode using nominatim (free, no key)
      let placeName = `${lat}°N, ${lon}°E`;
      try {
        const r = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
          { headers: { 'Accept-Language': 'en' } }
        );
        const d = await r.json();
        const addr = d.address || {};
        placeName = [addr.village || addr.town || addr.city, addr.state_district || addr.county, addr.state]
          .filter(Boolean).join(', ');
      } catch { /* use coords */ }

      pill.className = 'location-pill located mb-16';
      text.textContent = `📍 ${placeName}`;
      btn.disabled = false;
      btn.textContent = '🔄 Update';

      // Section-specific auto-actions after location detected
      if (prefix === 'cr') {
        autoFetchSoilWeather(lat, lon);
      } else if (prefix === 'wi') {
        autoFetchWeather(lat, lon);
      }
    },
    (err) => {
      pill.className = 'location-pill error mb-16';
      const msgs = {
        1: 'Location permission denied. Please allow location access.',
        2: 'Location unavailable. Check GPS/network.',
        3: 'Location request timed out.'
      };
      text.textContent = msgs[err.code] || 'Location error';
      btn.disabled = false;
      btn.textContent = '📡 Retry';
    },
    { timeout: 10000, enableHighAccuracy: true }
  );
}

// ── Auto-fetch soil + weather for Crop Recommendation ─────────────────────
async function autoFetchSoilWeather(lat, lon) {
  const grid = document.getElementById('cr-auto-grid');
  // Show loading skeletons
  grid.innerHTML = Array(6).fill('<div class="auto-data-item skeleton" style="height:52px"></div>').join('');

  try {
    const data = await apiGet('location-data', { lat, lon });
    renderAutoDataGrid(data);
    // Store for use in recommendation
    locationState.cr_soil = data;
    showToast('Soil & weather data fetched from your location!', 'success');
  } catch (e) {
    grid.innerHTML = `<div style="grid-column:1/-1;color:var(--red-dark);font-size:0.82rem">Failed to fetch location data: ${e.message}</div>`;
  }
}

function renderAutoDataGrid(data) {
  const grid = document.getElementById('cr-auto-grid');
  const items = [
    { icon: '🌿', label: 'Nitrogen (N)', value: data.N },
    { icon: '🔴', label: 'Phosphorus (P)', value: data.P },
    { icon: '🟡', label: 'Potassium (K)', value: data.K },
    { icon: '🌡️', label: 'Temperature', value: `${data.temperature}°C` },
    { icon: '💧', label: 'Humidity', value: `${data.humidity}%` },
    { icon: '🌧️', label: 'Rainfall', value: `${data.rainfall}mm` },
    { icon: '⚗️', label: 'Soil pH', value: data.ph },
    { icon: '🗺️', label: 'Soil Zone', value: (data.zone || 'central').replace('-', ' ') },
    { icon: '📡', label: 'Source', value: data.source === 'open-meteo+zone' ? 'Live' : 'Estimated' }
  ];
  grid.innerHTML = items.map(it => `
    <div class="auto-data-item">
      <div class="adi-icon">${it.icon}</div>
      <div class="adi-label">${it.label}</div>
      <div class="adi-value">${it.value}</div>
    </div>`).join('');
}

// ── Auto-fetch weather for Weather Impact section ──────────────────────────
async function autoFetchWeather(lat, lon) {
  try {
    const data = await apiGet('location-data', { lat, lon });
    // Update sliders
    const rainSlider = document.getElementById('wi-rain');
    const tempSlider = document.getElementById('wi-temp');
    if (rainSlider) {
      rainSlider.value = Math.min(data.rainfall, 300);
      document.getElementById('wi-rain-val').textContent = Math.min(data.rainfall, 300);
    }
    if (tempSlider) {
      tempSlider.value = Math.min(data.temperature, 48);
      document.getElementById('wi-temp-val').textContent = Math.min(data.temperature, 48);
    }
    // Auto-detect monsoon (June–September)
    const month = new Date().getMonth() + 1;
    document.getElementById('wi-monsoon').checked = [6,7,8,9].includes(month);
    showToast(`Live weather fetched: ${data.temperature}°C, ${data.rainfall}mm rainfall`, 'success');
  } catch (e) {
    showToast('Could not fetch live weather: ' + e.message, 'warning');
  }
}

// ── Season selector helper ─────────────────────────────────────────────────
function selectSeason(season) {
  document.getElementById('season-kharif').style.borderColor = season === 'kharif' ? 'var(--green-dark)' : '';
  document.getElementById('season-rabi').style.borderColor   = season === 'rabi'   ? 'var(--green-dark)' : '';
}

// ══════════════════════════════════════════════════════════════════
// ── SECTION 5 (NEW): NEAREST MANDI FINDER ────────────────────────
// ══════════════════════════════════════════════════════════════════
async function getNearestMandis() {
  const lat = parseFloat(document.getElementById('nm-lat').value);
  const lon = parseFloat(document.getElementById('nm-lon').value);

  if (!lat || !lon || isNaN(lat) || isNaN(lon)) {
    showToast('Please detect your location first using "📡 Detect My Location"', 'warning');
    return;
  }

  const crop    = document.getElementById('nm-crop').value;
  const qty     = parseFloat(document.getElementById('nm-qty').value) || 50;
  const vehicle = document.getElementById('nm-vehicle').value;

  setLoading('nm-btn', true);
  hideEl('nm-results');

  try {
    const data = await apiPost('nearest-mandis', {
      commodity: crop, lat, lon,
      quantity_quintals: qty, vehicle_type: vehicle
    });
    renderNearestMandis(data);
    showEl('nm-results');
  } catch (e) {
    showToast('Failed to find mandis: ' + e.message, 'error');
  }
  setLoading('nm-btn', false);
}

function renderNearestMandis(data) {
  const mandis = data.top_mandis || [];
  if (!mandis.length) return;

  const best = mandis[0];
  document.getElementById('nm-best-name').textContent = best.mandi_name;
  document.getElementById('nm-best-sub').textContent  =
    `${best.distance_km} km away • ${best.state} • ${best.mandi_charges_pct}% mandi charges`;
  document.getElementById('nm-best-net').textContent  = fmt(best.net_revenue);

  // Mandi cards
  const container = document.getElementById('nm-mandi-cards');
  const rankClass = ['rank-1','rank-2','rank-3'];
  const rankBadge = ['r1','r2','r3'];
  const recBadge  = [
    '<span class="nm-rec-badge best">🏆 BEST CHOICE</span>',
    '<span class="nm-rec-badge good">✅ GOOD OPTION</span>',
    '<span class="nm-rec-badge alt">🔄 ALTERNATIVE</span>'
  ];

  container.innerHTML = mandis.map((m, i) => {
    const exp = m.expenses || {};
    const xai = m.xai_factors || [];
    const xaiId = `nm-xai-${i}`;

    const xaiRows = xai.map(f => `
      <div class="xai-factor-row">
        <div class="xai-factor-icon">${f.direction === 'cost' ? '💸' : f.direction === 'revenue' ? '💰' : 'ℹ️'}</div>
        <div class="xai-factor-body">
          <div class="xai-factor-name">${f.factor}</div>
          <div class="xai-factor-reason">${f.reason}</div>
        </div>
        <div class="xai-factor-impact ${f.direction}">${f.impact}</div>
      </div>`).join('');

    return `
    <div class="nm-card ${rankClass[i] || ''}">
      <div class="nm-card-header">
        <div class="nm-rank-badge ${rankBadge[i] || 'r3'}">#${m.rank}</div>
        <div>
          <div class="nm-mandi-name">${m.mandi_name}</div>
          <div class="nm-distance">📍 ${m.distance_km} km • ${m.state}</div>
        </div>
        ${recBadge[i] || ''}
      </div>
      <div class="nm-card-body">
        <!-- Key numbers row -->
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px">
          <div style="text-align:center;background:var(--green-pale);border-radius:8px;padding:8px">
            <div style="font-size:0.68rem;color:var(--text-secondary);text-transform:uppercase">Market Price</div>
            <div style="font-family:'Poppins',sans-serif;font-weight:800;color:var(--green-dark)">${fmt(m.market_price)}/q</div>
          </div>
          <div style="text-align:center;background:var(--red-light);border-radius:8px;padding:8px">
            <div style="font-size:0.68rem;color:var(--text-secondary);text-transform:uppercase">Total Expenses</div>
            <div style="font-family:'Poppins',sans-serif;font-weight:800;color:var(--red-dark)">${fmt(exp.total_expenses)}</div>
          </div>
          <div style="text-align:center;background:var(--saffron-light);border-radius:8px;padding:8px">
            <div style="font-size:0.68rem;color:var(--text-secondary);text-transform:uppercase">Net Revenue</div>
            <div style="font-family:'Poppins',sans-serif;font-weight:800;color:var(--saffron-dark)">${fmt(m.net_revenue)}</div>
          </div>
        </div>

        <!-- Arrival quantity -->
        <div class="mb-8">
          <span class="arrival-qty-badge">📦 Est. Arrival: ~${m.arrival_quantity_estimate} quintals sold on day 1</span>
        </div>

        <!-- Expense breakdown table -->
        <table class="expense-table">
          <tr class="revenue-row"><td>💰 Gross Revenue (${m.quantity_quintals}q × ${fmt(m.market_price)}/q)</td><td>+${fmt(m.gross_revenue)}</td></tr>
          <tr class="cost-row"><td>🚗 Travel Cost (${m.distance_km}km)</td><td>-${fmt(exp.travel_cost)}</td></tr>
          <tr class="cost-row"><td>🏪 Mandi Commission (${m.mandi_charges_pct}%)</td><td>-${fmt(exp.mandi_charges)}</td></tr>
          <tr class="cost-row"><td>📦 Loading & Unloading</td><td>-${fmt(exp.loading_cost)}</td></tr>
          <tr class="cost-row"><td>⚖️ Weighing Charges</td><td>-${fmt(exp.weighing_cost)}</td></tr>
          <tr class="net-row"><td><strong>🎯 Net Revenue</strong></td><td><strong>${fmt(m.net_revenue)}</strong></td></tr>
        </table>

        <!-- XAI toggle -->
        <button class="nm-xai-toggle" onclick="document.getElementById('${xaiId}').classList.toggle('open');this.textContent=document.getElementById('${xaiId}').classList.contains('open')?'▲ Hide AI Explanation':'▼ Why this estimate? (AI Explanation)'">
          ▼ Why this estimate? (AI Explanation)
        </button>
        <div class="nm-xai-panel" id="${xaiId}">
          <div class="xai-factors">${xaiRows}</div>
        </div>

        <!-- Hindi message -->
        <div class="nm-hindi">${m.local_message || ''}</div>
      </div>
    </div>`;
  }).join('');

  // Net revenue comparison chart
  destroyChart('nm-compare');
  const ctx = document.getElementById('chart-nm-compare').getContext('2d');
  state.charts['nm-compare'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: mandis.map(m => m.mandi_name.split(' ').slice(0,2).join(' ')),
      datasets: [
        {
          label: 'Gross Revenue',
          data: mandis.map(m => m.gross_revenue),
          backgroundColor: 'rgba(76,175,80,0.3)',
          borderColor: '#4CAF50', borderWidth: 2, borderRadius: 4
        },
        {
          label: 'Total Expenses',
          data: mandis.map(m => m.expenses.total_expenses),
          backgroundColor: 'rgba(198,40,40,0.3)',
          borderColor: '#C62828', borderWidth: 2, borderRadius: 4
        },
        {
          label: 'Net Revenue',
          data: mandis.map(m => m.net_revenue),
          backgroundColor: mandis.map((_, i) => i === 0 ? '#1B5E20' : i === 1 ? '#4CAF50' : '#FF8F00'),
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top', labels: { font: { size: 11 } } },
        tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${fmt(ctx.raw)}` } }
      },
      scales: {
        y: { ticks: { callback: v => '₹' + (v/1000).toFixed(0) + 'k' } },
        x: { grid: { display: false } }
      }
    }
  });
}

// ══════════════════════════════════════════════════════════════════
// ── SECTION 6 (NEW): SMART CROP RECOMMENDATION ───────────────────
// ══════════════════════════════════════════════════════════════════
async function getSmartCropRec() {
  const lat = parseFloat(document.getElementById('cr-lat').value);
  const lon = parseFloat(document.getElementById('cr-lon').value);
  const land = parseFloat(document.getElementById('cr-land').value) || 2;
  const season = document.querySelector('input[name="cr-season-radio"]:checked')?.value || 'kharif';
  const experience = document.getElementById('cr-experience').value;

  // Get soil/weather — from cache or fetch fresh
  let soilData = locationState.cr_soil;

  if (!soilData) {
    if (!lat || !lon || isNaN(lat)) {
      showToast('Please detect your location first!', 'warning');
      return;
    }
    setLoading('cr-btn', true);
    try {
      soilData = await apiGet('location-data', { lat, lon });
      locationState.cr_soil = soilData;
      renderAutoDataGrid(soilData);
    } catch (e) {
      showToast('Could not fetch location data: ' + e.message, 'error');
      setLoading('cr-btn', false);
      return;
    }
  }

  setLoading('cr-btn', true);
  hideEl('cr-results');

  try {
    const data = await apiPost('crop-recommendation', {
      N: soilData.N, P: soilData.P, K: soilData.K,
      temperature: soilData.temperature,
      humidity: soilData.humidity,
      ph: soilData.ph,
      rainfall: soilData.rainfall,
      state: soilData.zone || 'maharashtra',
      season, land_area_acres: land
    });

    // Render context card
    renderContextCard(soilData, season, land, experience);
    renderCropRecommendation(Array.isArray(data) ? data : [data]);
    showEl('cr-results');
  } catch (e) {
    showToast('Recommendation failed: ' + e.message, 'error');
  }
  setLoading('cr-btn', false);
}

function renderContextCard(soilData, season, land, experience) {
  const grid = document.getElementById('cr-context-grid');
  if (!grid) return;
  const items = [
    { icon: '🌿', label: 'N', value: soilData.N },
    { icon: '🔴', label: 'P', value: soilData.P },
    { icon: '🟡', label: 'K', value: soilData.K },
    { icon: '🌡️', label: 'Temp', value: `${soilData.temperature}°C` },
    { icon: '💧', label: 'Humidity', value: `${soilData.humidity}%` },
    { icon: '⚗️', label: 'pH', value: soilData.ph },
    { icon: '🌧️', label: 'Rainfall', value: `${soilData.rainfall}mm` },
    { icon: '🌾', label: 'Season', value: season.charAt(0).toUpperCase() + season.slice(1) },
    { icon: '📐', label: 'Land', value: `${land} acres` }
  ];
  grid.innerHTML = items.map(it => `
    <div class="auto-data-item">
      <div class="adi-icon">${it.icon}</div>
      <div class="adi-label">${it.label}</div>
      <div class="adi-value">${it.value}</div>
    </div>`).join('');
}

// ── Navigation Event Listeners ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Sidebar nav
  document.querySelectorAll('.nav-item[data-section]').forEach(item => {
    item.addEventListener('click', () => navigateTo(item.dataset.section));
  });

  // Mobile tab bar
  document.querySelectorAll('.mobile-tab[data-section]').forEach(tab => {
    tab.addEventListener('click', () => navigateTo(tab.dataset.section));
  });

  // Inner tab switching for combined sections (Task 3)
  document.querySelectorAll('.inner-tab').forEach(tab => {
    tab.addEventListener('click', function() {
      const parent = this.closest('.section');
      parent.querySelectorAll('.inner-tab').forEach(t => t.classList.remove('active'));
      parent.querySelectorAll('.inner-panel').forEach(p => p.classList.remove('active'));
      this.classList.add('active');
      const target = parent.querySelector(`#inner-${this.dataset.inner}`);
      if (target) target.classList.add('active');
    });
  });

  // Logout button (Task 1d)
  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    try { await fetch('/api/logout', { method: 'POST', credentials: 'include' }); } catch {}
    window.location.href = 'landing.html';
  });

  // Hash routing
  const hash = window.location.hash.replace('#', '');
  if (hash) navigateTo(hash);

  // Init
  initDashboard();
  checkStatus();
  applyTranslations();

  // Auto-refresh status every 30s
  setInterval(checkStatus, 30000);
});


// ══════════════════════════════════════════════════════════════════
// TASK 2 & 6 — Dashboard Panel Functions
// ══════════════════════════════════════════════════════════════════

// ── Panel A + B: Price Ticker & Hero Card ─────────────────────────
function fetchHeroPriceCard() {
  fetch('/api/crop-prices-summary', { credentials: 'include' })
    .then(r => r.json())
    .then(data => {
      const onion = data.crops.find(c => c.crop === 'Onion') || data.crops[0];
      if (!onion) return;

      const priceEl = document.getElementById('hero-current-price');
      const cropEl  = document.getElementById('hero-crop');
      const badgeEl = document.getElementById('hero-badges');
      if (priceEl) priceEl.textContent = `₹${onion.price.toLocaleString('en-IN')}`;
      if (cropEl)  cropEl.textContent  = `🧅 ${onion.crop}`;

      if (badgeEl) {
        const mspVal = MSP_2024_25['onion'] || 800;
        const mspBadge = onion.price >= mspVal
          ? `<span class="badge badge-green">✅ Above MSP</span>`
          : `<span class="badge badge-red">⚠️ Below MSP</span>`;
        const chgBadge = parseFloat(onion.changePct) >= 0
          ? `<span class="badge badge-green">▲ ${onion.changePct}% vs last period</span>`
          : `<span class="badge badge-red">▼ ${Math.abs(onion.changePct)}% vs last period</span>`;
        badgeEl.innerHTML = mspBadge + chgBadge;
      }

      renderPriceTicker(data.crops);
    })
    .catch(() => {
      const priceEl = document.getElementById('hero-current-price');
      if (priceEl) priceEl.textContent = '₹1,800';
    });
}

function renderPriceTicker(crops) {
  const ticker = document.getElementById('price-ticker');
  if (!ticker || !crops) return;
  const items = crops.map(c => {
    const dir   = parseFloat(c.changePct) >= 0 ? 'up' : 'down';
    const arrow = parseFloat(c.changePct) >= 0 ? '▲' : '▼';
    return `<span class="ticker-item">${c.crop} <strong>₹${c.price.toLocaleString('en-IN')}</strong> <span class="${dir}">${arrow} ${Math.abs(c.changePct)}%</span></span>`;
  }).join('');
  // Duplicate for seamless infinite scroll
  ticker.innerHTML = items + items;
}

// ── Panel C: Weather Intelligence ─────────────────────────────────
async function fetchDashboardWeather() {
  const lat = MH_DEFAULTS.defaultLat;
  const lon = MH_DEFAULTS.defaultLon;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&timezone=Asia%2FKolkata`;
  try {
    const res  = await fetch(url);
    const data = await res.json();
    const c    = data.current;
    const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setEl('wx-temp',  (c.temperature_2m  ?? '—') + '°C');
    setEl('wx-humid', (c.relative_humidity_2m ?? '—') + '%');
    setEl('wx-rain',  (c.precipitation   ?? '—') + 'mm');
    setEl('wx-wind',  (c.wind_speed_10m  ?? '—') + ' km/h');
    const crop = (state.currentCrop || 'onion');
    renderCropWeatherAlert(crop, c);
  } catch {
    const alertEl = document.getElementById('wx-crop-alert');
    if (alertEl) { alertEl.className = 'wx-alert warn'; alertEl.textContent = '⚠️ Weather data unavailable — check network.'; }
  }
}

function renderCropWeatherAlert(crop, wx) {
  const alertEl = document.getElementById('wx-crop-alert');
  if (!alertEl) return;
  const temp  = wx.temperature_2m        ?? 28;
  const humid = wx.relative_humidity_2m  ?? 70;
  const rain  = wx.precipitation         ?? 0;

  let cls = 'ok', msg = `✅ Good conditions for ${crop.charAt(0).toUpperCase() + crop.slice(1)}.`;

  if (rain > 10) {
    cls = 'danger';
    msg = `🌧️ Heavy rainfall (${rain}mm) — Risk of crop damage. Consider early harvest.`;
  } else if (humid > 80 && ['onion','tomato','grapes'].includes(crop)) {
    cls = 'warn';
    msg = `💧 High humidity (${humid}%) — Risk of fungal disease for ${crop}. Monitor closely.`;
  } else if (temp > 38) {
    cls = 'warn';
    msg = `🌡️ Heat stress (${temp}°C) — Irrigate crops and plan early harvest.`;
  } else if (temp < 10) {
    cls = 'warn';
    msg = `❄️ Cold stress (${temp}°C) — Protect sensitive crops from frost.`;
  }

  alertEl.className = `wx-alert ${cls}`;
  alertEl.textContent = msg;
}

// ── Panel D: Profit & Risk Snapshot ───────────────────────────────
async function fetchProfitRiskSnapshot() {
  try {
    const data = await fetch('/api/crop-prices-summary', { credentials: 'include' }).then(r => r.json());
    const onion = data.crops.find(c => c.crop === 'Onion') || data.crops[0];
    if (!onion) return;

    const price = onion.price;
    // Estimate profit: price - transport (₹8×30km) - APMC (0.85% of price) - labour (₹85)
    const transport = 8 * 30;
    const apmc      = Math.round(price * 0.0085);
    const labour    = 85;
    const profit    = price - transport - apmc - labour;

    const changePct = Math.abs(parseFloat(onion.changePct));
    const risk      = changePct > 10 ? 'HIGH' : changePct > 4 ? 'MEDIUM' : 'LOW';
    const action    = risk === 'HIGH' ? 'SELL NOW' : risk === 'MEDIUM' ? 'WAIT 2 WEEKS' : 'STORE';
    const actionCls = risk === 'HIGH' ? 'sell' : risk === 'MEDIUM' ? 'wait' : 'store';

    const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setEl('pnl-profit', `₹${profit.toLocaleString('en-IN')}`);
    setEl('pnl-risk',   risk);

    const actionEl = document.getElementById('pnl-action');
    if (actionEl) {
      actionEl.textContent  = action;
      actionEl.className    = `pnl-val action-badge ${actionCls}`;
    }
  } catch {
    ['pnl-profit','pnl-risk','pnl-action'].forEach(id => {
      const el = document.getElementById(id); if (el) el.textContent = '—';
    });
  }
}

// ── Panel E: XAI Tab Switching ─────────────────────────────────────
function switchXAITab(tab) {
  document.querySelectorAll('.xai-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.xai-panel').forEach(p => { p.classList.remove('active'); p.style.display = 'none'; });
  const activeTab   = document.querySelector(`.xai-tab[onclick*="${tab}"]`);
  const activePanel = document.getElementById(`xai-${tab}`);
  if (activeTab)   activeTab.classList.add('active');
  if (activePanel) { activePanel.classList.add('active'); activePanel.style.display = 'block'; }
}

// Update XAI center after a price prediction
function updateXAICenter(shapExplanations, predictedPrice, confLow, confHigh, confidence, dataFreshness) {
  const noteEl = document.getElementById('xai-note-text');
  if (noteEl) noteEl.style.display = 'none';

  // SHAP bar chart
  const canvas = document.getElementById('shap-chart');
  if (canvas && shapExplanations && shapExplanations.length > 0) {
    destroyChart('shap-chart');
    const labels = shapExplanations.map(s => s.factor);
    const values = shapExplanations.map(s => {
      const n = parseInt((s.impact || '0').replace(/[^0-9\-]/g, '')) || 0;
      return s.direction === 'increases_price' ? Math.abs(n) : -Math.abs(n);
    });
    const colors = values.map(v => v >= 0 ? 'rgba(27,94,32,0.75)' : 'rgba(198,40,40,0.75)');
    const ctx = canvas.getContext('2d');
    state.charts['shap-chart'] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{ data: values, backgroundColor: colors, borderRadius: 4 }]
      },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => {
            const v = ctx.raw;
            return v >= 0 ? `Increased price by ₹${v}` : `Decreased price by ₹${Math.abs(v)}`;
          }}}
        },
        scales: { x: { ticks: { callback: v => (v >= 0 ? '+' : '') + '₹' + v } }, y: { grid: { display: false } } }
      }
    });
  }

  // Confidence explanation
  const confEl = document.getElementById('confidence-explanation');
  if (confEl) {
    const pct = Math.round((confidence || 0.85) * 100);
    confEl.innerHTML = `<strong>Confidence:</strong> Our model is <strong>${pct}%</strong> confident the price will be between <strong>${fmt(confLow)}</strong> and <strong>${fmt(confHigh)}</strong>. <span class="badge ${dataFreshness === 'js_fallback' ? 'badge-saffron' : 'badge-green'}">${dataFreshness === 'js_fallback' ? '⚡ JS Fallback' : '🤖 ML Model'}</span>`;
  }
}

// ── MH Government Schemes ──────────────────────────────────────────
async function renderMHSchemes() {
  const grid = document.getElementById('mh-schemes-grid');
  if (!grid) return;
  try {
    const data = await fetch('/api/mh-schemes', { credentials: 'include' }).then(r => r.json());
    const schemes = data.schemes || [];
    grid.innerHTML = schemes.map(s => `
      <div class="scheme-card">
        <div class="scheme-icon">${s.icon || '🏛️'}</div>
        <div class="scheme-body">
          <div class="scheme-name">${s.name}</div>
          <div class="scheme-marathi">${s.marathi}</div>
          <div class="scheme-benefit">${s.benefit}</div>
          <a href="${s.apply_url}" target="_blank" rel="noopener" class="scheme-link">Apply / More Info →</a>
        </div>
      </div>`).join('');
  } catch {
    if (grid) grid.innerHTML = '<div class="text-muted" style="font-size:0.85rem">Government schemes data unavailable.</div>';
  }
}

// ── AI Research: Feature Importance Chart ─────────────────────────
function initFeatureImportanceChart() {
  const canvas = document.getElementById('chart-feature-importance');
  if (!canvas) return;
  const features = [
    { name: 'Season / Month',      pct: 22 },
    { name: 'Previous Week Price', pct: 18 },
    { name: 'Mandi Location',      pct: 14 },
    { name: 'Market Arrivals',     pct: 12 },
    { name: '4-Week Rolling Avg',  pct: 10 },
    { name: 'MSP Reference',       pct: 8  },
    { name: 'Commodity Type',      pct: 7  },
    { name: 'Price Volatility',    pct: 5  },
    { name: 'Year',                pct: 3  },
    { name: 'Weather Proxy',       pct: 1  },
  ];
  destroyChart('chart-feature-importance');
  const ctx = canvas.getContext('2d');
  state.charts['chart-feature-importance'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: features.map(f => f.name),
      datasets: [{ data: features.map(f => f.pct),
        backgroundColor: features.map((_, i) => `hsl(${140 - i * 10}, 60%, ${40 + i * 3}%)`),
        borderRadius: 4 }]
    },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ctx.raw + '% importance' } } },
      scales: { x: { ticks: { callback: v => v + '%' }, max: 25 }, y: { grid: { display: false } } }
    }
  });

  // Also populate the research table
  const tbl = document.getElementById('feature-importance-table-research');
  if (tbl) {
    tbl.innerHTML = `<table style="width:100%;font-size:0.82rem;border-collapse:collapse">
      <tr style="background:var(--gray-100)"><th style="padding:6px;text-align:left">Feature</th><th style="padding:6px;text-align:right">Importance</th></tr>
      ${features.map(f => `<tr><td style="padding:6px">${f.name}</td><td style="padding:6px;text-align:right;font-weight:700;color:var(--green-dark)">${f.pct}%</td></tr>`).join('')}
    </table>`;
  }
}


// ══════════════════════════════════════════════════════════════════
// MAHARASHTRA CROPS & MANDIS — Auto-price fetch + dropdown wiring
// ══════════════════════════════════════════════════════════════════

// ── Price change cache (crop+mandi → {price, change, changePct, msp}) ──────
const priceCache = {};

/**
 * Fetch current price for a crop+mandi and update the price input + banner.
 * prefix: 'pf' | 'st' | 'sa' | 'pd'
 */
async function fetchCurrentPrice(prefix) {
  const cropEl  = document.getElementById(prefix + '-crop');
  const mandiEl = document.getElementById(prefix + '-mandi');
  const priceEl = document.getElementById(
    prefix === 'pf' ? 'pf-prev-price' :
    prefix === 'st' ? 'st-price' :
    prefix === 'sa' ? 'sa-price' :
    prefix === 'pd' ? 'pd-price' : null
  );
  const bannerEl = document.getElementById(prefix + '-price-banner');
  const srcEl    = document.getElementById(prefix + '-price-src');

  if (!cropEl || !priceEl) return;

  const crop  = cropEl.value;
  const mandi = mandiEl ? mandiEl.value : 'lasalgaon';
  const cacheKey = crop + '|' + mandi;

  // Show loading state
  if (srcEl) srcEl.textContent = '⏳ fetching...';

  try {
    let data = priceCache[cacheKey];
    if (!data) {
      const r = await fetch(`/api/crop-price-by-location?crop=${encodeURIComponent(crop)}&mandi=${encodeURIComponent(mandi)}`, {
        credentials: 'include'
      });
      data = await r.json();
      priceCache[cacheKey] = data;
    }

    // Set price in input
    if (priceEl && data.current_price) {
      priceEl.value = data.current_price;
    }

    // Show change banner
    if (bannerEl) {
      const change    = data.change || 0;
      const changePct = parseFloat(data.changePct || 0);
      const msp       = data.msp || 0;
      const isUp      = change >= 0;
      const arrow     = isUp ? '▲' : '▼';
      const cls       = isUp ? 'price-banner-up' : 'price-banner-down';
      const mspStatus = msp > 0
        ? (data.current_price >= msp
            ? `<span class="banner-msp-ok">✅ Above MSP ₹${msp.toLocaleString('en-IN')}</span>`
            : `<span class="banner-msp-warn">⚠️ Below MSP ₹${msp.toLocaleString('en-IN')}</span>`)
        : '';

      bannerEl.className = `price-auto-banner ${cls}`;
      bannerEl.innerHTML = `
        <span class="banner-crop">${cropEl.options[cropEl.selectedIndex]?.text?.split('/')[0]?.trim() || crop}</span>
        <span class="banner-price">₹${data.current_price.toLocaleString('en-IN')}/q</span>
        <span class="banner-change">${arrow} ₹${Math.abs(change).toLocaleString('en-IN')} (${Math.abs(changePct)}% vs last month)</span>
        ${mspStatus}
        <span class="banner-source">📊 ${mandi.charAt(0).toUpperCase() + mandi.slice(1)} · Est. 2024-25</span>
      `;
      bannerEl.classList.remove('hidden');
    }

    if (srcEl) srcEl.textContent = '✅ auto-fetched';

  } catch (e) {
    if (srcEl) srcEl.textContent = '⚠️ enter manually';
    if (bannerEl) bannerEl.classList.add('hidden');
  }
}

// ── Called when crop or mandi dropdown changes ──────────────────────────────
let _priceDebounceTimers = {};
function onCropMandiChange(prefix) {
  clearTimeout(_priceDebounceTimers[prefix]);
  _priceDebounceTimers[prefix] = setTimeout(() => fetchCurrentPrice(prefix), 400);
}

// ── Populate all dropdowns on page load ─────────────────────────────────────
function populateAllDropdowns() {
  // Guard: mh_crops_mandis.js must be loaded
  if (typeof buildCropOptions !== 'function' || typeof buildMandiOptions !== 'function') {
    console.warn('mh_crops_mandis.js not loaded yet');
    return;
  }

  // Crop selects — full Maharashtra list
  const cropSelectIds = ['pf-crop','st-crop','sa-crop','pd-crop','af-crop',
                         'al-crop','nm-crop','wi-crop','msp-crop','qc-crop'];
  cropSelectIds.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const cur = el.value || 'onion';
    el.innerHTML = buildCropOptions(cur);
  });

  // Mandi selects — full Maharashtra list
  const mandiSelectIds = ['pf-mandi','st-mandi','pd-mandi','al-mandi'];
  mandiSelectIds.forEach(id => {
    const el = document.getElementById(id);
    if (!el || el.tagName !== 'SELECT') return;
    const cur = el.value || 'lasalgaon';
    el.innerHTML = buildMandiOptions(cur);
  });

  // Auto-fetch prices for all 4 panels after dropdowns are populated
  ['pf','st','sa','pd'].forEach(prefix => {
    setTimeout(() => fetchCurrentPrice(prefix), 200 + ['pf','st','sa','pd'].indexOf(prefix) * 150);
  });
}

// ── Wire crop change events after dropdowns are built ───────────────────────
function wireCropChangeEvents() {
  ['pf','st','sa','pd'].forEach(prefix => {
    const cropEl  = document.getElementById(prefix + '-crop');
    const mandiEl = document.getElementById(prefix + '-mandi');
    if (cropEl)  cropEl.addEventListener('change',  () => onCropMandiChange(prefix));
    if (mandiEl) mandiEl.addEventListener('change', () => onCropMandiChange(prefix));
  });
}

// ── Hook into DOMContentLoaded to populate dropdowns ────────────────────────
// We use a MutationObserver-free approach: call after existing DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  // Small delay to ensure mh_crops_mandis.js is parsed
  setTimeout(() => {
    populateAllDropdowns();
    wireCropChangeEvents();
  }, 50);
});
