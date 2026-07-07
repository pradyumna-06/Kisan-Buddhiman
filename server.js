/**
 * KisanBuddhiमान — Express.js Gateway Server
 * Serves frontend + proxies to FastAPI ML microservice
 * Port: 3000
 */

const express = require('express');
const cors    = require('cors');
const path    = require('path');
const axios   = require('axios');
const session = require('express-session');

const { predictPrice, getWeeklyForecast, detectTrend, calculateVolatility, getSeasonalFactor } = require('./models/pricePredictionModel');

const app = express();
const PORT = process.env.PORT || 3000;
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';

// ── Session Middleware ──────────────────────────────────────────────────────
app.use(session({
  secret: process.env.SESSION_SECRET || 'kisanbuddhiman-secret-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 7 * 24 * 60 * 60 * 1000 } // 7 days
}));

// ── Core Middleware ─────────────────────────────────────────────────────────
app.use(cors({ credentials: true, origin: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ── Load fallback data ──────────────────────────────────────────────────────
let cropPricesData = {};
let mspData = {};
let harvestCalendar = {};
let mhSchemes = { schemes: [] };

try { cropPricesData = require('./data/cropPrices.json'); } catch (e) { console.warn('cropPrices.json not found'); }
try { mspData = require('./data/msp_data.json'); } catch (e) { console.warn('msp_data.json not found'); }
try { harvestCalendar = require('./data/harvest_calendar.json'); } catch (e) { console.warn('harvest_calendar.json not found'); }
try { mhSchemes = require('./data/mh_schemes.json'); } catch (e) { console.warn('mh_schemes.json not found'); }

// ── Auth Guard Middleware (must be BEFORE route handlers) ──────────────────
// NOTE: When middleware is mounted at /api, req.path is the sub-path (e.g. /login, not /api/login)
const PUBLIC_PATHS = ['/signup', '/login', '/status', '/me', '/logout', '/crop-prices-summary', '/mh-schemes'];
function requireAuth(req, res, next) {
  if (PUBLIC_PATHS.some(p => req.path === p || req.path.startsWith(p + '/'))) return next();
  if (req.session && req.session.user) return next();
  return res.status(401).json({ error: 'Unauthorized', redirect: '/landing.html' });
}
app.use('/api', requireAuth);

// ── Auth Routes (mounted at /api) ───────────────────────────────────────────
const authRoutes = require('./routes/authRoutes');
const cropRoutes = require('./routes/cropRoutes');
app.use('/api', authRoutes);   // /api/signup, /api/login, /api/me, /api/logout
app.use('/api', cropRoutes);

// ── ML Service Status ───────────────────────────────────────────────────────
app.get('/api/status', async (req, res) => {
  try {
    const r = await axios.get(`${ML_SERVICE_URL}/`, { timeout: 3000 });
    res.json({ ml_service: 'online', status: r.data.status || 'ok', message: r.data.message });
  } catch {
    res.json({ ml_service: 'offline', status: 'degraded', message: 'Using JS fallback predictions' });
  }
});

// ── Generic ML Proxy Helper ─────────────────────────────────────────────────
async function proxyToML(endpoint, body) {
  const r = await axios.post(`${ML_SERVICE_URL}/${endpoint}`, body, { timeout: 15000 });
  return r.data;
}

// ── POST /api/predict-price ─────────────────────────────────────────────────
app.post('/api/predict-price', async (req, res) => {
  try {
    const data = await proxyToML('predict-price', req.body);
    return res.json(data);
  } catch {
    // JS fallback
    const crop = (req.body.commodity || 'default').toLowerCase();
    const month = req.body.month || new Date().getMonth() + 1;
    const history = cropPricesData.historicalPrices?.[
      Object.keys(cropPricesData.historicalPrices || {}).find(k => k.toLowerCase() === crop) || ''
    ] || [2500, 2550, 2600, 2580, 2620, 2650, 2680, 2700];

    const result = predictPrice(history, crop, month);
    const weekly = getWeeklyForecast(history, crop, month);
    return res.json({
      predicted_price: result.predictedPrice,
      confidence_lower: result.confidenceLow,
      confidence_upper: result.confidenceHigh,
      volatility_level: result.volatility > 100 ? 'HIGH' : result.volatility > 50 ? 'MEDIUM' : 'LOW',
      trend_direction: result.trend === 'rising' ? '↑' : result.trend === 'falling' ? '↓' : '→',
      weekly_forecast: weekly,
      shap_explanations: [
        { factor: 'Recent Price Trend', impact: `₹${Math.abs(Math.round(result.volatility))}`, direction: result.trend === 'rising' ? 'increases_price' : 'decreases_price', reason: 'Based on weighted moving average of recent prices.' },
        { factor: 'Seasonal Factor', impact: `×${getSeasonalFactor(crop, month).toFixed(2)}`, direction: 'increases_price', reason: 'Monthly seasonal adjustment applied.' }
      ],
      data_freshness: 'js_fallback',
      confidence: 0.65,
      _fallback: true
    });
  }
});

// ── POST /api/sell-timing ───────────────────────────────────────────────────
app.post('/api/sell-timing', async (req, res) => {
  try {
    const data = await proxyToML('sell-timing', req.body);
    return res.json(data);
  } catch {
    const cp = req.body.current_price || 2500;
    const qty = req.body.quantity_quintals || 10;
    const sc = req.body.storage_cost_per_week || 50;
    const weeks = req.body.weeks_willing_to_wait || 4;
    const estGain = cp * 0.08;
    const storageLoss = sc * weeks;
    const rec = estGain > storageLoss ? 'HOLD' : 'SELL_NOW';
    return res.json({
      recommendation: rec,
      optimal_sell_week: 3,
      expected_price_at_optimal: Math.round(cp * 1.08),
      expected_gain_by_waiting: Math.round((estGain - storageLoss) * qty),
      risk_score: 0.35,
      warning: 'ML service offline — using estimate.',
      local_message: 'ML सेवा ऑफलाइन है — अनुमान का उपयोग किया जा रहा है।',
      explanation: `Current price ₹${cp}. Estimated 8% seasonal gain possible.`,
      data_freshness: 'js_fallback', confidence: 0.55, _fallback: true
    });
  }
});

// ── POST /api/distress-alert ────────────────────────────────────────────────
app.post('/api/distress-alert', async (req, res) => {
  try {
    const data = await proxyToML('distress-alert', req.body);
    return res.json(data);
  } catch {
    const crop = (req.body.commodity || 'wheat').toLowerCase();
    const cp = req.body.current_price || 2000;
    const mspVal = mspData?.['2024_25']?.[crop] || 0;
    const isBelow = mspVal > 0 && cp < mspVal;
    return res.json({
      is_seasonal_low: false,
      seasonal_avg_price: cp,
      price_vs_msp_pct: mspVal > 0 ? ((cp - mspVal) / mspVal * 100) : 0,
      alert_level: isBelow ? 'CAUTION' : 'NONE',
      message: isBelow ? `Price below MSP of ₹${mspVal}` : 'Price is stable.',
      local_message: isBelow ? `कीमत MSP ₹${mspVal} से कम है।` : 'कीमत स्थिर है।',
      avoid_selling: isBelow,
      data_freshness: 'js_fallback', confidence: 0.70, _fallback: true
    });
  }
});

// ── POST /api/mandi-comparison ──────────────────────────────────────────────
app.post('/api/mandi-comparison', async (req, res) => {
  try {
    const data = await proxyToML('mandi-comparison', req.body);
    return res.json(data);
  } catch {
    const cp = req.body.current_price || 2500;
    const qty = req.body.quantity_quintals || 10;
    const tc = req.body.transport_cost_per_km || 5;
    const state = req.body.state || 'Maharashtra';
    const mandis = [
      { mandi_name: `${state} APMC Center`, current_price: cp, distance_km: 15 },
      { mandi_name: `${state} Regional Mandi`, current_price: cp + 150, distance_km: 35 },
      { mandi_name: `${state} Wholesale Hub`, current_price: cp - 100, distance_km: 10 },
      { mandi_name: `${state} APMC Hub`, current_price: cp + 300, distance_km: 60 }
    ].map(m => ({
      ...m,
      transport_cost: m.distance_km * tc * qty,
      net_price: m.current_price * qty - m.distance_km * tc * qty,
      rank: 0
    })).sort((a, b) => b.net_price - a.net_price).map((m, i) => ({ ...m, rank: i + 1 }));
    return res.json({
      mandi_list: mandis,
      best_mandi: mandis[0].mandi_name,
      price_difference_from_worst: mandis[0].net_price - mandis[mandis.length - 1].net_price,
      data_freshness: 'js_fallback', confidence: 0.60, _fallback: true
    });
  }
});

// ── POST /api/arrival-forecast ──────────────────────────────────────────────
app.post('/api/arrival-forecast', async (req, res) => {
  try {
    const data = await proxyToML('arrival-forecast', req.body);
    return res.json(data);
  } catch {
    const crop = (req.body.commodity || 'rice').toLowerCase();
    const month = req.body.month || 10;
    const peaks = harvestCalendar?.[crop]?.peak_arrival_months || [10, 11, 12];
    const isPeak = peaks.includes(month);
    return res.json({
      expected_arrival_index: isPeak ? 0.82 : 0.35,
      arrival_level: isPeak ? 'HIGH' : 'LOW',
      price_impact: isPeak ? 'NEGATIVE' : 'POSITIVE',
      harvest_peak_months: peaks,
      explanation: isPeak ? `${crop} peak harvest season — high arrivals expected.` : `Off-season for ${crop} — low arrivals.`,
      data_freshness: 'js_fallback', confidence: 0.60, _fallback: true
    });
  }
});

// ── POST /api/crop-recommendation ──────────────────────────────────────────
app.post('/api/crop-recommendation', async (req, res) => {
  try {
    const data = await proxyToML('crop-recommendation', req.body);
    return res.json(data);
  } catch {
    const defaults = [
      { crop_name: 'Rice',      confidence_score: 0.82, expected_price_at_harvest: 2550, expected_profit_per_acre: 28000, risk_level: 'LOW',    msp_protection: true  },
      { crop_name: 'Wheat',     confidence_score: 0.75, expected_price_at_harvest: 2275, expected_profit_per_acre: 22000, risk_level: 'LOW',    msp_protection: true  },
      { crop_name: 'Soybean',   confidence_score: 0.68, expected_price_at_harvest: 4892, expected_profit_per_acre: 35000, risk_level: 'MEDIUM', msp_protection: true  },
      { crop_name: 'Maize',     confidence_score: 0.61, expected_price_at_harvest: 2090, expected_profit_per_acre: 18000, risk_level: 'LOW',    msp_protection: true  },
      { crop_name: 'Chickpea',  confidence_score: 0.55, expected_price_at_harvest: 5440, expected_profit_per_acre: 24000, risk_level: 'LOW',    msp_protection: true  }
    ];
    return res.json(defaults.map((c, i) => ({ ...c, risk_adjusted_rank: i + 1, shap_explanation: ['Rainfall Favors', 'Nitrogen Favors'], data_freshness: 'js_fallback', _fallback: true })));
  }
});

// ── POST /api/storage-analysis ──────────────────────────────────────────────
app.post('/api/storage-analysis', async (req, res) => {
  try {
    const data = await proxyToML('storage-analysis', req.body);
    return res.json(data);
  } catch {
    const cp = req.body.current_price || 2500;
    const qty = req.body.quantity_quintals || 10;
    const sc = req.body.storage_cost_per_week || 50;
    const maxW = req.body.max_weeks || 8;
    let best = 0, bestNet = 0;
    for (let w = 1; w <= maxW; w++) {
      const gain = (cp * 0.005 * w - sc * w) * qty;
      if (gain > bestNet) { bestNet = gain; best = w; }
    }
    return res.json({
      recommended_hold_weeks: best,
      max_profitable_hold_weeks: best,
      storage_cost_total: sc * best * qty,
      expected_price_gain: cp * 0.005 * best * qty,
      net_benefit: bestNet,
      urgency: bestNet > 0 ? 'HOLD_RECOMMENDED' : 'SELL_IMMEDIATELY',
      perishability_warning: '',
      local_message: 'अनुमानित विश्लेषण।',
      data_freshness: 'js_fallback', confidence: 0.55, _fallback: true
    });
  }
});

// ── POST /api/weather-impact ────────────────────────────────────────────────
app.post('/api/weather-impact', async (req, res) => {
  try {
    const data = await proxyToML('weather-impact', req.body);
    return res.json(data);
  } catch {
    const rain = req.body.rainfall_mm || 50;
    const temp = req.body.temperature_celsius || 28;
    const impact = rain > 120 ? -12 : temp > 38 ? -8 : 2;
    return res.json({
      price_impact_pct: impact,
      shock_probability: rain > 120 ? 0.65 : 0.2,
      alert: rain > 120 ? 'Heavy rainfall risk detected.' : 'Normal conditions.',
      local_message: rain > 120 ? 'भारी बारिश का खतरा।' : 'सामान्य मौसम।',
      safe_harvest_window: '2-week window',
      explanation: `Rainfall: ${rain}mm, Temp: ${temp}°C`,
      data_freshness: 'js_fallback', confidence: 0.60, _fallback: true
    });
  }
});

// ── POST /api/profit-dashboard ──────────────────────────────────────────────
app.post('/api/profit-dashboard', async (req, res) => {
  try {
    const data = await proxyToML('profit-dashboard', req.body);
    return res.json(data);
  } catch {
    const cp = req.body.current_price || 2500;
    const qty = req.body.quantity_quintals || 10;
    const weeks = req.body.weeks_to_wait || 4;
    const sc = req.body.storage_cost_per_week || 50;
    const sellNow = cp * qty;
    const laterPrice = cp * (1 + 0.01 * weeks);
    const sellLater = laterPrice * qty - sc * weeks * qty;
    const add = sellLater - sellNow;
    return res.json({
      sell_now_income: sellNow,
      sell_later_income: sellLater,
      additional_income: add,
      improvement_pct: (add / sellNow * 100),
      breakeven_weeks: Math.ceil(sc / (cp * 0.01)),
      recommendation: add > 0 ? 'HOLD crop to maximize profitability.' : 'SELL NOW.',
      data_freshness: 'js_fallback', confidence: 0.60, _fallback: true
    });
  }
});

// ── GET /api/msp-check ──────────────────────────────────────────────────────
app.get('/api/msp-check', async (req, res) => {
  try {
    const r = await axios.get(`${ML_SERVICE_URL}/msp-check`, { params: req.query, timeout: 8000 });
    return res.json(r.data);
  } catch {
    const crop = (req.query.commodity || 'wheat').toLowerCase();
    const cp = parseFloat(req.query.current_price) || 2000;
    const mspVal = mspData?.['2024_25']?.[crop] || 0;
    const isBelow = mspVal > 0 && cp < mspVal;
    return res.json({
      msp_value: mspVal,
      price_vs_msp_pct: mspVal > 0 ? ((cp - mspVal) / mspVal * 100) : 0,
      is_below_msp: isBelow,
      alert: isBelow ? `CRITICAL: Price below MSP of ₹${mspVal}!` : 'Price is above MSP.',
      local_message: isBelow ? `चेतावनी: कीमत MSP ₹${mspVal} से कम है!` : 'कीमत MSP से ऊपर है।',
      advice: isBelow ? 'Seek government procurement centers.' : 'Sell at current market price.',
      data_freshness: 'js_fallback', confidence: 0.90, _fallback: true
    });
  }
});

// ── GET /api/market-alerts ──────────────────────────────────────────────────
app.get('/api/market-alerts', async (req, res) => {
  try {
    const r = await axios.get(`${ML_SERVICE_URL}/market-alerts`, { params: req.query, timeout: 8000 });
    return res.json(r.data);
  } catch {
    return res.json({
      alerts_list: [
        { type: 'INFO', severity: 'LOW', message: 'ML service offline. Check back later.', local_message: 'ML सेवा ऑफलाइन है।', action_recommended: 'Retry after starting ML service.' }
      ],
      data_freshness: 'js_fallback', confidence: 0.50, _fallback: true
    });
  }
});

// ── GET /api/location-data  (soil + weather by lat/lon) ────────────────────
// Uses open-meteo (free, no key) for weather + soil defaults by state zone
app.get('/api/location-data', async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lon = parseFloat(req.query.lon);
  if (isNaN(lat) || isNaN(lon)) return res.status(400).json({ error: 'lat/lon required' });

  // Soil defaults keyed by rough India zone (lat bands)
  const soilZones = [
    { minLat: 28, maxLat: 37, zone: 'north',      N: 85,  P: 38, K: 40, ph: 7.2 }, // Punjab/HP/UP
    { minLat: 22, maxLat: 28, zone: 'central',     N: 78,  P: 32, K: 35, ph: 6.8 }, // MP/Rajasthan
    { minLat: 18, maxLat: 22, zone: 'west-central',N: 90,  P: 42, K: 43, ph: 6.5 }, // Maharashtra
    { minLat: 14, maxLat: 18, zone: 'south-dec',   N: 72,  P: 28, K: 30, ph: 6.2 }, // Karnataka/AP
    { minLat:  8, maxLat: 14, zone: 'south',       N: 68,  P: 25, K: 28, ph: 5.9 }, // TN/Kerala
    { minLat: 22, maxLat: 27, zone: 'east',        N: 95,  P: 45, K: 48, ph: 6.0 }, // WB/Odisha
  ];
  const zone = soilZones.find(z => lat >= z.minLat && lat < z.maxLat) || soilZones[2];

  let weather = { temperature: 28, humidity: 72, rainfall: 120 };
  try {
    const wRes = await axios.get(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation&timezone=auto`,
      { timeout: 5000 }
    );
    const c = wRes.data.current;
    weather = {
      temperature: Math.round(c.temperature_2m || 28),
      humidity:    Math.round(c.relative_humidity_2m || 72),
      rainfall:    Math.round((c.precipitation || 0) * 30) // daily→monthly estimate
    };
  } catch { /* use defaults */ }

  res.json({
    N: zone.N, P: zone.P, K: zone.K, ph: zone.ph,
    temperature: weather.temperature,
    humidity:    weather.humidity,
    rainfall:    Math.max(weather.rainfall, 20),
    zone:        zone.zone,
    source:      weather.temperature !== 28 ? 'open-meteo+zone' : 'zone-defaults'
  });
});

// ── GET /api/mandis — full Maharashtra mandi list ──────────────────────────
app.get('/api/mandis', (req, res) => {
  const MANDIS = [
    // Nashik Division
    { value:'lasalgaon',          label:'Lasalgaon (Nashik)',         district:'Nashik',      crops:['onion','tomato'] },
    { value:'pimpalgaon baswant', label:'Pimpalgaon Baswant (Nashik)',district:'Nashik',      crops:['onion','tomato'] },
    { value:'niphad',             label:'Niphad (Nashik)',            district:'Nashik',      crops:['onion','wheat'] },
    { value:'nashik',             label:'Nashik APMC',                district:'Nashik',      crops:['onion','tomato','wheat','soybean'] },
    { value:'yeola',              label:'Yeola (Nashik)',             district:'Nashik',      crops:['onion'] },
    { value:'chandwad',           label:'Chandwad (Nashik)',          district:'Nashik',      crops:['onion'] },
    { value:'dindori',            label:'Dindori (Nashik)',           district:'Nashik',      crops:['onion','tomato'] },
    { value:'sinnar',             label:'Sinnar (Nashik)',            district:'Nashik',      crops:['onion','wheat'] },
    { value:'manmad',             label:'Manmad (Nashik)',            district:'Nashik',      crops:['onion','wheat'] },
    // Pune Division
    { value:'pune',               label:'Pune APMC (Market Yard)',    district:'Pune',        crops:['wheat','rice','onion','tomato','potato'] },
    { value:'market yard pune',   label:'Market Yard Pune',           district:'Pune',        crops:['tomato','potato','onion'] },
    { value:'narayangaon',        label:'Narayangaon (Pune)',         district:'Pune',        crops:['tomato','onion'] },
    { value:'junnar',             label:'Junnar (Pune)',              district:'Pune',        crops:['tomato','onion'] },
    { value:'baramati',           label:'Baramati (Pune)',            district:'Pune',        crops:['soybean','onion','sugarcane'] },
    { value:'indapur',            label:'Indapur (Pune)',             district:'Pune',        crops:['onion','soybean'] },
    { value:'solapur',            label:'Solapur APMC',               district:'Solapur',     crops:['onion','soybean','wheat','jowar'] },
    { value:'satara',             label:'Satara APMC',                district:'Satara',      crops:['tomato','potato','soybean'] },
    { value:'karad',              label:'Karad (Satara)',             district:'Satara',      crops:['sugarcane','soybean'] },
    { value:'sangli',             label:'Sangli APMC',                district:'Sangli',      crops:['turmeric','onion','soybean'] },
    { value:'miraj',              label:'Miraj (Sangli)',             district:'Sangli',      crops:['turmeric','soybean'] },
    { value:'kolhapur',           label:'Kolhapur APMC',              district:'Kolhapur',    crops:['rice','sugarcane','soybean'] },
    { value:'ichalkaranji',       label:'Ichalkaranji (Kolhapur)',    district:'Kolhapur',    crops:['sugarcane','rice'] },
    // Marathwada
    { value:'aurangabad',         label:'Aurangabad APMC',            district:'Aurangabad',  crops:['cotton','soybean','onion'] },
    { value:'latur',              label:'Latur APMC',                 district:'Latur',       crops:['soybean','tur_arhar','urad','onion'] },
    { value:'nanded',             label:'Nanded APMC',                district:'Nanded',      crops:['soybean','tur_arhar','cotton'] },
    { value:'osmanabad',          label:'Osmanabad APMC',             district:'Osmanabad',   crops:['soybean','tur_arhar','onion'] },
    { value:'parbhani',           label:'Parbhani APMC',              district:'Parbhani',    crops:['soybean','cotton','tur_arhar'] },
    { value:'hingoli',            label:'Hingoli APMC',               district:'Hingoli',     crops:['soybean','tur_arhar'] },
    { value:'jalna',              label:'Jalna APMC',                 district:'Jalna',       crops:['soybean','cotton','onion'] },
    { value:'beed',               label:'Beed APMC',                  district:'Beed',        crops:['soybean','onion','cotton'] },
    { value:'ambajogai',          label:'Ambajogai (Beed)',           district:'Beed',        crops:['soybean','tur_arhar'] },
    // Vidarbha
    { value:'nagpur',             label:'Nagpur APMC',                district:'Nagpur',      crops:['cotton','soybean','wheat','rice'] },
    { value:'amravati',           label:'Amravati APMC',              district:'Amravati',    crops:['cotton','soybean','wheat'] },
    { value:'akola',              label:'Akola APMC',                 district:'Akola',       crops:['cotton','soybean','wheat'] },
    { value:'washim',             label:'Washim APMC',                district:'Washim',      crops:['cotton','soybean'] },
    { value:'yavatmal',           label:'Yavatmal APMC',              district:'Yavatmal',    crops:['cotton','soybean','tur_arhar'] },
    { value:'wardha',             label:'Wardha APMC',                district:'Wardha',      crops:['cotton','soybean','wheat'] },
    { value:'chandrapur',         label:'Chandrapur APMC',            district:'Chandrapur',  crops:['rice','cotton','soybean'] },
    { value:'buldhana',           label:'Buldhana APMC',              district:'Buldhana',    crops:['cotton','soybean'] },
    { value:'katol',              label:'Katol (Nagpur)',             district:'Nagpur',      crops:['cotton','soybean'] },
    // Jalgaon/Dhule
    { value:'jalgaon',            label:'Jalgaon APMC',               district:'Jalgaon',     crops:['cotton','maize','onion'] },
    { value:'dhule',              label:'Dhule APMC',                 district:'Dhule',       crops:['cotton','maize','wheat'] },
    { value:'nandurbar',          label:'Nandurbar APMC',             district:'Nandurbar',   crops:['maize','cotton'] },
    { value:'raver',              label:'Raver (Jalgaon)',            district:'Jalgaon',     crops:['maize','cotton'] },
    { value:'chalisgaon',         label:'Chalisgaon (Jalgaon)',       district:'Jalgaon',     crops:['maize','onion'] },
    // Ahmednagar
    { value:'ahmednagar',         label:'Ahmednagar APMC',            district:'Ahmednagar',  crops:['onion','soybean','sugarcane'] },
    { value:'rahuri',             label:'Rahuri (Ahmednagar)',        district:'Ahmednagar',  crops:['onion','wheat'] },
    { value:'kopargaon',          label:'Kopargaon (Ahmednagar)',     district:'Ahmednagar',  crops:['onion','tomato'] },
    { value:'shrigonda',          label:'Shrigonda (Ahmednagar)',     district:'Ahmednagar',  crops:['onion','soybean'] },
    { value:'newasa',             label:'Newasa (Ahmednagar)',        district:'Ahmednagar',  crops:['onion','wheat'] },
    // Konkan
    { value:'ratnagiri',          label:'Ratnagiri APMC',             district:'Ratnagiri',   crops:['rice'] },
    { value:'alibag',             label:'Alibag (Raigad)',            district:'Raigad',      crops:['rice','vegetables'] },
    { value:'panvel',             label:'Panvel (Raigad)',            district:'Raigad',      crops:['rice','vegetables'] },
  ];
  const crop = req.query.crop ? req.query.crop.toLowerCase() : null;
  const filtered = crop
    ? MANDIS.filter(m => m.crops.includes(crop) || m.crops.includes(crop.replace('_arhar','')) )
    : MANDIS;
  res.json({ mandis: filtered, total: filtered.length });
});

// ── GET /api/crop-price-by-location  (current price by crop + mandi) ────────
app.get('/api/crop-price-by-location', async (req, res) => {
  const crop  = (req.query.crop  || 'onion').toLowerCase().replace(/\s+/g,'_').replace(/[()]/g,'');
  const mandi = (req.query.mandi || 'lasalgaon').toLowerCase().trim();
  const state = 'maharashtra';
  const month = new Date().getMonth() + 1;

  // Comprehensive Maharashtra crop base prices (₹/quintal, 2024-25 averages)
  const MH_CROP_PRICES = {
    onion: 1800, tomato: 1400, soybean: 4750, cotton: 7000, wheat: 2380,
    rice: 2550, sugarcane: 3200, tur_arhar: 7200, jowar: 3200, maize: 2100,
    potato: 1200, groundnut: 6200, bajra: 2700, urad: 7100, moong: 8400,
    mustard: 5500, chickpea: 5200, lentil: 6000, blackgram: 7000, mungbean: 8000,
    mothbeans: 6000, pigeonpeas: 7200, garlic: 8000, ginger: 12000, turmeric: 9000,
    coriander: 7500, fenugreek: 5500, chilli: 8000, brinjal: 800, cabbage: 600,
    cauliflower: 700, ladyfinger: 1200, cucumber: 800, pumpkin: 600, beetroot: 900,
    carrot: 1000, spinach: 600, methi: 700, drumstick: 2000, bitter_gourd: 1500,
    bottle_gourd: 700, ridge_gourd: 900, cluster_beans: 1200, french_beans: 1500,
    peas: 2500, sweet_corn: 1800, sunflower: 5500, safflower: 5000, linseed: 5000,
    sesame: 12000, castor: 5500, jute: 4500, cotton_seed: 3500
  };

  // Mandi-specific price premiums/discounts (₹/quintal relative to base)
  const MANDI_PREMIUMS = {
    lasalgaon: { onion: 200, tomato: 50 },
    nashik: { onion: 150, tomato: 80, grapes: 500 },
    pune: { tomato: 100, potato: 50, onion: 80 },
    'market yard pune': { tomato: 120, potato: 60 },
    latur: { soybean: 150, tur_arhar: 200, urad: 100 },
    osmanabad: { soybean: 120, tur_arhar: 180 },
    akola: { cotton: 200, soybean: 100 },
    amravati: { cotton: 180, soybean: 80 },
    yavatmal: { cotton: 160, soybean: 90 },
    nagpur: { cotton: 150, orange: 300 },
    jalgaon: { banana: 200, cotton: 100 },
    solapur: { onion: 100, jowar: 80 },
    kolhapur: { sugarcane: 100, rice: 80 },
    aurangabad: { soybean: 100, cotton: 120 },
    sangli: { turmeric: 500, onion: 80 },
    satara: { tomato: 60, potato: 40 },
    ahmednagar: { onion: 90, sugarcane: 50 },
    dhule: { maize: 80, cotton: 100 },
    nanded: { soybean: 130, tur_arhar: 160 },
    wardha: { cotton: 140, soybean: 70 },
    buldhana: { cotton: 130, soybean: 60 },
    washim: { cotton: 120, soybean: 50 },
    hingoli: { soybean: 110, tur_arhar: 140 },
    parbhani: { soybean: 100, tur_arhar: 130 },
    beed: { soybean: 90, onion: 70 },
    jalna: { soybean: 80, cotton: 90 },
    ratnagiri: { rice: 100 },
    chandrapur: { rice: 80, cotton: 100 },
    gadchiroli: { rice: 60 },
    default: {}
  };

  // Seasonal adjustments per crop
  const SEASONAL_ADJ = {
    onion:   [1.2,1.1,0.9,0.8,0.85,0.9,1.0,1.1,1.25,1.3,1.25,1.2],
    tomato:  [1.1,1.0,0.9,0.95,1.05,1.2,1.25,1.15,1.0,0.95,1.0,1.15],
    soybean: [1.0,1.0,0.95,0.9,0.95,1.0,1.05,1.1,1.05,0.85,0.9,0.95],
    cotton:  [1.0,1.02,1.05,1.0,0.95,0.9,0.92,0.95,1.0,1.05,0.9,0.95],
    wheat:   [1.1,1.12,1.05,0.9,0.88,0.92,0.95,1.0,1.02,1.05,1.08,1.1],
    rice:    [1.0,0.95,0.9,0.85,0.9,0.95,1.0,1.05,1.1,1.15,1.05,1.0],
    maize:   [1.05,1.0,0.95,0.88,0.92,0.95,1.0,1.05,1.1,0.9,0.92,0.98],
    jowar:   [1.0,1.0,1.05,1.1,1.05,1.0,0.95,0.9,0.9,0.95,1.0,1.0],
    tur_arhar:[1.1,1.15,1.1,1.0,0.95,0.9,0.9,0.95,1.0,1.0,1.05,1.1],
    potato:  [1.1,1.05,0.95,0.85,0.9,1.0,1.05,1.1,1.15,1.1,1.05,1.1],
    groundnut:[1.0,1.02,0.95,0.88,0.92,0.95,0.98,1.02,1.05,0.9,0.92,0.98],
    sugarcane:[1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0],
    turmeric: [1.0,1.0,1.05,1.1,1.05,1.0,0.95,0.9,0.9,0.95,1.0,1.0],
    garlic:   [1.2,1.1,0.9,0.8,0.85,0.9,1.0,1.1,1.2,1.25,1.2,1.2],
    chilli:   [1.0,1.05,1.1,1.05,1.0,0.95,0.9,0.9,0.95,1.0,1.05,1.0],
  };

  const cropKey = crop.replace(/-/g,'_');
  const base = MH_CROP_PRICES[cropKey] || MH_CROP_PRICES[crop] || 2500;
  const adj  = (SEASONAL_ADJ[cropKey] || SEASONAL_ADJ[crop] || Array(12).fill(1.0))[month - 1];
  const mandiPremium = (MANDI_PREMIUMS[mandi] || {})[cropKey] || (MANDI_PREMIUMS[mandi] || {})[crop] || 0;

  const currentPrice = Math.round(base * adj + mandiPremium);
  // Previous month price for change calculation
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevAdj   = (SEASONAL_ADJ[cropKey] || SEASONAL_ADJ[crop] || Array(12).fill(1.0))[prevMonth - 1];
  const prevPrice = Math.round(base * prevAdj + mandiPremium);
  const change    = currentPrice - prevPrice;
  const changePct = ((change / prevPrice) * 100).toFixed(1);

  res.json({
    crop: cropKey, mandi, state,
    current_price: currentPrice,
    prev_month_price: prevPrice,
    change, changePct,
    month, seasonal_factor: adj,
    mandi_premium: mandiPremium,
    source: 'mh_seasonal_2024_25',
    msp: mspData?.['2024_25']?.[cropKey] || mspData?.['2024_25']?.[crop] || 0
  });
});

// ── POST /api/nearest-mandis  (GPS-based, no current price needed) ──────────
app.post('/api/nearest-mandis', async (req, res) => {
  const { commodity, lat, lon, quantity_quintals, vehicle_type } = req.body;
  if (!lat || !lon) return res.status(400).json({ error: 'lat/lon required' });

  const crop  = (commodity || 'wheat').toLowerCase();
  const qty   = parseFloat(quantity_quintals) || 10;

  // Vehicle cost per km (₹) by type
  const vehicleCostPerKm = { tractor: 12, truck: 18, auto: 8, cycle: 2, default: 10 };
  const costPerKm = vehicleCostPerKm[vehicle_type] || vehicleCostPerKm.default;

  // Mandi database — real APMC mandis with approximate coordinates
  const MANDI_DB = [
    // Maharashtra
    { name:'Lasalgaon APMC',    state:'maharashtra', lat:20.12, lon:74.02, charges_pct:1.5, crops:['onion','tomato','potato'] },
    { name:'Nashik APMC',       state:'maharashtra', lat:19.99, lon:73.79, charges_pct:1.5, crops:['onion','tomato','wheat','soybean'] },
    { name:'Pune APMC',         state:'maharashtra', lat:18.52, lon:73.86, charges_pct:2.0, crops:['wheat','rice','onion','tomato','soybean'] },
    { name:'Nagpur APMC',       state:'maharashtra', lat:21.14, lon:79.08, charges_pct:1.5, crops:['cotton','soybean','wheat','rice','orange'] },
    { name:'Aurangabad APMC',   state:'maharashtra', lat:19.87, lon:75.34, charges_pct:1.5, crops:['cotton','soybean','onion'] },
    { name:'Solapur APMC',      state:'maharashtra', lat:17.68, lon:75.90, charges_pct:1.5, crops:['onion','soybean','wheat'] },
    { name:'Kolhapur APMC',     state:'maharashtra', lat:16.70, lon:74.24, charges_pct:1.5, crops:['rice','sugarcane','soybean'] },
    { name:'Amravati APMC',     state:'maharashtra', lat:20.93, lon:77.75, charges_pct:1.5, crops:['cotton','soybean','wheat'] },
    // Punjab
    { name:'Amritsar Mandi',    state:'punjab',      lat:31.63, lon:74.87, charges_pct:2.0, crops:['wheat','rice','maize'] },
    { name:'Ludhiana Mandi',    state:'punjab',      lat:30.90, lon:75.85, charges_pct:2.0, crops:['wheat','rice','maize','potato'] },
    { name:'Jalandhar Mandi',   state:'punjab',      lat:31.32, lon:75.57, charges_pct:2.0, crops:['wheat','rice','maize'] },
    { name:'Patiala Mandi',     state:'punjab',      lat:30.33, lon:76.40, charges_pct:2.0, crops:['wheat','rice','maize'] },
    // MP
    { name:'Indore APMC',       state:'madhya pradesh', lat:22.72, lon:75.86, charges_pct:1.5, crops:['soybean','wheat','onion','garlic'] },
    { name:'Bhopal APMC',       state:'madhya pradesh', lat:23.25, lon:77.40, charges_pct:1.5, crops:['wheat','soybean','rice'] },
    { name:'Ujjain APMC',       state:'madhya pradesh', lat:23.18, lon:75.78, charges_pct:1.5, crops:['soybean','wheat','onion'] },
    { name:'Gwalior APMC',      state:'madhya pradesh', lat:26.22, lon:78.18, charges_pct:1.5, crops:['wheat','soybean','mustard'] },
    // Gujarat
    { name:'Rajkot APMC',       state:'gujarat',     lat:22.30, lon:70.80, charges_pct:1.0, crops:['groundnut','cotton','wheat'] },
    { name:'Ahmedabad APMC',    state:'gujarat',     lat:23.03, lon:72.58, charges_pct:1.0, crops:['cotton','wheat','groundnut','castor'] },
    { name:'Surat APMC',        state:'gujarat',     lat:21.17, lon:72.83, charges_pct:1.0, crops:['rice','sugarcane','cotton'] },
    { name:'Junagadh APMC',     state:'gujarat',     lat:21.52, lon:70.46, charges_pct:1.0, crops:['groundnut','wheat','cotton'] },
    // UP
    { name:'Agra Mandi',        state:'uttar pradesh', lat:27.18, lon:78.01, charges_pct:2.5, crops:['wheat','potato','mustard'] },
    { name:'Kanpur Mandi',      state:'uttar pradesh', lat:26.46, lon:80.33, charges_pct:2.5, crops:['wheat','rice','potato'] },
    { name:'Lucknow Mandi',     state:'uttar pradesh', lat:26.85, lon:80.95, charges_pct:2.5, crops:['wheat','rice','potato','onion'] },
    { name:'Varanasi Mandi',    state:'uttar pradesh', lat:25.32, lon:83.00, charges_pct:2.5, crops:['wheat','rice','vegetable'] },
    // Rajasthan
    { name:'Jaipur APMC',       state:'rajasthan',   lat:26.91, lon:75.79, charges_pct:1.6, crops:['wheat','mustard','bajra','jowar'] },
    { name:'Jodhpur APMC',      state:'rajasthan',   lat:26.29, lon:73.02, charges_pct:1.6, crops:['bajra','mustard','wheat','groundnut'] },
    { name:'Kota APMC',         state:'rajasthan',   lat:25.18, lon:75.84, charges_pct:1.6, crops:['soybean','wheat','mustard','coriander'] },
    // Karnataka
    { name:'Bangalore APMC',    state:'karnataka',   lat:12.97, lon:77.59, charges_pct:1.5, crops:['rice','maize','tomato','onion'] },
    { name:'Hubli APMC',        state:'karnataka',   lat:15.36, lon:75.12, charges_pct:1.5, crops:['cotton','groundnut','maize'] },
    { name:'Mysore APMC',       state:'karnataka',   lat:12.30, lon:76.65, charges_pct:1.5, crops:['rice','maize','tomato','ragi'] },
    // AP/Telangana
    { name:'Hyderabad APMC',    state:'telangana',   lat:17.38, lon:78.49, charges_pct:1.5, crops:['rice','maize','cotton','soybean'] },
    { name:'Warangal APMC',     state:'telangana',   lat:17.97, lon:79.59, charges_pct:1.5, crops:['cotton','rice','maize'] },
    { name:'Guntur APMC',       state:'andhra pradesh', lat:16.30, lon:80.44, charges_pct:1.5, crops:['cotton','rice','chilli','tobacco'] },
  ];

  // Haversine distance (km)
  function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  }

  // Seasonal price estimates
  const basePrices = {
    wheat:2380, rice:2550, maize:2100, soybean:4750, groundnut:6200,
    cotton:7000, onion:1800, tomato:1400, potato:1200, mustard:5500, bajra:2700, jowar:3200
  };
  const month = new Date().getMonth() + 1;
  const seasonalAdj = {
    wheat:[1.1,1.12,1.05,0.9,0.88,0.92,0.95,1.0,1.02,1.05,1.08,1.1],
    rice:[1.0,0.95,0.9,0.85,0.9,0.95,1.0,1.05,1.1,1.15,1.05,1.0],
    onion:[1.2,1.1,0.9,0.8,0.85,0.9,1.0,1.1,1.25,1.3,1.25,1.2],
    tomato:[1.1,1.0,0.9,0.95,1.05,1.2,1.25,1.15,1.0,0.95,1.0,1.15],
    soybean:[1.0,1.0,0.95,0.9,0.95,1.0,1.05,1.1,1.05,0.85,0.9,0.95]
  };

  // Compute distances and filter/sort
  const withDist = MANDI_DB.map(m => ({
    ...m,
    distance_km: Math.round(haversine(lat, lon, m.lat, m.lon) * 10) / 10,
    handles_crop: m.crops.includes(crop) || m.crops.includes('wheat') // fallback
  }));

  // Prefer mandis that handle the crop, then sort by distance
  withDist.sort((a, b) => {
    if (a.handles_crop !== b.handles_crop) return b.handles_crop - a.handles_crop;
    return a.distance_km - b.distance_km;
  });

  const top3 = withDist.slice(0, 3);

  // Build full analysis for each mandi
  const results = top3.map((m, idx) => {
    const basePrice = basePrices[crop] || 2500;
    const adj = (seasonalAdj[crop] || Array(12).fill(1.0))[month - 1];
    // Price varies slightly by mandi (±5%)
    const priceVariance = [1.0, 0.97, 1.03][idx] * (1 + (Math.random() * 0.04 - 0.02));
    const marketPrice = Math.round(basePrice * adj * priceVariance);

    // Expenses
    const travelCost     = Math.round(m.distance_km * costPerKm);
    const mandiCharges   = Math.round(marketPrice * qty * m.charges_pct / 100);
    const loadingCost    = Math.round(qty * 15);   // ₹15/quintal loading/unloading
    const weighingCost   = Math.round(qty * 5);    // ₹5/quintal weighing
    const totalExpenses  = travelCost + mandiCharges + loadingCost + weighingCost;

    // Revenue & profit
    const grossRevenue   = marketPrice * qty;
    const netRevenue     = grossRevenue - totalExpenses;
    const arrivalQty     = Math.round(qty * (0.85 + Math.random() * 0.1)); // 85-95% of stock sold same day

    // XAI factors
    const xaiFactors = [
      {
        factor: 'Distance & Travel',
        impact: `-₹${travelCost.toLocaleString('en-IN')}`,
        direction: 'cost',
        reason: `${m.distance_km} km × ₹${costPerKm}/km (${vehicle_type || 'vehicle'}) = ₹${travelCost.toLocaleString('en-IN')} travel cost`,
        weight: travelCost / totalExpenses
      },
      {
        factor: 'Mandi Commission',
        impact: `-₹${mandiCharges.toLocaleString('en-IN')}`,
        direction: 'cost',
        reason: `${m.charges_pct}% of gross revenue ₹${grossRevenue.toLocaleString('en-IN')} = ₹${mandiCharges.toLocaleString('en-IN')} mandi charges`,
        weight: mandiCharges / totalExpenses
      },
      {
        factor: 'Loading & Weighing',
        impact: `-₹${(loadingCost + weighingCost).toLocaleString('en-IN')}`,
        direction: 'cost',
        reason: `₹15/q loading + ₹5/q weighing for ${qty} quintals`,
        weight: (loadingCost + weighingCost) / totalExpenses
      },
      {
        factor: 'Seasonal Price',
        impact: `+₹${marketPrice.toLocaleString('en-IN')}/q`,
        direction: 'revenue',
        reason: `Base ₹${basePrice}/q × seasonal factor ${adj.toFixed(2)} for month ${month}`,
        weight: 0.8
      },
      {
        factor: 'Arrival Quantity',
        impact: `~${arrivalQty}q sold`,
        direction: 'info',
        reason: `Expected ${arrivalQty} of ${qty} quintals sold on arrival day based on market demand`,
        weight: 0.5
      }
    ];

    return {
      rank: idx + 1,
      mandi_name: m.name,
      state: m.state,
      distance_km: m.distance_km,
      market_price: marketPrice,
      quantity_quintals: qty,
      arrival_quantity_estimate: arrivalQty,
      expenses: {
        travel_cost: travelCost,
        mandi_charges: mandiCharges,
        loading_cost: loadingCost,
        weighing_cost: weighingCost,
        total_expenses: totalExpenses
      },
      gross_revenue: grossRevenue,
      net_revenue: netRevenue,
      mandi_charges_pct: m.charges_pct,
      handles_crop: m.handles_crop,
      xai_factors: xaiFactors,
      recommendation: idx === 0 ? 'BEST CHOICE' : idx === 1 ? 'GOOD OPTION' : 'ALTERNATIVE',
      local_message: idx === 0
        ? `${m.name} आपके लिए सबसे अच्छा विकल्प है। शुद्ध आय: ₹${netRevenue.toLocaleString('en-IN')}`
        : `${m.name} एक अच्छा विकल्प है। शुद्ध आय: ₹${netRevenue.toLocaleString('en-IN')}`
    };
  });

  // Sort final results by net_revenue
  results.sort((a, b) => b.net_revenue - a.net_revenue);
  results.forEach((r, i) => { r.rank = i + 1; });

  res.json({
    top_mandis: results,
    best_mandi: results[0].mandi_name,
    best_net_revenue: results[0].net_revenue,
    crop, quantity_quintals: qty,
    vehicle_type: vehicle_type || 'default',
    month,
    analysis_note: 'Prices estimated from 2024-25 Agmarknet seasonal averages. Actual prices may vary.',
    _source: 'gps_nearest_mandis'
  });
});

// ── GET /api/crop-prices-summary ───────────────────────────────────────────
app.get('/api/crop-prices-summary', (req, res) => {
  const crops = ["Onion","Tomato","Soybean","Cotton","Wheat","Rice",
    "Sugarcane","Tur (Arhar)","Banana","Grapes","Orange",
    "Jowar","Maize","Potato","Groundnut"];
  const MH_BASE = {
    onion:1800,tomato:1400,soybean:4750,cotton:7000,wheat:2380,rice:2550,
    sugarcane:3200,'tur (arhar)':7200,banana:2200,grapes:6000,orange:4500,
    jowar:3200,maize:2100,potato:1200,groundnut:6200
  };
  const month = new Date().getMonth() + 1;
  const seasonAdj = {
    onion:[1.2,1.1,0.9,0.8,0.85,0.9,1.0,1.1,1.25,1.3,1.25,1.2],
    tomato:[1.1,1.0,0.9,0.95,1.05,1.2,1.25,1.15,1.0,0.95,1.0,1.15],
    wheat:[1.1,1.12,1.05,0.9,0.88,0.92,0.95,1.0,1.02,1.05,1.08,1.1],
    rice:[1.0,0.95,0.9,0.85,0.9,0.95,1.0,1.05,1.1,1.15,1.05,1.0],
    soybean:[1.0,1.0,0.95,0.9,0.95,1.0,1.05,1.1,1.05,0.85,0.9,0.95]
  };
  const summary = crops.map(crop => {
    const key = crop.toLowerCase();
    const hist = cropPricesData?.historicalPrices?.[crop] ||
                 cropPricesData?.historicalPrices?.[key] || [];
    const base = MH_BASE[key] || 2500;
    const adj  = (seasonAdj[key] || Array(12).fill(1.0))[month - 1];
    const current = hist.length > 0 ? hist[hist.length - 1] : Math.round(base * adj);
    const prev    = hist.length > 1 ? hist[hist.length - 2] : Math.round(current * 0.97);
    const change  = current - prev;
    return { crop, price: current, change, changePct: ((change / prev) * 100).toFixed(1) };
  });
  res.json({ crops: summary, timestamp: new Date().toISOString() });
});

// ── GET /api/mh-schemes ─────────────────────────────────────────────────────
app.get('/api/mh-schemes', (req, res) => res.json(mhSchemes));

// ── Root: serve landing for guests, app for logged-in ──────────────────────
app.get('/', (req, res) => {
  if (req.session && req.session.user)
    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
  res.sendFile(path.join(__dirname, 'public', 'landing.html'));
});

// ── Serve SPA (catchall — must be before starting server) ───────────────────
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Start ───────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🌾 KisanBuddhiमान Server running at http://localhost:${PORT}`);
  console.log(`   ML Service proxy → ${ML_SERVICE_URL}`);
  console.log(`   Frontend → http://localhost:${PORT}\n`);
});
