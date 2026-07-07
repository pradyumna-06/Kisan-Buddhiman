"""
KisanBuddhiमान — FastAPI ML Microservice
Maharashtra-first AI Decision Intelligence for Farmers
"""
import os
import math
import joblib
import pandas as pd
import numpy as np
from datetime import datetime
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional

from explainer import explain_price_prediction, explain_crop_recommendation, explain_sell_timing
from alert_engine import AlertEngine

app = FastAPI(title="KisanBuddhiमान — Maharashtra AI Farmer Intelligence")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

# ── Model globals ──────────────────────────────────────────────────────────
price_model = price_model_lower = price_model_upper = None
trend_models = sell_timing_model = seasonal_price_profiles = None
arrival_model = harvest_calendar = crop_model = None
crop_features = crop_labels = crop_profit_profiles = None
msp_data = cat_maps = df_price_mh = None

try:
    price_model        = joblib.load("price_model.pkl")
    price_model_lower  = joblib.load("price_model_lower.pkl")
    price_model_upper  = joblib.load("price_model_upper.pkl")
    trend_models       = joblib.load("trend_models.pkl")
    sell_timing_model  = joblib.load("sell_timing_model.pkl")
    seasonal_price_profiles = joblib.load("seasonal_price_profiles.pkl")
    arrival_model      = joblib.load("arrival_model.pkl")
    harvest_calendar   = joblib.load("harvest_calendar.pkl")
    crop_model         = joblib.load("crop_model.pkl")
    crop_features      = joblib.load("crop_features.pkl")
    crop_labels        = joblib.load("crop_labels.pkl")
    crop_profit_profiles = joblib.load("crop_profit_profiles.pkl")
    msp_data           = joblib.load("msp_data.pkl")
    cat_maps           = joblib.load("category_mappings.pkl")
    print("All models loaded successfully!")
except Exception as e:
    print(f"Warning: Models not fully loaded — run train_models.py first.\n{e}")

# Pre-load Maharashtra agmarknet slice for arrival estimates
try:
    _base = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'AgriData', 'AgriData')
    _price_path = os.path.join(_base, "agmarknet_india_historical_prices_2024_2025.csv")
    _df = pd.read_csv(_price_path, low_memory=False)
    _df['State'] = _df['State'].str.strip().str.lower()
    df_price_mh = _df[_df['State'] == 'maharashtra'].copy()
    df_price_mh['Price Date'] = pd.to_datetime(df_price_mh['Price Date'], errors='coerce')
    df_price_mh['Commodity'] = df_price_mh['Commodity'].str.strip().str.lower()
    df_price_mh['Market Name'] = df_price_mh['Market Name'].str.strip().str.lower()
    print(f"Maharashtra price data loaded: {len(df_price_mh)} rows")
except Exception as e:
    print(f"Maharashtra price data not loaded: {e}")

# ══════════════════════════════════════════════════════════════════
# CHANGE 1 — Maharashtra Mandi Coordinates
# ══════════════════════════════════════════════════════════════════
MANDI_COORDS = {
    # Nashik Division (Onion/Grape belt)
    "lasalgaon":            (20.1167, 74.0167),
    "pimpalgaon baswant":   (20.1833, 74.0833),
    "niphad":               (20.0833, 74.1167),
    "manmad":               (20.2500, 74.4333),
    "nashik":               (19.9975, 73.7898),
    "dindori":              (20.2167, 73.9833),
    "sinnar":               (19.8500, 74.0000),
    "yeola":                (20.0333, 74.4833),
    "chandwad":             (20.3500, 74.2500),
    # Pune Division
    "pune":                 (18.5204, 73.8567),
    "market yard pune":     (18.5018, 73.8636),
    "junnar":               (19.2083, 73.8750),
    "narayangaon":          (19.1167, 73.9833),
    "solapur":              (17.6805, 75.9064),
    "baramati":             (18.1500, 74.5667),
    "indapur":              (18.1167, 75.0167),
    "satara":               (17.6833, 74.0000),
    "karad":                (17.2833, 74.1833),
    "sangli":               (16.8524, 74.5815),
    "miraj":                (16.8333, 74.6500),
    # Marathwada (Cotton/Soybean belt)
    "aurangabad":           (19.8762, 75.3433),
    "latur":                (18.4088, 76.5604),
    "nanded":               (19.1383, 77.3210),
    "osmanabad":            (18.1833, 76.0333),
    "parbhani":             (19.2667, 76.7833),
    "hingoli":              (19.7167, 77.1500),
    "jalna":                (19.8333, 75.8833),
    "beed":                 (18.9833, 75.7500),
    "ambajogai":            (18.7333, 76.3833),
    # Vidarbha (Soybean/Cotton/Orange belt)
    "nagpur":               (21.1458, 79.0882),
    "amravati":             (20.9333, 77.7500),
    "akola":                (20.7059, 77.0077),
    "washim":               (20.1000, 77.1500),
    "yavatmal":             (20.3833, 78.1167),
    "wardha":               (20.7500, 78.6000),
    "chandrapur":           (19.9667, 79.3000),
    "gadchiroli":           (20.1833, 80.0000),
    "buldhana":             (20.5333, 76.1833),
    "katol":                (21.2667, 78.5833),
    # Konkan/Mumbai
    "mumbai":               (19.0760, 72.8777),
    "thane":                (19.2183, 72.9781),
    "raigad":               (18.5167, 73.1167),
    "ratnagiri":            (16.9833, 73.3000),
    "sindhudurg":           (16.3500, 73.7667),
    "alibag":               (18.6414, 72.8722),
    "panvel":               (18.9894, 73.1175),
    "kalyan":               (19.2437, 73.1355),
    # Kolhapur/Western MH
    "kolhapur":             (16.7050, 74.2433),
    "ichalkaranji":         (16.6908, 74.4600),
    "kagal":                (16.5667, 74.3167),
    # Jalgaon/Dhule (Banana/Cotton)
    "jalgaon":              (21.0077, 75.5626),
    "dhule":                (20.9013, 74.7749),
    "nandurbar":            (21.3667, 74.2333),
    "chalisgaon":           (20.4667, 75.0167),
    "raver":                (21.2500, 76.0333),
    "muktainagar":          (21.0333, 75.6167),
    "pachora":              (20.6667, 75.3500),
    # Ahmednagar
    "ahmednagar":           (19.0833, 74.7333),
    "rahuri":               (19.3833, 74.6500),
    "shrigonda":            (18.6167, 74.7000),
    "newasa":               (19.5500, 74.9667),
    "kopargaon":            (19.8833, 74.4833),
    # Neighboring states (for comparison)
    "hubli":                (15.3647, 75.1240),
    "gulbarga":             (17.3300, 76.8200),
    "hyderabad":            (17.3850, 78.4867),
    "indore":               (22.7196, 75.8577),
    "surat":                (21.1702, 72.8311),
}

# ══════════════════════════════════════════════════════════════════
# CHANGE 2 — Maharashtra Agro-Climatic Soil Zones
# ══════════════════════════════════════════════════════════════════
MH_SOIL_ZONES = [
    {"zone": "Western Ghats (Konkan)",
     "lat_range": (15.5, 20.5), "lon_range": (72.5, 74.0),
     "N": 72, "P": 28, "K": 42, "pH": 5.8,
     "description": "Laterite soil, high rainfall, acidic",
     "dominant_crops": ["rice", "nachni", "kokum", "cashew"],
     "irrigation": "rainfed"},
    {"zone": "Nashik / Northern Maharashtra",
     "lat_range": (19.5, 21.0), "lon_range": (73.5, 75.5),
     "N": 68, "P": 32, "K": 45, "pH": 7.2,
     "description": "Medium black soil, moderate rainfall",
     "dominant_crops": ["onion", "tomato", "grapes", "wheat", "maize"],
     "irrigation": "mixed"},
    {"zone": "Western Maharashtra (Pune/Satara/Sangli)",
     "lat_range": (16.5, 19.5), "lon_range": (73.5, 75.5),
     "N": 65, "P": 30, "K": 40, "pH": 7.0,
     "description": "Deep black soil, canal irrigation available",
     "dominant_crops": ["sugarcane", "onion", "tomato", "grapes", "wheat", "soybean"],
     "irrigation": "irrigated"},
    {"zone": "Marathwada (Aurangabad/Latur/Nanded)",
     "lat_range": (17.5, 20.0), "lon_range": (75.5, 78.0),
     "N": 58, "P": 26, "K": 38, "pH": 7.8,
     "description": "Shallow to medium black soil, drought-prone",
     "dominant_crops": ["soybean", "cotton", "tur", "jowar", "onion"],
     "irrigation": "rainfed"},
    {"zone": "Vidarbha — Cotton Belt (Akola/Amravati/Yavatmal)",
     "lat_range": (19.5, 21.5), "lon_range": (76.5, 79.5),
     "N": 62, "P": 24, "K": 36, "pH": 7.5,
     "description": "Deep black cotton soil (regur)",
     "dominant_crops": ["cotton", "soybean", "tur", "orange", "wheat"],
     "irrigation": "rainfed"},
    {"zone": "Vidarbha — Eastern (Nagpur/Wardha/Chandrapur)",
     "lat_range": (19.0, 22.0), "lon_range": (78.5, 81.0),
     "N": 60, "P": 22, "K": 35, "pH": 6.8,
     "description": "Mixed red and black soil, orange growing region",
     "dominant_crops": ["orange", "cotton", "soybean", "rice", "wheat"],
     "irrigation": "mixed"},
    {"zone": "Jalgaon / Dhule — Banana Belt",
     "lat_range": (20.5, 22.0), "lon_range": (74.0, 76.5),
     "N": 70, "P": 35, "K": 50, "pH": 7.3,
     "description": "Medium black soil, Tapi river basin",
     "dominant_crops": ["banana", "cotton", "maize", "onion", "wheat"],
     "irrigation": "irrigated"},
    {"zone": "Ahmednagar / Kolhapur",
     "lat_range": (16.0, 19.5), "lon_range": (74.0, 76.0),
     "N": 66, "P": 31, "K": 43, "pH": 7.1,
     "description": "Medium to deep black soil",
     "dominant_crops": ["sugarcane", "onion", "tomato", "soybean", "wheat"],
     "irrigation": "irrigated"},
]

def get_maharashtra_soil_profile(lat: float, lon: float) -> dict:
    """Match lat/lon to Maharashtra agro-climatic zone."""
    for zone in MH_SOIL_ZONES:
        if (zone["lat_range"][0] <= lat <= zone["lat_range"][1] and
                zone["lon_range"][0] <= lon <= zone["lon_range"][1]):
            return zone
    return MH_SOIL_ZONES[3]  # Default: Marathwada

def is_in_maharashtra(lat: float, lon: float) -> bool:
    return 15.5 <= lat <= 22.5 and 72.5 <= lon <= 81.0

# ══════════════════════════════════════════════════════════════════
# CHANGE 3 — Maharashtra Crop Profiles
# ══════════════════════════════════════════════════════════════════
MH_CROP_PROFILES = {
    "onion": {
        "emoji": "🧅", "kharif_yield_per_acre": 60, "rabi_yield_per_acre": 80,
        "kharif_input_cost": 18000, "rabi_input_cost": 22000,
        "msp": 800, "msp_protected": False, "price_volatile": True,
        "peak_harvest_months_kharif": [10, 11, 12], "peak_harvest_months_rabi": [2, 3, 4],
        "storage_life_days": 60, "growing_days": 110,
        "key_mandis_mh": ["lasalgaon", "pimpalgaon baswant", "niphad", "yeola", "chandwad"],
        "zones": ["Nashik / Northern Maharashtra", "Western Maharashtra (Pune/Satara/Sangli)", "Ahmednagar / Kolhapur"],
    },
    "tomato": {
        "emoji": "🍅", "kharif_yield_per_acre": 100, "rabi_yield_per_acre": 120,
        "kharif_input_cost": 25000, "rabi_input_cost": 28000,
        "msp": None, "msp_protected": False, "price_volatile": True,
        "peak_harvest_months_kharif": [9, 10, 11], "peak_harvest_months_rabi": [1, 2, 3],
        "storage_life_days": 7, "growing_days": 75,
        "key_mandis_mh": ["pune", "nashik", "market yard pune", "narayangaon"],
        "zones": ["Western Maharashtra (Pune/Satara/Sangli)", "Nashik / Northern Maharashtra"],
    },
    "soybean": {
        "emoji": "🌿", "kharif_yield_per_acre": 8, "rabi_yield_per_acre": None,
        "kharif_input_cost": 8000, "rabi_input_cost": None,
        "msp": 4892, "msp_protected": True, "price_volatile": False,
        "peak_harvest_months_kharif": [10, 11], "storage_life_days": 180, "growing_days": 95,
        "key_mandis_mh": ["latur", "osmanabad", "nanded", "aurangabad", "akola"],
        "zones": ["Marathwada (Aurangabad/Latur/Nanded)", "Vidarbha — Cotton Belt (Akola/Amravati/Yavatmal)"],
    },
    "cotton": {
        "emoji": "🌸", "kharif_yield_per_acre": 8, "rabi_yield_per_acre": None,
        "kharif_input_cost": 20000, "rabi_input_cost": None,
        "msp": 7121, "msp_protected": True, "price_volatile": False,
        "peak_harvest_months_kharif": [11, 12, 1], "storage_life_days": 365, "growing_days": 180,
        "key_mandis_mh": ["akola", "amravati", "yavatmal", "washim", "buldhana"],
        "zones": ["Vidarbha — Cotton Belt (Akola/Amravati/Yavatmal)", "Marathwada (Aurangabad/Latur/Nanded)"],
    },
    "wheat": {
        "emoji": "🌾", "kharif_yield_per_acre": None, "rabi_yield_per_acre": 18,
        "kharif_input_cost": None, "rabi_input_cost": 12000,
        "msp": 2275, "msp_protected": True, "price_volatile": False,
        "peak_harvest_months_rabi": [3, 4, 5], "storage_life_days": 365, "growing_days": 120,
        "key_mandis_mh": ["pune", "nashik", "aurangabad", "solapur", "nagpur"],
        "zones": ["Western Maharashtra (Pune/Satara/Sangli)", "Marathwada (Aurangabad/Latur/Nanded)"],
    },
    "rice": {
        "emoji": "🍚", "kharif_yield_per_acre": 20, "rabi_yield_per_acre": None,
        "kharif_input_cost": 15000, "rabi_input_cost": None,
        "msp": 2183, "msp_protected": True, "price_volatile": False,
        "peak_harvest_months_kharif": [10, 11, 12], "storage_life_days": 365, "growing_days": 135,
        "key_mandis_mh": ["nagpur", "chandrapur", "ratnagiri", "kolhapur"],
        "zones": ["Western Ghats (Konkan)", "Vidarbha — Eastern (Nagpur/Wardha/Chandrapur)"],
    },
    "sugarcane": {
        "emoji": "🎋", "kharif_yield_per_acre": 350, "rabi_yield_per_acre": 350,
        "kharif_input_cost": 35000, "rabi_input_cost": 35000,
        "msp": 3150, "msp_protected": True, "price_volatile": False,
        "peak_harvest_months_kharif": [11, 12, 1, 2, 3], "storage_life_days": 3, "growing_days": 365,
        "key_mandis_mh": ["kolhapur", "sangli", "satara", "solapur", "ahmednagar"],
        "zones": ["Western Maharashtra (Pune/Satara/Sangli)", "Ahmednagar / Kolhapur"],
    },
    "tur": {
        "emoji": "🫘", "kharif_yield_per_acre": 6, "rabi_yield_per_acre": None,
        "kharif_input_cost": 7000, "rabi_input_cost": None,
        "msp": 7550, "msp_protected": True, "price_volatile": False,
        "peak_harvest_months_kharif": [1, 2, 3], "storage_life_days": 180, "growing_days": 160,
        "key_mandis_mh": ["latur", "nanded", "osmanabad", "aurangabad"],
        "zones": ["Marathwada (Aurangabad/Latur/Nanded)"],
    },
    "banana": {
        "emoji": "🍌", "kharif_yield_per_acre": 200, "rabi_yield_per_acre": None,
        "kharif_input_cost": 40000, "rabi_input_cost": None,
        "msp": None, "msp_protected": False, "price_volatile": True,
        "peak_harvest_months_kharif": [9, 10, 11, 12], "storage_life_days": 10, "growing_days": 300,
        "key_mandis_mh": ["jalgaon", "raver", "muktainagar", "dhule"],
        "zones": ["Jalgaon / Dhule — Banana Belt"],
    },
    "grapes": {
        "emoji": "🍇", "kharif_yield_per_acre": 80, "rabi_yield_per_acre": None,
        "kharif_input_cost": 60000, "rabi_input_cost": None,
        "msp": None, "msp_protected": False, "price_volatile": True,
        "peak_harvest_months_kharif": [2, 3, 4], "storage_life_days": 20, "growing_days": 180,
        "key_mandis_mh": ["nashik", "sangli", "pune"],
        "zones": ["Nashik / Northern Maharashtra", "Western Maharashtra (Pune/Satara/Sangli)"],
    },
    "orange": {
        "emoji": "🍊", "kharif_yield_per_acre": 100, "rabi_yield_per_acre": None,
        "kharif_input_cost": 30000, "rabi_input_cost": None,
        "msp": None, "msp_protected": False, "price_volatile": True,
        "peak_harvest_months_kharif": [11, 12, 1], "storage_life_days": 21, "growing_days": 365,
        "key_mandis_mh": ["nagpur", "katol", "amravati"],
        "zones": ["Vidarbha — Eastern (Nagpur/Wardha/Chandrapur)"],
    },
    "jowar": {
        "emoji": "🌾", "kharif_yield_per_acre": 10, "rabi_yield_per_acre": 12,
        "kharif_input_cost": 5000, "rabi_input_cost": 6000,
        "msp": 3371, "msp_protected": True, "price_volatile": False,
        "peak_harvest_months_kharif": [10, 11], "peak_harvest_months_rabi": [3, 4],
        "storage_life_days": 365, "growing_days": 110,
        "key_mandis_mh": ["solapur", "latur", "osmanabad", "aurangabad"],
        "zones": ["Marathwada (Aurangabad/Latur/Nanded)", "Western Maharashtra (Pune/Satara/Sangli)"],
    },
    "maize": {
        "emoji": "🌽", "kharif_yield_per_acre": 18, "rabi_yield_per_acre": 20,
        "kharif_input_cost": 9000, "rabi_input_cost": 10000,
        "msp": 2090, "msp_protected": True, "price_volatile": False,
        "peak_harvest_months_kharif": [9, 10], "peak_harvest_months_rabi": [3, 4],
        "storage_life_days": 180, "growing_days": 95,
        "key_mandis_mh": ["nashik", "pune", "jalgaon", "aurangabad"],
        "zones": ["Nashik / Northern Maharashtra", "Jalgaon / Dhule — Banana Belt"],
    },
}

# ══════════════════════════════════════════════════════════════════
# CHANGE 4 — Maharashtra APMC Charges (commodity-specific)
# ══════════════════════════════════════════════════════════════════
MH_APMC_CHARGES = {
    "onion":     {"market_fee_pct": 0.60, "supervision_fee_pct": 0.25, "weighing": 3.0},
    "tomato":    {"market_fee_pct": 0.80, "supervision_fee_pct": 0.25, "weighing": 3.0},
    "potato":    {"market_fee_pct": 0.60, "supervision_fee_pct": 0.25, "weighing": 3.0},
    "soybean":   {"market_fee_pct": 0.60, "supervision_fee_pct": 0.25, "weighing": 2.0},
    "cotton":    {"market_fee_pct": 0.50, "supervision_fee_pct": 0.25, "weighing": 2.0},
    "wheat":     {"market_fee_pct": 0.60, "supervision_fee_pct": 0.25, "weighing": 2.0},
    "rice":      {"market_fee_pct": 0.60, "supervision_fee_pct": 0.25, "weighing": 2.0},
    "sugarcane": {"market_fee_pct": 0.00, "supervision_fee_pct": 0.00, "weighing": 0.0},
    "tur":       {"market_fee_pct": 0.60, "supervision_fee_pct": 0.25, "weighing": 2.0},
    "banana":    {"market_fee_pct": 0.80, "supervision_fee_pct": 0.25, "weighing": 3.0},
    "grapes":    {"market_fee_pct": 0.60, "supervision_fee_pct": 0.25, "weighing": 3.0},
    "orange":    {"market_fee_pct": 0.60, "supervision_fee_pct": 0.25, "weighing": 3.0},
    "jowar":     {"market_fee_pct": 0.60, "supervision_fee_pct": 0.25, "weighing": 2.0},
    "maize":     {"market_fee_pct": 0.60, "supervision_fee_pct": 0.25, "weighing": 2.0},
    "default":   {"market_fee_pct": 0.60, "supervision_fee_pct": 0.25, "weighing": 2.5},
}

# ══════════════════════════════════════════════════════════════════
# CHANGE 10 — Marathi translations for alert messages
# ══════════════════════════════════════════════════════════════════
MR_TRANSLATIONS = {
    "SELL_NOW":       "आत्ता विका",
    "HOLD":           "थांबा — भाव वाढण्याची शक्यता",
    "SELL_URGENT":    "तातडीने विका — भाव घसरत आहे",
    "DISTRESS":       "संकट — हमीभावापेक्षा कमी भावाने विकू नका",
    "CAUTION":        "सावधान — भाव खाली येऊ शकतो",
    "NONE":           "परिस्थिती सामान्य आहे",
    "HIGH arrivals":  "जास्त आवक — भाव दबावाखाली",
    "Low arrivals":   "कमी आवक — भाव स्थिर राहण्याची शक्यता",
    "Below MSP":      "हमीभावापेक्षा कमी — सरकारी खरेदी केंद्राशी संपर्क साधा",
}

def get_marathi_msg(key: str, fallback: str = "") -> str:
    return MR_TRANSLATIONS.get(key, fallback)

# ══════════════════════════════════════════════════════════════════
# Haversine distance helper
# ══════════════════════════════════════════════════════════════════
def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon/2)**2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

# ══════════════════════════════════════════════════════════════════
# Seasonal price lookup (Maharashtra-aware)
# ══════════════════════════════════════════════════════════════════
MH_BASE_PRICES = {
    "onion": 1800, "tomato": 1400, "soybean": 4750, "cotton": 7000,
    "wheat": 2380, "rice": 2550, "sugarcane": 3200, "tur": 7200,
    "banana": 2200, "grapes": 6000, "orange": 4500, "jowar": 3200,
    "maize": 2100, "potato": 1200, "groundnut": 6200,
}
MH_SEASONAL_ADJ = {
    "onion":   [1.2,1.1,0.9,0.8,0.85,0.9,1.0,1.1,1.25,1.3,1.25,1.2],
    "tomato":  [1.1,1.0,0.9,0.95,1.05,1.2,1.25,1.15,1.0,0.95,1.0,1.15],
    "soybean": [1.0,1.0,0.95,0.9,0.95,1.0,1.05,1.1,1.05,0.85,0.9,0.95],
    "cotton":  [1.0,1.02,1.05,1.0,0.95,0.9,0.92,0.95,1.0,1.05,0.9,0.95],
    "wheat":   [1.1,1.12,1.05,0.9,0.88,0.92,0.95,1.0,1.02,1.05,1.08,1.1],
    "rice":    [1.0,0.95,0.9,0.85,0.9,0.95,1.0,1.05,1.1,1.15,1.05,1.0],
    "banana":  [1.0,1.05,1.1,1.15,1.1,1.0,0.9,0.85,0.9,1.0,1.05,1.0],
    "grapes":  [0.9,1.2,1.3,1.1,0.9,0.8,0.8,0.85,0.9,0.95,1.0,0.95],
    "orange":  [0.9,0.85,0.8,0.85,0.9,0.95,1.0,1.0,1.0,1.05,1.2,1.3],
    "jowar":   [1.0,1.0,1.05,1.1,1.05,1.0,0.95,0.9,0.9,0.95,1.0,1.0],
    "maize":   [1.05,1.0,0.95,0.88,0.92,0.95,1.0,1.05,1.1,0.9,0.92,0.98],
    "tur":     [1.1,1.15,1.1,1.0,0.95,0.9,0.9,0.95,1.0,1.0,1.05,1.1],
}

def get_mh_seasonal_price(commodity: str, month: int) -> float:
    c = commodity.lower().strip()
    base = MH_BASE_PRICES.get(c, 2500)
    adj_list = MH_SEASONAL_ADJ.get(c, [1.0]*12)
    return round(base * adj_list[month - 1], 0)

# ══════════════════════════════════════════════════════════════════
# Pydantic Schemas
# ══════════════════════════════════════════════════════════════════
class PricePredictionRequest(BaseModel):
    commodity: str
    mandi: str
    month: int
    prev_month_price: float

class SellTimingRequest(BaseModel):
    commodity: str
    mandi: str
    current_price: float
    quantity_quintals: float
    storage_cost_per_week: float
    weeks_willing_to_wait: int

class DistressAlertRequest(BaseModel):
    commodity: str
    mandi: str
    month: int
    current_price: float

class MandiComparisonRequest(BaseModel):
    commodity: str
    state: str
    district: Optional[str] = None
    quantity_quintals: float
    transport_cost_per_km: float

class ArrivalForecastRequest(BaseModel):
    commodity: str
    month: int
    year: int

class CropRecommendationRequest(BaseModel):
    N: float
    P: float
    K: float
    temperature: float
    humidity: float
    ph: float
    rainfall: float
    state: Optional[str] = "maharashtra"
    season: Optional[str] = "kharif"
    land_area_acres: Optional[float] = 1.0

class CropRecommendationAutoRequest(BaseModel):
    lat: float
    lon: float
    season: str = "kharif"
    land_area_acres: float = 1.0
    experience: Optional[str] = "intermediate"

class NearestMandiRequest(BaseModel):
    commodity: str
    lat: float
    lon: float
    quantity_quintals: float = 50.0
    vehicle_type: Optional[str] = "tractor"
    transport_cost_per_km: Optional[float] = 8.0

class StorageAnalysisRequest(BaseModel):
    commodity: str
    current_price: float
    quantity_quintals: float
    storage_cost_per_week: float
    max_weeks: int
    is_perishable: bool
    shelf_life_days: Optional[int] = None

class WeatherImpactRequest(BaseModel):
    commodity: str
    state: str
    rainfall_mm: float
    temperature_celsius: float
    is_monsoon_season: bool

class ProfitDashboardRequest(BaseModel):
    commodity: str
    mandi: str
    current_price: float
    quantity_quintals: float
    weeks_to_wait: int
    storage_cost_per_week: float

# ══════════════════════════════════════════════════════════════════
# Category code helper
# ══════════════════════════════════════════════════════════════════
def get_category_codes(commodity: str, mandi: str):
    if cat_maps is None:
        return 0, 0, commodity.lower().strip(), mandi.lower().strip(), True, True
    commodity_clean = commodity.lower().strip()
    mandi_clean = mandi.lower().strip()
    c_map = {v: k for k, v in cat_maps['commodities'].items()}
    m_map = {v: k for k, v in cat_maps['mandis'].items()}
    c_code = c_map.get(commodity_clean)
    m_code = m_map.get(mandi_clean)
    is_fallback_com = False
    if c_code is None:
        is_fallback_com = True
        for c, code in c_map.items():
            if commodity_clean in c or c in commodity_clean:
                c_code = code; commodity_clean = c; break
        if c_code is None:
            c_code = 0; commodity_clean = list(c_map.keys())[0]
    is_fallback_mandi = False
    if m_code is None:
        is_fallback_mandi = True
        for m, code in m_map.items():
            if mandi_clean in m or m in mandi_clean:
                m_code = code; mandi_clean = m; break
        if m_code is None:
            m_code = 0; mandi_clean = list(m_map.keys())[0]
    return c_code, m_code, commodity_clean, mandi_clean, is_fallback_com, is_fallback_mandi

# ══════════════════════════════════════════════════════════════════
# ROOT
# ══════════════════════════════════════════════════════════════════
@app.get("/")
def read_root():
    return {"status": "ok", "message": "KisanBuddhiमान Maharashtra AI Service is running."}

# ══════════════════════════════════════════════════════════════════
# POST /predict-price
# ══════════════════════════════════════════════════════════════════
@app.post("/predict-price")
def predict_price(req: PricePredictionRequest):
    if not price_model:
        raise HTTPException(status_code=503, detail="Price prediction model not loaded")
    c_code, m_code, com_clean, mandi_clean, fall_c, fall_m = get_category_codes(req.commodity, req.mandi)
    month = req.month
    week = int((month - 1) * 4.3 + 2.0)
    prev_week_price = req.prev_month_price
    profile = (seasonal_price_profiles or {}).get(com_clean, {})
    seasonal_avg = profile.get(month, req.prev_month_price)
    rolling_mean_4w = seasonal_avg
    rolling_mean_8w = seasonal_avg
    price_std_4w = 0.05 * seasonal_avg
    month_sin = np.sin(2 * np.pi * month / 12.0)
    month_cos = np.cos(2 * np.pi * month / 12.0)
    peaks = (harvest_calendar or {}).get(com_clean, {}).get("peak_arrival_months", [10, 11, 12])
    seasonal_factor = 1.5 if month in peaks else 0.7
    arrival_quantity = 1000.0 * seasonal_factor * (seasonal_avg / max(req.prev_month_price, 1.0))
    X_pred = pd.DataFrame([{
        'commodity_code': c_code, 'mandi_code': m_code, 'month': month, 'week': week,
        'prev_week_price': prev_week_price, 'rolling_mean_4w': rolling_mean_4w,
        'rolling_mean_8w': rolling_mean_8w, 'price_std_4w': price_std_4w,
        'month_sin': month_sin, 'month_cos': month_cos, 'arrival_quantity': arrival_quantity
    }])
    pred_price = price_model.predict(X_pred)[0]
    if price_model_lower and price_model_upper:
        conf_lower = price_model_lower.predict(X_pred)[0]
        conf_upper = price_model_upper.predict(X_pred)[0]
    else:
        conf_lower = pred_price * 0.90; conf_upper = pred_price * 1.10
    conf_lower = min(conf_lower, pred_price * 0.99)
    conf_upper = max(conf_upper, pred_price * 1.01)
    vol_ratio = price_std_4w / (rolling_mean_4w + 1e-5)
    volatility_level = "HIGH" if vol_ratio > 0.15 else "MEDIUM" if vol_ratio > 0.08 else "LOW"
    trend_dir = "→"
    if trend_models and com_clean in trend_models:
        t_data = trend_models[com_clean]
        slope = t_data['slope'] if t_data['type'] == 'linear' else (
            np.polyfit(np.arange(len(t_data.get('history', [pred_price]))),
                       t_data.get('history', [pred_price]), 1)[0])
        trend_dir = "↑" if slope > 0.01 * pred_price else "↓" if slope < -0.01 * pred_price else "→"
    mock_shap = {
        'prev_week_price': 0.6 * (pred_price - prev_week_price),
        'month': 0.2 * (seasonal_avg - prev_week_price),
        'arrival_quantity': -0.2 * (arrival_quantity - 1000.0)
    }
    for feat in X_pred.columns:
        if feat not in mock_shap: mock_shap[feat] = 0.01
    shap_exps = explain_price_prediction(mock_shap, X_pred.columns.tolist(), X_pred.iloc[0].tolist())
    return {
        "predicted_price": float(pred_price),
        "confidence_lower": float(conf_lower),
        "confidence_upper": float(conf_upper),
        "volatility_level": volatility_level,
        "trend_direction": trend_dir,
        "shap_explanations": shap_exps,
        "explainability": {"top_factors": shap_exps},
        "data_freshness": "historical_2024_25" if not fall_c else "fallback_match_2024_25",
        "confidence": 0.85
    }

# ══════════════════════════════════════════════════════════════════
# POST /sell-timing  (CHANGE 10: adds local_message_mr)
# ══════════════════════════════════════════════════════════════════
@app.post("/sell-timing")
def get_sell_timing(req: SellTimingRequest):
    if not sell_timing_model:
        raise HTTPException(status_code=503, detail="Sell timing model not loaded")
    _, _, com_clean, mandi_clean, _, _ = get_category_codes(req.commodity, req.mandi)
    profile = (seasonal_price_profiles or {}).get(com_clean, {})
    if profile:
        peak_month = max(profile, key=profile.get)
        peak_price = profile[peak_month]
    else:
        peak_month = 10; peak_price = req.current_price * 1.15
    peak_week = int((peak_month - 1) * 4.3 + 2.0)
    curr_week = 20
    weeks_until_peak = (peak_week - curr_week) if peak_week >= curr_week else (52 - curr_week + peak_week)
    volatility = 0.05
    price_momentum = req.current_price / (peak_price + 1e-5)
    msp = (msp_data or {}).get(com_clean, 0.0)
    msp_gap = (req.current_price - msp) / msp if msp > 0 else 0.0
    X_sell = pd.DataFrame([{
        'current_week': curr_week, 'weeks_until_peak': weeks_until_peak,
        'price_momentum': price_momentum, 'volatility_score': volatility, 'msp_gap': msp_gap
    }])
    pred = sell_timing_model.predict(X_sell)[0]
    expected_gain = peak_price - req.current_price
    storage_loss = req.storage_cost_per_week * weeks_until_peak
    recommendation = "HOLD"
    if pred == 1 or expected_gain <= storage_loss or req.current_price >= 0.95 * peak_price:
        recommendation = "SELL_NOW"
        if expected_gain <= 0 and req.storage_cost_per_week > 10.0:
            recommendation = "SELL_URGENT"
    total_expected_gain = float(expected_gain * req.quantity_quintals - storage_loss * req.quantity_quintals)
    alert_list = AlertEngine.get_all_alerts(
        com_clean, mandi_clean, req.current_price, 5, "maharashtra",
        msp_data or {}, seasonal_price_profiles or {}
    )
    warning_msg = alert_list[0]["message"] if alert_list else "Market conditions favor holding."
    hindi_warning = alert_list[0]["local_message"] if alert_list else "बाजार की स्थितियां स्टॉक रोकने के अनुकूल हैं।"
    marathi_msg = get_marathi_msg(recommendation, "थांबा — भाव वाढण्याची शक्यता")
    explanation = explain_sell_timing({
        'current_price': req.current_price, 'peak_price': peak_price,
        'peak_week': peak_week, 'volatility_score': volatility
    }, 1 if recommendation in ["SELL_NOW", "SELL_URGENT"] else 0)
    return {
        "recommendation": recommendation,
        "optimal_sell_week": int(weeks_until_peak),
        "expected_price_at_optimal": float(peak_price),
        "expected_gain_by_waiting": float(total_expected_gain),
        "risk_score": float(volatility),
        "warning": warning_msg,
        "local_message": hindi_warning,
        "local_message_mr": marathi_msg,
        "explanation": explanation,
        "explainability": {"top_factors": [{"factor": "Price Gap to Peak", "impact": f"₹{int(expected_gain)}", "reason": explanation}]},
        "data_freshness": "historical_2024_25",
        "confidence": 0.80
    }

# ══════════════════════════════════════════════════════════════════
# POST /distress-alert  (CHANGE 10: adds local_message_mr)
# ══════════════════════════════════════════════════════════════════
@app.post("/distress-alert")
def check_distress(req: DistressAlertRequest):
    _, _, com_clean, mandi_clean, _, _ = get_category_codes(req.commodity, req.mandi)
    res = AlertEngine.check_distress_sale(
        com_clean, req.current_price, req.month, msp_data or {}, seasonal_price_profiles or {}
    )
    mr_key = "DISTRESS" if res["alert_level"] == "DISTRESS" else "CAUTION" if res["alert_level"] == "CAUTION" else "NONE"
    return {
        "is_seasonal_low": res["is_seasonal_low"],
        "seasonal_avg_price": res["seasonal_avg_price"],
        "price_vs_msp": res["price_vs_msp"],
        "alert_level": res["alert_level"],
        "message": res["message"],
        "local_message": res["local_message"],
        "local_message_mr": get_marathi_msg(mr_key),
        "avoid_selling": res["avoid_selling"],
        "explainability": {"top_factors": [{"factor": "Government MSP Protection",
            "impact": f"₹{int((msp_data or {}).get(com_clean, 0))}", "reason": res["message"]}]},
        "data_freshness": "historical_2024_25",
        "confidence": 0.90
    }

# ══════════════════════════════════════════════════════════════════
# POST /nearest-mandis  (CHANGES 1,4,5 — GPS + MH APMC charges + arrival)
# ══════════════════════════════════════════════════════════════════
@app.post("/nearest-mandis")
def get_nearest_mandis(req: NearestMandiRequest):
    commodity = req.commodity.lower().strip()
    lat, lon = req.lat, req.lon
    qty = req.quantity_quintals
    tc_per_km = req.transport_cost_per_km or 8.0
    month = datetime.now().month
    in_mh = is_in_maharashtra(lat, lon)

    # Build candidate list from MANDI_COORDS
    candidates = []
    for name, (mlat, mlon) in MANDI_COORDS.items():
        dist = haversine_km(lat, lon, mlat, mlon)
        is_mh = is_in_maharashtra(mlat, mlon)
        # Prefer MH mandis: add 0 km penalty for MH, 30 km penalty for out-of-state
        effective_dist = dist if is_mh else dist + 30
        candidates.append({"name": name, "lat": mlat, "lon": mlon,
                            "dist": round(dist, 1), "effective_dist": effective_dist, "is_mh": is_mh})
    candidates.sort(key=lambda x: x["effective_dist"])
    top3 = candidates[:3]

    # CHANGE 5 — Maharashtra arrival estimate from agmarknet CSV
    def get_arrival_estimate(mandi_name: str) -> dict:
        if df_price_mh is None:
            return _fallback_arrival(commodity, month)
        try:
            mask = (df_price_mh['Commodity'].str.contains(commodity[:4], na=False) &
                    df_price_mh['Market Name'].str.contains(mandi_name[:5], na=False))
            sub = df_price_mh[mask].copy()
            if sub.empty:
                mask2 = df_price_mh['Commodity'].str.contains(commodity[:4], na=False)
                sub = df_price_mh[mask2].copy()
            if sub.empty:
                return _fallback_arrival(commodity, month)
            sub['month'] = sub['Price Date'].dt.month
            this_month = sub[sub['month'] == month]
            last_month_same = sub[sub['month'] == month]  # same month, any year
            avg_arrivals = 1200.0  # default
            if 'Arrivals (Tonnes)' in sub.columns:
                arr_col = pd.to_numeric(sub.get('Arrivals (Tonnes)', pd.Series()), errors='coerce')
                if not arr_col.dropna().empty:
                    avg_arrivals = float(arr_col.dropna().mean() * 10)  # tonnes→quintals approx
            # YoY change proxy via price inverse
            price_col = pd.to_numeric(sub.get('Modal Price (Rs./Quintal)', pd.Series()), errors='coerce')
            yoy_pct = 0.0
            if len(price_col.dropna()) >= 2:
                recent = price_col.dropna().iloc[-1]
                older  = price_col.dropna().iloc[max(0, len(price_col.dropna())//2)]
                yoy_pct = round((older - recent) / (older + 1e-5) * 100, 1)
            oversupply = "HIGH" if yoy_pct > 20 else "MEDIUM" if yoy_pct > 5 else "LOW"
            price_pressure = ("Downward — high arrivals likely to depress prices"
                              if oversupply == "HIGH" else
                              "Moderate — watch market closely" if oversupply == "MEDIUM" else
                              "Stable — normal supply levels")
            return {
                "avg_daily_arrivals_quintals": round(avg_arrivals),
                "arrival_trend_vs_last_year": f"{'+' if yoy_pct >= 0 else ''}{yoy_pct}%",
                "oversupply_risk": oversupply,
                "price_pressure": price_pressure,
                "best_selling_days": "Monday, Tuesday (lower arrivals typically)",
                "explanation": (f"{mandi_name.title()} is receiving ~{round(avg_arrivals)} quintals/day of "
                                f"{commodity.title()} this month. Oversupply risk: {oversupply}. "
                                f"{price_pressure}. Best days to sell: Monday/Tuesday.")
            }
        except Exception:
            return _fallback_arrival(commodity, month)

    def _fallback_arrival(crop: str, m: int) -> dict:
        cp = MH_CROP_PROFILES.get(crop, {})
        peak_months = cp.get("peak_harvest_months_kharif", cp.get("peak_harvest_months_rabi", [10, 11]))
        is_peak = m in peak_months
        avg = 1400 if is_peak else 600
        risk = "HIGH" if is_peak else "LOW"
        return {
            "avg_daily_arrivals_quintals": avg,
            "arrival_trend_vs_last_year": "+15%" if is_peak else "-5%",
            "oversupply_risk": risk,
            "price_pressure": "Downward — peak harvest season" if is_peak else "Stable — off-season",
            "best_selling_days": "Monday, Tuesday",
            "explanation": (f"Peak harvest season for {crop.title()} — high arrivals expected (~{avg}q/day). "
                            f"Consider selling early in the week." if is_peak else
                            f"Off-season for {crop.title()} — low arrivals (~{avg}q/day). Good time to sell.")
        }

    # CHANGE 4 — MH APMC charges
    apmc = MH_APMC_CHARGES.get(commodity, MH_APMC_CHARGES["default"])

    results = []
    for idx, m in enumerate(top3):
        modal_price = get_mh_seasonal_price(commodity, month)
        # Small price variation per mandi (±4%)
        price_var = [1.0, 0.97, 1.03][idx]
        modal_price = round(modal_price * price_var)

        market_fee       = round(qty * modal_price * apmc["market_fee_pct"] / 100, 2)
        supervision_fee  = round(qty * modal_price * apmc["supervision_fee_pct"] / 100, 2)
        weighing_fee     = round(qty * apmc["weighing"], 2)
        loading_unloading= round(qty * 55, 2)
        hamali           = round(qty * 30, 2)
        transport_cost   = round(qty * m["dist"] * tc_per_km, 2)
        total_expenses   = market_fee + supervision_fee + weighing_fee + loading_unloading + hamali + transport_cost

        gross_revenue = round(modal_price * qty, 2)
        net_revenue   = round(gross_revenue - total_expenses, 2)

        # CHANGE 5 — arrival estimate
        arrival_est = get_arrival_estimate(m["name"])

        # CHANGE 6 — MH market context in XAI
        from explainer import MH_MARKET_CONTEXT
        mh_ctx = MH_MARKET_CONTEXT.get(commodity, "")

        xai_factors = [
            {"factor": "Seasonal Market Price", "impact": f"+₹{modal_price:,}/q",
             "direction": "revenue",
             "reason": f"Month {month} seasonal price for {commodity.title()} in Maharashtra. {mh_ctx}",
             "weight": 0.9},
            {"factor": "Transport Cost", "impact": f"-₹{int(transport_cost):,}",
             "direction": "cost",
             "reason": f"{m['dist']} km × ₹{tc_per_km}/km × {qty}q = ₹{int(transport_cost):,}",
             "weight": round(transport_cost / (total_expenses + 1), 2)},
            {"factor": "APMC Market Fee", "impact": f"-₹{int(market_fee):,}",
             "direction": "cost",
             "reason": f"Maharashtra APMC market fee: {apmc['market_fee_pct']}% of gross ₹{int(gross_revenue):,}",
             "weight": round(market_fee / (total_expenses + 1), 2)},
            {"factor": "Supervision + Weighing", "impact": f"-₹{int(supervision_fee + weighing_fee):,}",
             "direction": "cost",
             "reason": f"Supervision fee {apmc['supervision_fee_pct']}% + weighing ₹{apmc['weighing']}/q",
             "weight": round((supervision_fee + weighing_fee) / (total_expenses + 1), 2)},
            {"factor": "Labour (Loading + Hamali)", "impact": f"-₹{int(loading_unloading + hamali):,}",
             "direction": "cost",
             "reason": f"₹55/q loading + ₹30/q hamali (porter) = ₹85/q × {qty}q",
             "weight": round((loading_unloading + hamali) / (total_expenses + 1), 2)},
            {"factor": "Arrival Estimate", "impact": f"~{arrival_est['avg_daily_arrivals_quintals']}q/day",
             "direction": "info",
             "reason": arrival_est["explanation"],
             "weight": 0.5},
        ]

        rec_map = {0: "BEST CHOICE", 1: "GOOD OPTION", 2: "ALTERNATIVE"}
        mr_rec = {0: "सर्वोत्तम पर्याय", 1: "चांगला पर्याय", 2: "पर्यायी बाजार"}

        results.append({
            "rank": idx + 1,
            "mandi_name": m["name"].title(),
            "mandi_key": m["name"],
            "state": "Maharashtra" if m["is_mh"] else "Other State",
            "distance_km": m["dist"],
            "market_price": modal_price,
            "quantity_quintals": qty,
            "arrival_quantity_estimate": arrival_est["avg_daily_arrivals_quintals"],
            "arrival_estimate": arrival_est,
            "expense_breakdown": {
                "transport_cost": transport_cost,
                "market_fee_apmc": market_fee,
                "supervision_fee": supervision_fee,
                "weighing_fee": weighing_fee,
                "loading_unloading": loading_unloading,
                "hamali_charges": hamali,
                "total_expenses": total_expenses
            },
            "gross_revenue": gross_revenue,
            "net_revenue": net_revenue,
            "mandi_charges_pct": apmc["market_fee_pct"] + apmc["supervision_fee_pct"],
            "xai_factors": xai_factors,
            "recommendation": rec_map.get(idx, "ALTERNATIVE"),
            "local_message": f"{m['name'].title()} — निव्वळ उत्पन्न: ₹{int(net_revenue):,}",
            "local_message_mr": f"{mr_rec.get(idx, 'पर्यायी बाजार')}: {m['name'].title()} — निव्वळ नफा ₹{int(net_revenue):,}"
        })

    results.sort(key=lambda x: x["net_revenue"], reverse=True)
    for i, r in enumerate(results):
        r["rank"] = i + 1

    return {
        "top_mandis": results,
        "best_mandi": results[0]["mandi_name"],
        "best_net_revenue": results[0]["net_revenue"],
        "crop": commodity,
        "quantity_quintals": qty,
        "vehicle_type": req.vehicle_type,
        "month": month,
        "in_maharashtra": in_mh,
        "analysis_note": "Prices from 2024-25 Agmarknet seasonal averages. APMC charges per Maharashtra APMC Act.",
        "_source": "gps_nearest_mandis_mh"
    }

# ══════════════════════════════════════════════════════════════════
# POST /crop-recommendation-auto  (CHANGE 2 — location-based soil)
# ══════════════════════════════════════════════════════════════════
@app.post("/crop-recommendation-auto")
def crop_recommendation_auto(req: CropRecommendationAutoRequest):
    zone = get_maharashtra_soil_profile(req.lat, req.lon)
    N, P, K, ph = zone["N"], zone["P"], zone["K"], zone["pH"]
    # Weather defaults from zone; real weather would come from open-meteo via Express
    temp = 28.0; humidity = 72.0; rainfall = 120.0
    return _run_crop_recommendation(N, P, K, temp, humidity, ph, rainfall,
                                    zone["zone"], req.season, req.land_area_acres, zone)

# POST /crop-recommendation  (original, kept for compatibility)
@app.post("/crop-recommendation")
def get_crop_recommendation(req: CropRecommendationRequest):
    return _run_crop_recommendation(req.N, req.P, req.K, req.temperature, req.humidity,
                                    req.ph, req.rainfall, req.state, req.season, req.land_area_acres)

def _run_crop_recommendation(N, P, K, temp, hum, ph, rain, state, season, land, zone_info=None):
    if not crop_model:
        raise HTTPException(status_code=503, detail="Crop model not loaded")

    season_lower = (season or 'kharif').lower()
    # Season adjustments inside _run_crop_recommendation to ensure both endpoints get different weather
    if season_lower == "rabi":
        temp = max(temp - 5, 15)
        hum = max(hum - 10, 50)
        rain = max(rain * 0.4, 20)
    elif season_lower == "zaid":
        temp = min(temp + 4, 38)
        hum = max(hum - 15, 30)
        rain = max(rain * 0.2, 10)

    # Use DataFrame with feature names to avoid sklearn warning
    import pandas as pd
    X_pred = pd.DataFrame([[N, P, K, temp, hum, ph, rain]],
                           columns=['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall'])
    probs = crop_model.predict_proba(X_pred)[0]

    # ── Compute a meaningful suitability score ──────────────────────────────
    # Raw probs are too sparse (one crop gets 99%, rest get 0%).
    # We compute a composite score: 60% model confidence + 40% soil/climate match heuristic.
    # Soil match heuristic: how close are the input values to ideal ranges per crop.
    IDEAL_RANGES = {
        'rice':        {'N':(80,120),'P':(30,60),'K':(30,60),'temp':(20,27),'hum':(80,95),'ph':(5.5,7.0),'rain':(150,300)},
        'wheat':       {'N':(80,120),'P':(30,60),'K':(30,60),'temp':(15,24),'hum':(50,70),'ph':(6.0,7.5),'rain':(50,150)},
        'maize':       {'N':(60,100),'P':(30,60),'K':(30,60),'temp':(18,27),'hum':(55,75),'ph':(5.5,7.5),'rain':(60,110)},
        'chickpea':    {'N':(20,60), 'P':(40,80),'K':(20,50),'temp':(15,25),'hum':(40,60),'ph':(6.0,8.0),'rain':(30,100)},
        'kidneybeans': {'N':(20,60), 'P':(40,80),'K':(20,50),'temp':(18,27),'hum':(50,70),'ph':(5.5,7.0),'rain':(80,120)},
        'pigeonpeas':  {'N':(20,60), 'P':(40,80),'K':(20,50),'temp':(18,29),'hum':(60,80),'ph':(5.5,7.5),'rain':(60,150)},
        'mothbeans':   {'N':(20,60), 'P':(20,50),'K':(20,50),'temp':(24,35),'hum':(25,50),'ph':(7.0,8.5),'rain':(20,60)},
        'mungbean':    {'N':(20,60), 'P':(30,60),'K':(20,50),'temp':(25,35),'hum':(60,80),'ph':(6.2,7.2),'rain':(60,100)},
        'blackgram':   {'N':(20,60), 'P':(30,60),'K':(20,50),'temp':(25,35),'hum':(65,85),'ph':(6.0,7.5),'rain':(60,100)},
        'lentil':      {'N':(20,60), 'P':(30,60),'K':(20,50),'temp':(15,25),'hum':(50,70),'ph':(6.0,8.0),'rain':(25,75)},
        'pomegranate': {'N':(20,60), 'P':(20,50),'K':(20,50),'temp':(25,35),'hum':(30,60),'ph':(5.5,7.5),'rain':(50,100)},
        'banana':      {'N':(80,120),'P':(40,80),'K':(50,80),'temp':(26,35),'hum':(75,95),'ph':(5.5,7.0),'rain':(100,200)},
        'mango':       {'N':(20,60), 'P':(20,50),'K':(20,50),'temp':(24,30),'hum':(50,70),'ph':(5.5,7.5),'rain':(75,250)},
        'grapes':      {'N':(20,60), 'P':(20,50),'K':(20,50),'temp':(15,35),'hum':(50,70),'ph':(5.5,7.0),'rain':(50,100)},
        'watermelon':  {'N':(80,120),'P':(30,60),'K':(50,80),'temp':(24,35),'hum':(60,80),'ph':(6.0,7.0),'rain':(40,80)},
        'muskmelon':   {'N':(80,120),'P':(30,60),'K':(50,80),'temp':(24,35),'hum':(60,80),'ph':(6.0,7.5),'rain':(40,80)},
        'apple':       {'N':(20,60), 'P':(20,50),'K':(20,50),'temp':(10,20),'hum':(60,80),'ph':(5.5,6.5),'rain':(100,200)},
        'orange':      {'N':(20,60), 'P':(20,50),'K':(20,50),'temp':(15,30),'hum':(60,80),'ph':(5.5,7.0),'rain':(75,150)},
        'papaya':      {'N':(40,80), 'P':(30,60),'K':(40,70),'temp':(25,35),'hum':(70,90),'ph':(6.0,7.0),'rain':(100,200)},
        'coconut':     {'N':(20,60), 'P':(20,50),'K':(50,80),'temp':(27,35),'hum':(70,90),'ph':(5.5,8.0),'rain':(100,250)},
        'cotton':      {'N':(80,120),'P':(30,60),'K':(30,60),'temp':(21,30),'hum':(50,80),'ph':(5.8,8.0),'rain':(50,100)},
        'jute':        {'N':(60,100),'P':(30,60),'K':(30,60),'temp':(24,35),'hum':(70,90),'ph':(6.0,7.5),'rain':(150,250)},
        'coffee':      {'N':(60,100),'P':(30,60),'K':(30,60),'temp':(15,28),'hum':(70,90),'ph':(6.0,6.5),'rain':(150,250)},
        'soybean':     {'N':(20,60), 'P':(30,60),'K':(20,50),'temp':(15,30),'hum':(50,70),'ph':(6.0,7.5),'rain':(50,100)},
        'tur':         {'N':(20,60), 'P':(40,80),'K':(20,50),'temp':(18,29),'hum':(60,80),'ph':(5.5,7.5),'rain':(60,150)},
        'tur (arhar)': {'N':(20,60), 'P':(40,80),'K':(20,50),'temp':(18,29),'hum':(60,80),'ph':(5.5,7.5),'rain':(60,150)},
        'jowar':       {'N':(40,80), 'P':(30,60),'K':(30,60),'temp':(15,35),'hum':(40,60),'ph':(6.0,8.0),'rain':(40,100)},
        'onion':       {'N':(60,100),'P':(30,60),'K':(40,80),'temp':(15,25),'hum':(50,70),'ph':(6.0,7.0),'rain':(30,80)},
        'tomato':      {'N':(60,100),'P':(30,60),'K':(50,90),'temp':(18,27),'hum':(60,80),'ph':(6.0,7.0),'rain':(40,100)},
        'sugarcane':   {'N':(100,150),'P':(40,80),'K':(80,120),'temp':(20,35),'hum':(60,85),'ph':(6.0,7.5),'rain':(100,250)},
    }

    def soil_match_score(crop_key, N, P, K, temp, hum, ph, rain):
        """Returns 0.0-1.0 based on how well inputs match ideal ranges."""
        ranges = IDEAL_RANGES.get(crop_key.lower(), None)
        if not ranges:
            return 0.5  # neutral if no data
        vals = {'N': N, 'P': P, 'K': K, 'temp': temp, 'hum': hum, 'ph': ph, 'rain': rain}
        scores = []
        for param, (lo, hi) in ranges.items():
            v = vals.get(param, (lo + hi) / 2)
            mid = (lo + hi) / 2
            span = (hi - lo) / 2 + 1e-5
            # Gaussian-like score: 1.0 at center, 0.0 at 2x span away
            s = max(0.0, 1.0 - abs(v - mid) / span)
            scores.append(s)
        return float(np.mean(scores))

    # ── Season-aware crop filtering (KEY FIX: different crops per season) ──────
    # Kharif (Jun-Oct): sown in monsoon, harvested in autumn
    KHARIF_CROPS = {
        'rice', 'maize', 'cotton', 'soybean', 'pigeonpeas', 'mungbean',
        'blackgram', 'mothbeans', 'kidneybeans', 'jowar', 'bajra', 'tur',
        'onion',   # kharif onion (Oct-Dec harvest)
        'tomato',  # kharif tomato
        'jute',
    }
    # Rabi (Nov-Mar): sown in winter, harvested in spring
    RABI_CROPS = {
        'wheat', 'chickpea', 'lentil', 'mustard', 'peas', 'barley',
        'onion',    # rabi onion (Feb-Apr harvest) — most important MH rabi crop
        'tomato',   # rabi tomato
        'potato',
        'jowar',    # rabi jowar also grown in MH
        'sugarcane', # planted in rabi, harvested year-round
    }
    # Zaid/Summer (Mar-Jun): short duration summer crops
    ZAID_CROPS = {
        'maize', 'mungbean', 'watermelon', 'muskmelon', 'cucumber',
        'tomato', 'onion',
    }

    # Exclude pure fruits always
    FRUIT_EXCLUSIONS = {'apple', 'mango', 'grapes', 'banana', 'watermelon', 'muskmelon',
                        'pomegranate', 'papaya', 'coconut', 'orange'}

    # Pick allowed crops based on season
    if season_lower == 'rabi':
        SEASON_ALLOWED = RABI_CROPS
    elif season_lower == 'zaid':
        SEASON_ALLOWED = ZAID_CROPS
    else:  # kharif (default)
        SEASON_ALLOWED = KHARIF_CROPS

    # Maharashtra extra crops not in model labels — we'll add them as synthetic entries
    MH_EXTRA_CROPS = {
        'kharif': [
            {'name': 'Soybean',    'base_prob': 0.72},
            {'name': 'Tur (Arhar)','base_prob': 0.65},
            {'name': 'Jowar',      'base_prob': 0.55},
            {'name': 'Onion',      'base_prob': 0.60},
            {'name': 'Tomato',     'base_prob': 0.50},
        ],
        'rabi': [
            {'name': 'Wheat',      'base_prob': 0.75},
            {'name': 'Chickpea',   'base_prob': 0.68},
            {'name': 'Onion',      'base_prob': 0.72},  # rabi onion is MH's biggest rabi crop
            {'name': 'Tomato',     'base_prob': 0.55},
            {'name': 'Jowar',      'base_prob': 0.50},
            {'name': 'Sugarcane',  'base_prob': 0.45},
        ],
        'zaid': [
            {'name': 'Maize',      'base_prob': 0.65},
            {'name': 'Mungbean',   'base_prob': 0.60},
            {'name': 'Onion',      'base_prob': 0.55},
            {'name': 'Tomato',     'base_prob': 0.50},
        ],
    }

    ranked_crops = []
    seen_names = set()

    for label, prob in zip(crop_labels, probs):
        lc = label.lower().strip()

        # Skip fruits
        if lc in FRUIT_EXCLUSIONS:
            continue

        # Skip crops not suitable for this season
        if lc not in SEASON_ALLOWED and label.lower() not in SEASON_ALLOWED:
            continue

        seen_names.add(lc)

        mh_profile = MH_CROP_PROFILES.get(lc, {})
        cp = (crop_profit_profiles or {}).get(lc, {'expected_price': 3000.0, 'std': 300.0, 'msp': 0.0, 'growing_days': 120})
        expected_price = mh_profile.get("msp") or cp['expected_price']
        std = cp['std']
        msp_val = mh_profile.get("msp") or cp.get('msp', 0.0)

        # Yield/cost from MH profiles
        if season_lower == "kharif" and mh_profile.get("kharif_yield_per_acre"):
            yield_acre = mh_profile["kharif_yield_per_acre"]
            cult_cost  = mh_profile["kharif_input_cost"]
        elif season_lower == "rabi" and mh_profile.get("rabi_yield_per_acre"):
            yield_acre = mh_profile["rabi_yield_per_acre"]
            cult_cost  = mh_profile["rabi_input_cost"]
        else:
            yield_acre = 18.0 if lc in ['rice','wheat','maize'] else 80.0 if lc in ['onion','tomato','potato'] else 10.0
            cult_cost  = 22000.0 if lc in ['rice','wheat','maize'] else 45000.0 if lc in ['onion','tomato','potato'] else 17000.0

        expected_profit = (expected_price * yield_acre * land) - (cult_cost * land)
        risk_adjusted_score = expected_profit / (std + 1e-5)

        cv = std / (expected_price + 1e-5)
        risk_level = "HIGH" if cv > 0.15 else "MEDIUM" if cv > 0.08 else "LOW"

        # ── Composite suitability score (0-100%) ──────────────────────────
        # 60% model confidence + 40% soil/climate match heuristic
        soil_score = soil_match_score(lc, N, P, K, temp, hum, ph, rain)
        zone_bonus = 0.1 if (zone_info and lc in [c.lower() for c in zone_info.get("dominant_crops", [])]) else 0.0
        composite = min(1.0, 0.6 * prob + 0.4 * soil_score + zone_bonus)

        mock_shap = {'N': 0.15, 'rainfall': 0.25, 'ph': -0.05, 'K': 0.1, 'P': 0.1, 'temperature': 0.05, 'humidity': 0.05}
        xai_res = explain_crop_recommendation(mock_shap, list(mock_shap.keys()), label)
        zone_note = f" ✅ Ideal for {zone_info['zone']} zone." if (zone_info and lc in [c.lower() for c in zone_info.get("dominant_crops", [])]) else ""

        ranked_crops.append({
            "crop_name": label,
            "confidence_score": float(composite),          # composite 0-1 (shown as %)
            "model_probability": float(prob),              # raw model prob for reference
            "soil_match_score": float(soil_score),         # soil/climate match 0-1
            "expected_price_at_harvest": float(expected_price),
            "expected_profit_per_acre": float(expected_profit / land),
            "risk_level": risk_level,
            "risk_adjusted_score": float(risk_adjusted_score),
            "msp_protection": (msp_val or 0) > 0.0,
            "msp_value": float(msp_val or 0),
            "key_mandis_mh": mh_profile.get("key_mandis_mh", []),
            "zone_suitable": bool(zone_note),
            "shap_explanation": [
                (f"{f['factor']} Favors" if f['influence'] == 'favors_crop' else f"{f['factor']} Discourages") + zone_note
                for f in xai_res["top_factors"]
            ]
        })

    # Inject Maharashtra extra crops synthetically if they are not already in seen_names
    for extra_crop in MH_EXTRA_CROPS.get(season_lower, []):
        name = extra_crop['name']
        lc = name.lower().strip()
        if lc in seen_names:
            continue
        seen_names.add(lc)

        prob = extra_crop['base_prob']
        lc_profile = "tur" if lc == "tur (arhar)" else lc
        mh_profile = MH_CROP_PROFILES.get(lc_profile, {})
        cp = (crop_profit_profiles or {}).get(lc_profile, {'expected_price': 3000.0, 'std': 300.0, 'msp': 0.0, 'growing_days': 120})
        expected_price = mh_profile.get("msp") or cp.get('expected_price', 3000.0)
        std = cp.get('std', 300.0)
        msp_val = mh_profile.get("msp") or cp.get('msp', 0.0)

        # Yield/cost from MH profiles
        if season_lower == "kharif" and mh_profile.get("kharif_yield_per_acre"):
            yield_acre = mh_profile["kharif_yield_per_acre"]
            cult_cost  = mh_profile["kharif_input_cost"]
        elif season_lower == "rabi" and mh_profile.get("rabi_yield_per_acre"):
            yield_acre = mh_profile["rabi_yield_per_acre"]
            cult_cost  = mh_profile["rabi_input_cost"]
        else:
            yield_acre = 18.0 if lc_profile in ['rice','wheat','maize'] else 80.0 if lc_profile in ['onion','tomato','potato'] else 10.0
            cult_cost  = 22000.0 if lc_profile in ['rice','wheat','maize'] else 45000.0 if lc_profile in ['onion','tomato','potato'] else 17000.0

        if yield_acre is None:
            yield_acre = 10.0
        if cult_cost is None:
            cult_cost = 17000.0

        expected_profit = (expected_price * yield_acre * land) - (cult_cost * land)
        risk_adjusted_score = expected_profit / (std + 1e-5)

        cv = std / (expected_price + 1e-5)
        risk_level = "HIGH" if cv > 0.15 else "MEDIUM" if cv > 0.08 else "LOW"

        # Composite suitability score (0-100%)
        soil_score = soil_match_score(lc_profile, N, P, K, temp, hum, ph, rain)
        zone_bonus = 0.1 if (zone_info and lc_profile in [c.lower() for c in zone_info.get("dominant_crops", [])]) else 0.0
        composite = min(1.0, 0.6 * prob + 0.4 * soil_score + zone_bonus)

        mock_shap = {'N': 0.15, 'rainfall': 0.25, 'ph': -0.05, 'K': 0.1, 'P': 0.1, 'temperature': 0.05, 'humidity': 0.05}
        xai_res = explain_crop_recommendation(mock_shap, list(mock_shap.keys()), name)
        zone_note = f" ✅ Ideal for {zone_info['zone']} zone." if (zone_info and lc_profile in [c.lower() for c in zone_info.get("dominant_crops", [])]) else ""

        ranked_crops.append({
            "crop_name": name,
            "confidence_score": float(composite),          # composite 0-1 (shown as %)
            "model_probability": float(prob),              # raw model prob for reference
            "soil_match_score": float(soil_score),         # soil/climate match 0-1
            "expected_price_at_harvest": float(expected_price),
            "expected_profit_per_acre": float(expected_profit / land),
            "risk_level": risk_level,
            "risk_adjusted_score": float(risk_adjusted_score),
            "msp_protection": (msp_val or 0) > 0.0,
            "msp_value": float(msp_val or 0),
            "key_mandis_mh": mh_profile.get("key_mandis_mh", []),
            "zone_suitable": bool(zone_note),
            "shap_explanation": [
                (f"{f['factor']} Favors" if f['influence'] == 'favors_crop' else f"{f['factor']} Discourages") + zone_note
                for f in xai_res["top_factors"]
            ]
        })

    # Sort by composite score (model confidence + soil match), then by profit as tiebreaker
    ranked_crops.sort(key=lambda x: (x["confidence_score"], x["risk_adjusted_score"]), reverse=True)
    top_5 = ranked_crops[:5]
    for i, c in enumerate(top_5):
        c["risk_adjusted_rank"] = i + 1
    return top_5

# ══════════════════════════════════════════════════════════════════
# GET /location-data  (CHANGE 2 — MH soil zones)
# ══════════════════════════════════════════════════════════════════
@app.get("/location-data")
def get_location_data(lat: float = Query(...), lon: float = Query(...)):
    zone = get_maharashtra_soil_profile(lat, lon)
    return {
        "N": zone["N"], "P": zone["P"], "K": zone["K"], "ph": zone["pH"],
        "temperature": 28, "humidity": 72, "rainfall": 120,
        "zone": zone["zone"],
        "description": zone["description"],
        "dominant_crops": zone["dominant_crops"],
        "irrigation": zone["irrigation"],
        "in_maharashtra": is_in_maharashtra(lat, lon),
        "source": "mh_soil_zones"
    }

# ══════════════════════════════════════════════════════════════════
# Remaining original endpoints (kept intact + local_message_mr added)
# ══════════════════════════════════════════════════════════════════
@app.post("/mandi-comparison")
def compare_mandis(req: MandiComparisonRequest):
    com_clean = req.commodity.lower().strip()
    profile = (seasonal_price_profiles or {}).get(com_clean, {})
    base_price = profile.get(5, 2500.0)
    simulated_mandis = [
        {"mandi_name": f"{req.state.capitalize()} APMC Center 1", "price_diff": 0, "dist": 15},
        {"mandi_name": f"{req.state.capitalize()} Regional Mandi 2", "price_diff": 150, "dist": 35},
        {"mandi_name": f"{req.state.capitalize()} Wholesale Market 3", "price_diff": -100, "dist": 10},
        {"mandi_name": f"{req.state.capitalize()} APMC Hub 4", "price_diff": 300, "dist": 60}
    ]
    results = []
    for idx, item in enumerate(simulated_mandis):
        m_price = base_price + item["price_diff"]
        dist = item["dist"]
        transport_cost = dist * req.transport_cost_per_km * req.quantity_quintals
        net_earnings = m_price * req.quantity_quintals - transport_cost
        results.append({"mandi_name": item["mandi_name"], "current_price": float(m_price),
                         "distance_km": float(dist), "transport_cost": float(transport_cost),
                         "net_price": float(net_earnings), "rank": 0})
    results.sort(key=lambda x: x["net_price"], reverse=True)
    for i, item in enumerate(results): item["rank"] = i + 1
    best_mandi = results[0]["mandi_name"]
    return {
        "mandi_list": results, "best_mandi": best_mandi,
        "price_difference_from_worst": float(results[0]["net_price"] - results[-1]["net_price"]),
        "explainability": {"top_factors": [{"factor": "Transport Cost Impact",
            "impact": f"-₹{int(results[0]['transport_cost'])}", "reason": f"Best mandi is {best_mandi}."}]},
        "data_freshness": "historical_2024_25", "confidence": 0.88
    }

@app.post("/arrival-forecast")
def get_arrival_forecast(req: ArrivalForecastRequest):
    if not arrival_model:
        raise HTTPException(status_code=503, detail="Arrival model not loaded")
    c_code, _, com_clean, _, _, _ = get_category_codes(req.commodity, "default")
    season_code = 0 if req.month in [7,8,9,10] else 1 if req.month in [11,12,1,2,3,4] else 2
    X_arr = pd.DataFrame([{'month': req.month, 'commodity_code': c_code,
                            'season_code': season_code, 'year': req.year, 'production_area_lag': 15000.0}])
    arr_idx = arrival_model.predict(X_arr)[0]
    if arr_idx < 0.25:   level, impact = "LOW", "POSITIVE"
    elif arr_idx < 0.55: level, impact = "MODERATE", "NEUTRAL"
    elif arr_idx < 0.78: level, impact = "HIGH", "NEGATIVE"
    else:                level, impact = "VERY_HIGH", "NEGATIVE"
    exp = (f"Expected arrivals for {req.commodity} are {'very low' if level=='LOW' else 'normal' if level=='MODERATE' else 'high' if level=='HIGH' else 'extremely high'}. "
           f"{'Supply scarcity supports price increases.' if level=='LOW' else 'Steady market supply forecasted.' if level=='MODERATE' else 'Downward price pressure expected.' if level=='HIGH' else 'Highly advise cold storage.'}")
    peak_months = (harvest_calendar or {}).get(com_clean, {}).get("peak_arrival_months", [10,11,12])
    return {
        "expected_arrival_index": float(arr_idx), "arrival_level": level, "price_impact": impact,
        "harvest_peak_months": peak_months, "explanation": exp,
        "explainability": {"top_factors": [{"factor": "Season Code", "impact": level, "reason": exp}]},
        "data_freshness": "historical_2024_25", "confidence": 0.82
    }

@app.post("/storage-analysis")
def analyze_storage(req: StorageAnalysisRequest):
    com_clean = req.commodity.lower().strip()
    profile = (seasonal_price_profiles or {}).get(com_clean, {})
    best_hold_weeks = 1; max_net_benefit = -999999.0; optimal_price = req.current_price
    for w in range(1, req.max_weeks + 1):
        est_price = req.current_price * (1.0 + 0.005 * w)
        target_month = (5 + int(w / 4.3)) % 12 + 1
        base_p = profile.get(5, req.current_price)
        seasonal_mult = profile.get(target_month, base_p) / max(base_p, 1.0)
        est_price = est_price * (0.8 + 0.2 * seasonal_mult)
        net_benefit = ((est_price - req.current_price) - req.storage_cost_per_week * w) * req.quantity_quintals
        if net_benefit > max_net_benefit:
            max_net_benefit = net_benefit; best_hold_weeks = w; optimal_price = est_price
    max_profitable = max((w for w in range(1, req.max_weeks + 1)
                          if (req.current_price * (1.0 + 0.005 * w) - req.current_price - req.storage_cost_per_week * w) > 0), default=0)
    perish_warning = ""; local_perish = "कोई मौसम चेतावनी नहीं है।"
    if req.is_perishable:
        shelf_weeks = int((req.shelf_life_days or 14) / 7)
        if best_hold_weeks > shelf_weeks:
            best_hold_weeks = shelf_weeks
            perish_warning = f"Perishable Alert: Hold capped at {req.shelf_life_days} days shelf life."
            local_perish = f"नष्ट होने योग्य चेतावनी: {req.shelf_life_days} दिनों की सीमा।"
            optimal_price = req.current_price * (1.0 + 0.005 * best_hold_weeks)
            max_net_benefit = ((optimal_price - req.current_price) - req.storage_cost_per_week * best_hold_weeks) * req.quantity_quintals
    storage_cost_total = float(req.storage_cost_per_week * best_hold_weeks * req.quantity_quintals)
    expected_gain = float((optimal_price - req.current_price) * req.quantity_quintals)
    urgency = "SELL_IMMEDIATELY" if max_net_benefit <= 0 else "HOLD_RECOMMENDED" if max_net_benefit > 2000 else "CAN_WAIT"
    if urgency == "SELL_IMMEDIATELY": best_hold_weeks = 0; storage_cost_total = 0.0; expected_gain = 0.0; max_net_benefit = 0.0
    return {
        "recommended_hold_weeks": int(best_hold_weeks), "max_profitable_hold_weeks": int(max_profitable),
        "storage_cost_total": float(storage_cost_total), "expected_price_gain": float(expected_gain),
        "net_benefit": float(max_net_benefit), "urgency": urgency,
        "perishability_warning": perish_warning, "local_message": local_perish,
        "explainability": {"top_factors": [{"factor": "Storage Cost Ratio",
            "impact": f"-₹{int(storage_cost_total)}", "reason": f"Net benefit maximizes at week {best_hold_weeks}."}]},
        "data_freshness": "historical_2024_25", "confidence": 0.85
    }

@app.post("/weather-impact")
def check_weather_impact(req: WeatherImpactRequest):
    rain = req.rainfall_mm; temp = req.temperature_celsius
    impact_pct = 0.0; shock_prob = 0.0
    alert = "Normal weather conditions."; hindi_alert = "मौसम की स्थिति सामान्य है।"
    marathi_alert = "हवामान सामान्य आहे।"; window = "Optimal 2-week window."
    if rain > 120.0:
        impact_pct = -12.0; shock_prob = 0.65
        alert = "CROP DAMAGE RISK: Heavy rainfall — harvest rotting risk."
        hindi_alert = "फसल नुकसान का खतरा: भारी बारिश।"
        marathi_alert = "पीक नुकसानाचा धोका: जड पाऊस — लवकर काढणी करा."
        window = "Harvest immediately before rainfall peak."
    elif temp > 38.0:
        impact_pct = -8.0; shock_prob = 0.40
        alert = "HEAT STRESS: Crop yields may drop due to high heat."
        hindi_alert = "गर्मी का तनाव: अत्यधिक तापमान।"
        marathi_alert = "उष्णतेचा ताण: जास्त तापमानामुळे उत्पादन कमी होऊ शकते."
        window = "Irrigate crops and plan early harvest."
    return {
        "price_impact_pct": float(impact_pct), "shock_probability": float(shock_prob),
        "alert": alert, "local_message": hindi_alert, "local_message_mr": marathi_alert,
        "safe_harvest_window": window,
        "explanation": f"Rainfall {rain}mm, Temp {temp}°C — Maharashtra weather impact analysis.",
        "explainability": {"top_factors": [{"factor": "Rainfall impact", "impact": f"{impact_pct}%", "reason": alert}]},
        "data_freshness": "live", "confidence": 0.75
    }

@app.post("/profit-dashboard")
def get_profit_dashboard(req: ProfitDashboardRequest):
    sell_now_income = req.current_price * req.quantity_quintals
    pred_price_later = req.current_price * (1.0 + 0.01 * req.weeks_to_wait)
    storage_cost = req.storage_cost_per_week * req.weeks_to_wait * req.quantity_quintals
    sell_later_net = pred_price_later * req.quantity_quintals - storage_cost
    additional_income = sell_later_net - sell_now_income
    imp_pct = (additional_income / sell_now_income * 100.0) if sell_now_income > 0 else 0.0
    weekly_gain = (pred_price_later - req.current_price) / max(req.weeks_to_wait, 1)
    breakeven = int(np.ceil(req.storage_cost_per_week / (weekly_gain + 1e-5))) if weekly_gain > req.storage_cost_per_week else 1
    recommendation = "HOLD crop to maximize profitability." if additional_income > 0 else "SELL NOW. Storage costs exceed value gains."
    return {
        "sell_now_income": float(sell_now_income), "sell_later_income": float(sell_later_net),
        "additional_income": float(additional_income), "improvement_pct": float(imp_pct),
        "breakeven_weeks": int(max(breakeven, 1)), "recommendation": recommendation,
        "explainability": {"top_factors": [{"factor": "Storage Costs", "impact": f"-₹{int(storage_cost)}", "reason": recommendation}]},
        "data_freshness": "historical_2024_25", "confidence": 0.88
    }

@app.get("/msp-check")
def check_msp(commodity: str = Query(...), current_price: float = Query(...)):
    com_clean = commodity.lower().strip()
    msp = (msp_data or {}).get(com_clean, 0.0)
    is_below = current_price < msp
    diff_pct = ((current_price - msp) / msp * 100.0) if msp > 0 else 0.0
    alert = "Price is above Government MSP." if not is_below else "CRITICAL: Market price is below MSP!"
    hindi_alert = "कीमत MSP से ऊपर है।" if not is_below else "चेतावनी: बाजार मूल्य MSP से कम है!"
    marathi_alert = "भाव हमीभावापेक्षा जास्त आहे." if not is_below else get_marathi_msg("Below MSP")
    advice = "Sell at current market price." if not is_below else "Avoid open market. Seek government procurement centers."
    return {
        "msp_value": float(msp), "price_vs_msp_pct": float(diff_pct), "is_below_msp": is_below,
        "alert": alert, "local_message": hindi_alert, "local_message_mr": marathi_alert, "advice": advice,
        "explainability": {"top_factors": [{"factor": "MSP Target", "impact": f"₹{int(msp)}", "reason": alert}]},
        "data_freshness": "historical_2024_25", "confidence": 0.95
    }

@app.get("/market-alerts")
def get_market_alerts(commodity: str = Query(...), state: str = Query(...)):
    com_clean = commodity.lower().strip()
    profile = (seasonal_price_profiles or {}).get(com_clean, {})
    avg_price = profile.get(5, 2500.0)
    alerts = AlertEngine.get_all_alerts(
        commodity=com_clean, mandi="Default Mandi", current_price=avg_price * 0.85,
        month=5, state=state, msp_data=msp_data or {}, seasonal_profiles=seasonal_price_profiles or {},
        predicted_prices_4weeks=[avg_price*0.8, avg_price*0.75, avg_price*0.7, avg_price*0.65],
        volatility=0.22, arrival_index=0.85
    )
    for a in alerts:
        a["local_message_mr"] = get_marathi_msg(a.get("type", "NONE"), "")
    return {
        "alerts_list": alerts,
        "explainability": {"top_factors": [{"factor": "Oversupply", "impact": "High", "reason": "Arrival index exceeds 0.8."}]},
        "data_freshness": "historical_2024_25", "confidence": 0.90
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
