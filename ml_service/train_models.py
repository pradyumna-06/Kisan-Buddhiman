import pandas as pd
import numpy as np
import os
import json
import joblib
import xgboost as xgb
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier, RandomForestRegressor
from sklearn.model_selection import train_test_split
import statsmodels.api as sm
from statsmodels.tsa.statespace.sarimax import SARIMAX

crop_to_commodity_map = {
    'rice': 'rice', 'wheat': 'wheat', 'maize': 'maize',
    'chickpea': 'gram', 'kidneybeans': 'rajma', 'pigeonpeas': 'arhar/tur',
    'mothbeans': 'moth', 'mungbean': 'moong(green gram)', 'blackgram': 'urad',
    'lentil': 'masur', 'pomegranate': 'pomegranate', 'banana': 'banana',
    'mango': 'mango', 'grapes': 'grapes', 'watermelon': 'watermelon',
    'muskmelon': 'muskmelon', 'apple': 'apple', 'orange': 'orange',
    'papaya': 'papaya', 'coconut': 'coconut', 'cotton': 'cotton(lint)',
    'jute': 'jute', 'coffee': 'coffee', 'soybean': 'soyabean',
    'groundnut': 'groundnut', 'onion': 'onion', 'tomato': 'tomato', 'potato': 'potato'
}

def map_commodity_to_crop(commodity):
    mapping = {
        'wheat': 'Wheat',
        'rice': 'Rice',
        'maize': 'Maize',
        'soybean': 'Soyabean',
        'groundnut': 'Groundnut',
        'cotton': 'Cotton(lint)',
        'onion': 'Onion',
        'tomato': 'Tomato',
        'potato': 'Potato',
        'sunflower': 'Sunflower',
        'mustard': 'Rapeseed &Mustard',
        'bajra': 'Bajra',
        'jowar': 'Jowar',
        'moong': 'Moong(Green Gram)',
        'urad': 'Urad',
        'tur': 'Arhar/Tur',
        'arhar': 'Arhar/Tur'
    }
    com_clean = commodity.lower().strip()
    return mapping.get(com_clean, commodity.capitalize())

def main():
    print("Starting ML Model Training...")
    
    # Paths to Agricultural Datasets (relative path resolution)
    base_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'AgriData', 'AgriData')
    crop_rec_path = os.path.join(base_dir, "Crop_recommendation.csv")
    price_hist_path = os.path.join(base_dir, "agmarknet_india_historical_prices_2024_2025.csv")
    crop_prod_path = os.path.join(base_dir, "crop_production.csv")
    
    # 1. Train Crop Recommendation Model (Random Forest)
    print("Loading Crop Recommendation dataset...")
    df_crop = pd.read_csv(crop_rec_path)
    X_crop = df_crop.drop("label", axis=1) # features: N, P, K, temperature, humidity, ph, rainfall
    y_crop = df_crop["label"]
    
    # Train test split
    X_train_c, X_test_c, y_train_c, y_test_c = train_test_split(X_crop, y_crop, test_size=0.2, random_state=42)
    
    print("Training Random Forest Classifier for Crop Recommendation...")
    crop_clf = RandomForestClassifier(n_estimators=100, random_state=42)
    crop_clf.fit(X_train_c, y_train_c)
    
    score = crop_clf.score(X_test_c, y_test_c)
    print(f"Crop Model Accuracy: {score:.4f}")
    
    # Save the model and feature columns
    joblib.dump(crop_clf, "crop_model.pkl")
    joblib.dump(list(X_crop.columns), "crop_features.pkl")
    joblib.dump(y_crop.unique().tolist(), "crop_labels.pkl")
    
    # 2. MSP Data Dict (2024-25 MSP values)
    msp_dict = {
        "wheat": 2275, "rice": 2183, "maize": 2090, "soybean": 4892,
        "groundnut": 6377, "cotton": 7121, "cotton_long": 7521, "cotton_medium": 7121,
        "onion": 800, "tomato": 600, "potato": 700, "tur_arhar": 7550,
        "moong": 8682, "urad": 7400, "sunflower": 7280, "mustard": 5650,
        "jowar": 3371, "bajra": 2625
    }
    joblib.dump(msp_dict, "msp_data.pkl")
    
    # 3. Load Historical Prices and Clean
    print("Loading Historical Prices dataset...")
    df_price = pd.read_csv(price_hist_path, low_memory=False)
    
    print("Cleaning Price Data...")
    df_price = df_price.dropna(subset=['Commodity', 'Market Name', 'Price Date', 'Modal Price (Rs./Quintal)'])
    df_price['Price Date'] = pd.to_datetime(df_price['Price Date'], errors='coerce')
    df_price = df_price.dropna(subset=['Price Date'])
    
    df_price['Commodity'] = df_price['Commodity'].str.lower().str.strip()
    df_price['Market Name'] = df_price['Market Name'].str.lower().str.strip()
    df_price['State'] = df_price['State'].str.lower().str.strip()
    if 'District Name' in df_price.columns:
        df_price['District Name'] = df_price['District Name'].str.lower().str.strip()
    
    # Setup categorical mappings globally
    df_price['commodity_cat'] = df_price['Commodity'].astype('category')
    df_price['mandi_cat'] = df_price['Market Name'].astype('category')
    
    joblib.dump({
        'commodities': dict(enumerate(df_price['commodity_cat'].cat.categories)),
        'mandis': dict(enumerate(df_price['mandi_cat'].cat.categories))
    }, "category_mappings.pkl")
    
    df_price['commodity_code'] = df_price['commodity_cat'].cat.codes
    df_price['mandi_code'] = df_price['mandi_cat'].cat.codes
    
    # We will work at weekly level for the enhanced model
    df_price['week'] = df_price['Price Date'].dt.isocalendar().week
    df_price['year'] = df_price['Price Date'].dt.isocalendar().year
    
    print("Grouping by commodity, mandi, year, week...")
    weekly_prices = df_price.groupby(['Commodity', 'Market Name', 'commodity_code', 'mandi_code', 'year', 'week'])['Modal Price (Rs./Quintal)'].mean().reset_index()
    weekly_prices.rename(columns={'Modal Price (Rs./Quintal)': 'price'}, inplace=True)
    weekly_prices.sort_values(by=['Commodity', 'Market Name', 'year', 'week'], inplace=True)
    
    # Lag features
    grp = weekly_prices.groupby(['Commodity', 'Market Name'])['price']
    weekly_prices['prev_week_price'] = grp.shift(1)
    weekly_prices['rolling_mean_4w'] = grp.shift(1).rolling(window=4, min_periods=1).mean()
    weekly_prices['rolling_mean_8w'] = grp.shift(1).rolling(window=8, min_periods=1).mean()
    weekly_prices['price_std_4w'] = grp.shift(1).rolling(window=4, min_periods=1).std().fillna(0.0)
    
    # Cyclical Month Encoding
    weekly_prices['month'] = ((weekly_prices['week'] - 1) // 4 + 1).clip(1, 12)
    weekly_prices['month_sin'] = np.sin(2 * np.pi * weekly_prices['month'] / 12.0)
    weekly_prices['month_cos'] = np.cos(2 * np.pi * weekly_prices['month'] / 12.0)
    
    # 4. Simulation of arrival_quantity
    print("Simulating arrival_quantity...")
    avg_commodity_prices = weekly_prices.groupby('Commodity')['price'].transform('mean')
    
    peaks_dict = {
        "rice": [10, 11, 12], "wheat": [4, 5], "onion": [2, 3, 4, 11, 12],
        "tomato": [12, 1, 2, 6, 7], "soybean": [10, 11], "cotton": [11, 12, 1],
        "maize": [10, 11, 4], "groundnut": [11, 12, 4]
    }
    
    def get_seasonal_factor(com, month):
        p = peaks_dict.get(com.lower().strip(), [10, 11, 12])
        return 1.5 if month in p else 0.7
        
    weekly_prices['seasonal_factor'] = [get_seasonal_factor(c, m) for c, m in zip(weekly_prices['Commodity'], weekly_prices['month'])]
    ratio = (avg_commodity_prices / weekly_prices['price']).fillna(1.0).clip(0.2, 5.0)
    weekly_prices['arrival_quantity'] = 1000.0 * weekly_prices['seasonal_factor'] * ratio
    
    weekly_prices.dropna(subset=['prev_week_price', 'rolling_mean_4w', 'rolling_mean_8w'], inplace=True)
    print(f"Dataset preprocessed: {len(weekly_prices)} weekly records.")
    
    # Train price models
    features = [
        'commodity_code', 'mandi_code', 'month', 'week', 'prev_week_price',
        'rolling_mean_4w', 'rolling_mean_8w', 'price_std_4w', 'month_sin', 'month_cos', 'arrival_quantity'
    ]
    X_price = weekly_prices[features]
    y_price = weekly_prices['price']
    
    X_train_p, X_test_p, y_train_p, y_test_p = train_test_split(X_price, y_price, test_size=0.2, random_state=42)
    
    # A. Train XGBoost models (Mean, Lower, Upper)
    print("Training price models (XGBoost Mean)...")
    price_model = xgb.XGBRegressor(n_estimators=200, max_depth=6, learning_rate=0.05, random_state=42)
    price_model.fit(X_train_p, y_train_p)
    score_mean = price_model.score(X_test_p, y_test_p)
    print(f"XGBoost Mean R2 Score: {score_mean:.4f}")
    joblib.dump(price_model, "price_model.pkl")
    
    print("Training price models (XGBoost Lower Quantile)...")
    try:
        price_model_lower = xgb.XGBRegressor(n_estimators=200, max_depth=6, learning_rate=0.05, objective='reg:quantileerror', quantile_alpha=0.1, random_state=42)
        price_model_lower.fit(X_train_p, y_train_p)
    except Exception:
        # Fallback to alpha if quantile_alpha is unsupported
        price_model_lower = xgb.XGBRegressor(n_estimators=200, max_depth=6, learning_rate=0.05, objective='reg:quantileerror', alpha=0.1, random_state=42)
        price_model_lower.fit(X_train_p, y_train_p)
    joblib.dump(price_model_lower, "price_model_lower.pkl")
    
    print("Training price models (XGBoost Upper Quantile)...")
    try:
        price_model_upper = xgb.XGBRegressor(n_estimators=200, max_depth=6, learning_rate=0.05, objective='reg:quantileerror', quantile_alpha=0.9, random_state=42)
        price_model_upper.fit(X_train_p, y_train_p)
    except Exception:
        price_model_upper = xgb.XGBRegressor(n_estimators=200, max_depth=6, learning_rate=0.05, objective='reg:quantileerror', alpha=0.9, random_state=42)
        price_model_upper.fit(X_train_p, y_train_p)
    joblib.dump(price_model_upper, "price_model_upper.pkl")
    
    # B. Train Prophet-style trend model (statsmodels SARIMAX)
    print("Training SARIMAX models per commodity...")
    trend_models = {}
    com_ts = weekly_prices.groupby(['Commodity', 'year', 'week'])['price'].mean().reset_index()
    com_ts.sort_values(by=['Commodity', 'year', 'week'], inplace=True)
    
    for com in com_ts['Commodity'].unique():
        com_data = com_ts[com_ts['Commodity'] == com]['price'].values
        if len(com_data) >= 15:
            try:
                # Fit simple seasonal ARIMA
                model_s = SARIMAX(com_data, order=(1,1,1), seasonal_order=(1,1,0,12), enforce_stationarity=False, enforce_invertibility=False)
                res_s = model_s.fit(disp=False)
                trend_models[com] = {
                    'type': 'sarimax',
                    'params': res_s.params.tolist(),
                    'order': (1,1,1),
                    'seasonal_order': (1,1,0,12),
                    'history': com_data[-24:].tolist()
                }
            except Exception as e:
                # Simple linear trend fallback
                slope = np.polyfit(np.arange(len(com_data)), com_data, 1)[0]
                trend_models[com] = {
                    'type': 'linear',
                    'slope': float(slope),
                    'last_price': float(com_data[-1])
                }
        else:
            slope = np.polyfit(np.arange(len(com_data)), com_data, 1)[0] if len(com_data) > 1 else 0.0
            trend_models[com] = {
                'type': 'linear',
                'slope': float(slope),
                'last_price': float(com_data[-1]) if len(com_data) > 0 else 0.0
            }
    joblib.dump(trend_models, "trend_models.pkl")
    
    # 5. Sell Timing Model (Hybrid AI)
    print("Preparing Sell Timing dataset...")
    # Find peak week per commodity + mandi
    mandi_week_prices = weekly_prices.groupby(['Commodity', 'Market Name', 'week'])['price'].mean().reset_index()
    peaks = mandi_week_prices.loc[mandi_week_prices.groupby(['Commodity', 'Market Name'])['price'].idxmax()]
    
    mandi_peaks = {}
    for _, row in peaks.iterrows():
        mandi_peaks[(row['Commodity'], row['Market Name'])] = (int(row['week']), float(row['price']))
        
    com_week_prices = weekly_prices.groupby(['Commodity', 'week'])['price'].mean().reset_index()
    c_peaks = com_week_prices.loc[com_week_prices.groupby(['Commodity'])['price'].idxmax()]
    com_peaks = {}
    for _, row in c_peaks.iterrows():
        com_peaks[row['Commodity']] = (int(row['week']), float(row['price']))
        
    sell_timing_records = []
    
    for _, row in weekly_prices.iterrows():
        com = row['Commodity']
        mandi = row['Market Name']
        curr_week = int(row['week'])
        curr_price = float(row['price'])
        
        # Get peak details
        peak_w, peak_p = mandi_peaks.get((com, mandi), com_peaks.get(com, (20, curr_price)))
        
        if peak_w >= curr_week:
            weeks_until_peak = peak_w - curr_week
        else:
            weeks_until_peak = (52 - curr_week) + peak_w
            
        rolling_mean_4 = float(row['rolling_mean_4w'])
        price_std_4 = float(row['price_std_4w'])
        
        price_momentum = curr_price / (rolling_mean_4 + 1e-5)
        volatility_score = price_std_4 / (rolling_mean_4 + 1e-5)
        
        msp = msp_dict.get(com, 0.0)
        msp_gap = (curr_price - msp) / msp if msp > 0 else 0.0
        
        # Label: should_sell_now (within 5% of peak or volatility high > 0.15)
        is_near_peak = curr_price >= 0.95 * peak_p
        is_volatile = volatility_score > 0.15
        should_sell_now = 1 if (is_near_peak or is_volatile) else 0
        
        sell_timing_records.append({
            'current_week': curr_week,
            'weeks_until_peak': weeks_until_peak,
            'price_momentum': price_momentum,
            'volatility_score': volatility_score,
            'msp_gap': msp_gap,
            'should_sell_now': should_sell_now
        })
        
    df_sell = pd.DataFrame(sell_timing_records)
    X_sell = df_sell[['current_week', 'weeks_until_peak', 'price_momentum', 'volatility_score', 'msp_gap']]
    y_sell = df_sell['should_sell_now']
    
    print("Training Gradient Boosting Classifier for Sell Timing...")
    sell_clf = GradientBoostingClassifier(n_estimators=100, random_state=42)
    sell_clf.fit(X_sell, y_sell)
    joblib.dump(sell_clf, "sell_timing_model.pkl")
    
    # Save monthly price average profiles
    seasonal_profiles = weekly_prices.groupby(['Commodity', 'month'])['price'].mean().unstack(fill_value=0).to_dict(orient='index')
    # Convert monthly keys to ints for serializability
    seasonal_profiles_clean = {c: {int(m): float(p) for m, p in profile.items()} for c, profile in seasonal_profiles.items()}
    joblib.dump(seasonal_profiles_clean, "seasonal_price_profiles.pkl")
    
    # 6. Arrival Forecasting Model
    print("Preparing Arrival Forecasting dataset...")
    # Load crop production lag
    if os.path.exists(crop_prod_path):
        df_prod = pd.read_csv(crop_prod_path)
        df_prod['Crop'] = df_prod['Crop'].str.strip()
        df_prod['Area'] = pd.to_numeric(df_prod['Area'], errors='coerce')
        crop_area = df_prod.groupby(['Crop', 'Crop_Year'])['Area'].sum().reset_index()
        crop_area['production_area_lag'] = crop_area.groupby('Crop')['Area'].shift(1)
        crop_fallback_area = crop_area.groupby('Crop')['Area'].last().to_dict()
        crop_lag_dict = crop_area.set_index(['Crop', 'Crop_Year'])['production_area_lag'].dropna().to_dict()
    else:
        crop_lag_dict = {}
        crop_fallback_area = {}
        
    def lookup_prod_lag(commodity, year):
        crop_name = map_commodity_to_crop(commodity)
        val = crop_lag_dict.get((crop_name, year))
        if pd.isna(val) or val is None:
            val = crop_fallback_area.get(crop_name, 10000.0)
        return float(val)
        
    # Relative arrival index normalized per commodity + mandi
    weekly_prices['relative_arrival_index'] = weekly_prices.groupby(['Commodity', 'Market Name'])['arrival_quantity'].transform(
        lambda x: (x - x.min()) / (x.max() - x.min() + 1e-5)
    ).fillna(0.5).clip(0.0, 1.0)
    
    arrival_records = []
    for _, row in weekly_prices.iterrows():
        com = row['Commodity']
        m = int(row['month'])
        com_code = int(row['commodity_code'])
        yr = int(row['year'])
        arr_idx = float(row['relative_arrival_index'])
        
        # Get season
        if m in [7, 8, 9, 10]:
            season_code = 0 # kharif
        elif m in [11, 12, 1, 2, 3, 4]:
            season_code = 1 # rabi
        else:
            season_code = 2 # zaid
            
        lag_area = lookup_prod_lag(com, yr)
        arrival_records.append({
            'month': m,
            'commodity_code': com_code,
            'season_code': season_code,
            'year': yr,
            'production_area_lag': lag_area,
            'relative_arrival_index': arr_idx
        })
        
    df_arr = pd.DataFrame(arrival_records)
    X_arr = df_arr[['month', 'commodity_code', 'season_code', 'year', 'production_area_lag']]
    y_arr = df_arr['relative_arrival_index']
    
    print("Training Random Forest Regressor for Arrival forecasting...")
    arrival_rf = RandomForestRegressor(n_estimators=100, random_state=42)
    arrival_rf.fit(X_arr, y_arr)
    joblib.dump(arrival_rf, "arrival_model.pkl")
    
    # Save harvest calendar
    harvest_cal = {
      "rice": {"kharif": [9,10,11], "rabi": [3,4], "peak_arrival_months": [10,11,12]},
      "wheat": {"rabi": [3,4,5], "peak_arrival_months": [4,5]},
      "onion": {"kharif": [10,11,12], "rabi": [1,2,3], "peak_arrival_months": [2,3,4,11,12]},
      "tomato": {"all_season": True, "peak_arrival_months": [12,1,2,6,7]},
      "soybean": {"kharif": [10,11], "peak_arrival_months": [10,11]},
      "cotton": {"kharif": [10,11,12,1], "peak_arrival_months": [11,12,1]},
      "maize": {"kharif": [9,10], "rabi": [3,4], "peak_arrival_months": [10,11,4]},
      "groundnut": {"kharif": [10,11], "rabi": [3,4,5], "peak_arrival_months": [11,12,4]}
    }
    joblib.dump(harvest_cal, "harvest_calendar.pkl")
    
    # 7. Crop profit profiles dict
    print("Generating crop profit profiles...")
    default_crop_profiles = {
         'rice': {'expected_price': 2500.0, 'std': 250.0, 'msp': 2183.0, 'growing_days': 120},
         'maize': {'expected_price': 2000.0, 'std': 200.0, 'msp': 2090.0, 'growing_days': 100},
         'chickpea': {'expected_price': 5200.0, 'std': 500.0, 'msp': 5440.0, 'growing_days': 110},
         'kidneybeans': {'expected_price': 7500.0, 'std': 800.0, 'msp': 0.0, 'growing_days': 90},
         'pigeonpeas': {'expected_price': 7000.0, 'std': 700.0, 'msp': 7550.0, 'growing_days': 180},
         'mothbeans': {'expected_price': 6000.0, 'std': 600.0, 'msp': 0.0, 'growing_days': 80},
         'mungbean': {'expected_price': 7500.0, 'std': 600.0, 'msp': 8682.0, 'growing_days': 75},
         'blackgram': {'expected_price': 7000.0, 'std': 700.0, 'msp': 7400.0, 'growing_days': 80},
         'lentil': {'expected_price': 6000.0, 'std': 500.0, 'msp': 6425.0, 'growing_days': 110},
         'pomegranate': {'expected_price': 8000.0, 'std': 1000.0, 'msp': 0.0, 'growing_days': 150},
         'banana': {'expected_price': 2200.0, 'std': 300.0, 'msp': 0.0, 'growing_days': 300},
         'mango': {'expected_price': 5000.0, 'std': 900.0, 'msp': 0.0, 'growing_days': 365},
         'grapes': {'expected_price': 6000.0, 'std': 800.0, 'msp': 0.0, 'growing_days': 365},
         'watermelon': {'expected_price': 1500.0, 'std': 250.0, 'msp': 0.0, 'growing_days': 85},
         'muskmelon': {'expected_price': 2200.0, 'std': 300.0, 'msp': 0.0, 'growing_days': 90},
         'apple': {'expected_price': 9000.0, 'std': 1200.0, 'msp': 0.0, 'growing_days': 365},
         'orange': {'expected_price': 4000.0, 'std': 600.0, 'msp': 0.0, 'growing_days': 365},
         'papaya': {'expected_price': 2500.0, 'std': 400.0, 'msp': 0.0, 'growing_days': 270},
         'coconut': {'expected_price': 3000.0, 'std': 300.0, 'msp': 0.0, 'growing_days': 365},
         'cotton': {'expected_price': 7000.0, 'std': 700.0, 'msp': 7121.0, 'growing_days': 150},
         'jute': {'expected_price': 4500.0, 'std': 450.0, 'msp': 5050.0, 'growing_days': 120},
         'coffee': {'expected_price': 16000.0, 'std': 1500.0, 'msp': 0.0, 'growing_days': 365}
    }
    
    # Calculate price statistics from historical Agmarknet prices if matches exist
    commodity_stats = weekly_prices.groupby('Commodity')['price'].agg(['mean', 'std']).to_dict(orient='index')
    
    crop_profit_profiles = {}
    for crop, profile in default_crop_profiles.items():
        mapped_commodity = crop_to_commodity_map.get(crop, crop.lower())
        stats = commodity_stats.get(mapped_commodity)
        
        expected_price = stats['mean'] if stats else profile['expected_price']
        std = stats['std'] if (stats and not pd.isna(stats['std']) and stats['std'] > 0) else profile['std']
        msp = msp_dict.get(mapped_commodity, profile['msp'])
        
        crop_profit_profiles[crop] = {
            'expected_price': float(expected_price),
            'std': float(std),
            'msp': float(msp),
            'growing_days': int(profile['growing_days'])
        }
        
    joblib.dump(crop_profit_profiles, "crop_profit_profiles.pkl")
    
    print("Models and artifacts saved successfully!")

if __name__ == "__main__":
    main()
