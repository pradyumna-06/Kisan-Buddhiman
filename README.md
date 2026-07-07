# 🌾 KisanBuddhiमान — AI Price Intelligence for Farmers

A full-stack AI-powered Decision Intelligence System for Indian farmers, featuring price prediction, sell timing, distress alerts, mandi comparison, crop recommendation, and more.

---

## 🚀 Running the Project

### Terminal 1 — Start ML Service (FastAPI)
```bash
cd ml_service
pip install -r requirements.txt
python train_models.py        # First time only — trains all models
uvicorn app:app --reload --port 8000
```

### Terminal 2 — Start Express Server (Frontend + API Gateway)
```bash
npm install
node server.js                # Serves UI at http://localhost:3000
```

Open **http://localhost:3000** in your browser.

> **Note:** The frontend works even if the ML service is offline — it falls back to JS-based estimates automatically.

---

## 🏗️ Architecture

```
Browser (SPA)
    ↓ HTTP
Express.js (port 3000)
    ├── Serves public/ (HTML/CSS/JS)
    ├── /api/* → Proxy to FastAPI
    └── JS fallback predictions (pricePredictionModel.js)
         ↓
FastAPI ML Service (port 8000)
    ├── XGBoost Price Model
    ├── Quantile Regression (confidence bands)
    ├── GradientBoosting Sell Timing
    ├── RandomForest Crop Recommendation
    ├── RandomForest Arrival Forecasting
    └── SARIMAX Trend Models
```

---

## 📊 ML Model Architecture

| Model | Algorithm | Input Features | Output |
|-------|-----------|----------------|--------|
| Price Prediction | XGBoost Regressor | commodity, mandi, month, week, lag prices, rolling means, arrival_qty | Predicted price ₹/quintal |
| Confidence Bands | XGBoost Quantile (α=0.1, 0.9) | Same as above | Lower/Upper price bounds |
| Sell Timing | GradientBoosting Classifier | current_week, weeks_until_peak, momentum, volatility, msp_gap | SELL/HOLD decision |
| Crop Recommendation | Random Forest Classifier | N, P, K, temperature, humidity, pH, rainfall | Top 5 crops + confidence |
| Arrival Forecast | Random Forest Regressor | month, commodity_code, season, year, production_area_lag | Arrival index (0-1) |
| Trend Model | SARIMAX | Weekly price time series per commodity | Trend direction |

---

## 🌐 Feature → API Endpoint Mapping

| Feature | Method | Endpoint |
|---------|--------|----------|
| Price Forecast | POST | `/api/predict-price` |
| Sell Timing | POST | `/api/sell-timing` |
| Distress Alert | POST | `/api/distress-alert` |
| Mandi Comparison | POST | `/api/mandi-comparison` |
| Arrival Forecast | POST | `/api/arrival-forecast` |
| Crop Recommendation | POST | `/api/crop-recommendation` |
| Storage Analysis | POST | `/api/storage-analysis` |
| Weather Impact | POST | `/api/weather-impact` |
| Profit Dashboard | POST | `/api/profit-dashboard` |
| MSP Check | GET | `/api/msp-check?commodity=wheat&current_price=2100` |
| Market Alerts | GET | `/api/market-alerts?commodity=wheat&state=maharashtra` |
| Service Status | GET | `/api/status` |

---

## 🧪 Sample curl Commands

```bash
# Price Prediction
curl -X POST http://localhost:3000/api/predict-price \
  -H "Content-Type: application/json" \
  -d '{"commodity":"wheat","mandi":"nashik","month":5,"prev_month_price":2200}'

# Sell Timing
curl -X POST http://localhost:3000/api/sell-timing \
  -H "Content-Type: application/json" \
  -d '{"commodity":"onion","mandi":"lasalgaon","current_price":1800,"quantity_quintals":50,"storage_cost_per_week":30,"weeks_willing_to_wait":8}'

# Crop Recommendation
curl -X POST http://localhost:3000/api/crop-recommendation \
  -H "Content-Type: application/json" \
  -d '{"N":90,"P":42,"K":43,"temperature":20.8,"humidity":82,"ph":6.5,"rainfall":202.9,"state":"maharashtra","season":"kharif","land_area_acres":2}'

# MSP Check
curl "http://localhost:3000/api/msp-check?commodity=wheat&current_price=2100"

# Market Alerts
curl "http://localhost:3000/api/market-alerts?commodity=onion&state=maharashtra"

# Distress Alert
curl -X POST http://localhost:3000/api/distress-alert \
  -H "Content-Type: application/json" \
  -d '{"commodity":"tomato","mandi":"nashik","month":6,"current_price":450}'

# Storage Analysis
curl -X POST http://localhost:3000/api/storage-analysis \
  -H "Content-Type: application/json" \
  -d '{"commodity":"wheat","current_price":2200,"quantity_quintals":100,"storage_cost_per_week":30,"max_weeks":12,"is_perishable":false}'

# Profit Dashboard
curl -X POST http://localhost:3000/api/profit-dashboard \
  -H "Content-Type: application/json" \
  -d '{"commodity":"soybean","mandi":"indore","current_price":4500,"quantity_quintals":50,"weeks_to_wait":4,"storage_cost_per_week":40}'
```

---

## 🖥️ UI Sections

| Section | Description |
|---------|-------------|
| 🏠 Dashboard | Hero banner, quick stats, MSP price check widget, alerts ticker |
| 📈 Price Forecast | 4-week price prediction with confidence bands, trend badge, XAI explanation |
| ⏰ Sell Timing | SELL/HOLD/URGENT recommendation, week timeline, risk gauge, profit comparison |
| 🚨 Alerts | Distress alerts, MSP comparison bar, Hindi messages, urgent banner |
| 🏪 Mandi Compare | Ranked mandi list with net prices after transport, bar chart |
| 🌱 Crop Advisor | Top 5 crops with confidence, profit/acre, risk level, XAI panel |
| 📦 Storage Advisor | Optimal hold weeks, cost vs gain table, break-even chart |
| 🌦️ Weather Impact | Price impact %, shock probability, safe harvest window |
| 💰 Profit Dashboard | Sell-now vs sell-later comparison, additional income highlight |
| 🌾 Arrival Intel | Arrival level gauge, harvest calendar, price impact |
| ⚖️ MSP Protection | Real-time MSP check, visual price vs MSP bars, Hindi advice |

---

## 📁 Project Structure

```
ai-farmer-project/
├── public/
│   ├── index.html          # SPA frontend (11 sections)
│   ├── style.css           # Full custom CSS with glassmorphism
│   └── app.js              # SPA router, API calls, Chart.js
├── ml_service/
│   ├── app.py              # FastAPI with 11 endpoints
│   ├── train_models.py     # Trains all ML models
│   ├── explainer.py        # SHAP-based XAI explanations
│   ├── alert_engine.py     # Alert detection engine
│   └── requirements.txt
├── models/
│   └── pricePredictionModel.js  # JS fallback model
├── routes/
│   ├── authRoutes.js       # Login/signup
│   └── cropRoutes.js       # Legacy crop routes
├── data/
│   ├── cropPrices.json     # Fallback price data
│   ├── msp_data.json       # MSP 2024-25
│   └── harvest_calendar.json
├── AgriData/AgriData/
│   ├── agmarknet_india_historical_prices_2024_2025.csv
│   ├── Crop_recommendation.csv
│   └── crop_production.csv
├── server.js               # Express gateway
└── package.json
```

---

## 🌐 Language Support

The UI supports **English** and **हिंदी** (Hindi). Click the language toggle in the sidebar footer to switch. All key labels, alerts, and Hindi messages are translated.

---

## 📱 Mobile Support

Fully responsive with:
- Fixed sidebar on desktop
- Bottom tab bar on mobile (≤768px)
- Touch-friendly sliders and buttons
- Optimized card layouts for small screens
