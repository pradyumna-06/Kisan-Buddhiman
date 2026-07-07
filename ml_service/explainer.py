import numpy as np

# ══════════════════════════════════════════════════════════════════
# CHANGE 6 — Maharashtra Market Context for XAI
# ══════════════════════════════════════════════════════════════════
MH_MARKET_CONTEXT = {
    "onion":     "Lasalgaon (Asia's largest onion market) sets the benchmark price for Maharashtra onion.",
    "cotton":    "Akola and Amravati mandis follow MCX cotton futures closely in Vidarbha.",
    "soybean":   "Latur is the soybean hub for Marathwada — prices here influence the entire region.",
    "banana":    "Jalgaon (Raver variety) exports to Gulf countries — export demand drives prices.",
    "orange":    "Nagpur Mandarin (GI-tagged) — prices peak Dec–Jan during festival/export season.",
    "sugarcane": "Maharashtra FRP (Fair and Remunerative Price) is set by state govt — no open market volatility.",
    "grapes":    "Nashik grapes are exported to Europe — quality grades (A/B/C) heavily impact price.",
    "tomato":    "Narayangaon (Junnar taluka) is Maharashtra's tomato capital — benchmark prices set here.",
    "tur":       "Latur mandi is the tur/arhar price benchmark for Marathwada and beyond.",
    "jowar":     "Solapur is the key jowar trading hub for Western Maharashtra.",
    "wheat":     "Pune and Nashik mandis are key wheat trading centres for Maharashtra.",
    "rice":      "Nagpur and Chandrapur are major rice trading hubs for Vidarbha.",
    "maize":     "Nashik and Jalgaon are key maize markets in Maharashtra.",
}

def explain_price_prediction(shap_values, feature_names, feature_values):
    """
    Converts SHAP values to human-readable explanations.
    Returns list of {"factor": "Season (Month 6)", "impact": "+₹120", "direction": "increases_price", "reason": "June is peak demand month"}
    """
    if isinstance(shap_values, dict):
        shap_dict = shap_values
        val_dict = dict(zip(feature_names, feature_values))
    else:
        # If list or array
        shap_dict = dict(zip(feature_names, shap_values))
        val_dict = dict(zip(feature_names, feature_values))

    # Sort features by absolute SHAP value
    sorted_features = sorted(shap_dict.items(), key=lambda x: abs(x[1]), reverse=True)
    explanations = []

    # Map feature names to user-friendly titles and reasons
    for feat, shap_val in sorted_features[:3]:
        impact_val = int(round(shap_val))
        impact_str = f"+₹{abs(impact_val)}" if impact_val >= 0 else f"-₹{abs(impact_val)}"
        direction = "increases_price" if impact_val >= 0 else "decreases_price"
        val = val_dict.get(feat, 0)

        factor_name = feat
        reason = "Market dynamics influence price."

        if feat in ['month', 'month_sin', 'month_cos', 'week']:
            factor_name = f"Season (Month {int(val_dict.get('month', val))})"
            reason = "Reflects seasonal harvest cycles and consumer demand patterns."
        elif feat == 'prev_week_price':
            factor_name = "Previous Week Price"
            reason = f"A recent weekly price baseline of ₹{int(val)} anchors the market."
        elif feat == 'rolling_mean_4w':
            factor_name = "4-Week Average Price"
            reason = f"Recent short-term trend averages ₹{int(val)}, projecting price stability."
        elif feat == 'rolling_mean_8w':
            factor_name = "8-Week Average Price"
            reason = f"Medium-term trend averages ₹{int(val)}, showing baseline support."
        elif feat == 'price_std_4w':
            factor_name = "4-Week Price Volatility"
            reason = f"Short-term price variation of ₹{int(val)} represents current market risk."
        elif feat == 'arrival_quantity':
            factor_name = "Market Arrivals (Quantity)"
            if val > 1200:
                reason = f"High supply inflow ({int(val)} quintals) creates a buyer's market, depressing prices."
            elif val < 800:
                reason = f"Low supply inflow ({int(val)} quintals) creates scarcity, boosting prices."
            else:
                reason = f"Balanced supply inflow ({int(val)} quintals) keeps prices stable."
        elif feat == 'commodity_code':
            factor_name = "Commodity Specifics"
            reason = "Reflects basic commodity properties and pricing standards."
        elif feat == 'mandi_code':
            factor_name = "Mandi Location"
            reason = "Local market premium or regional transportation factors."

        explanations.append({
            "factor": factor_name,
            "impact": impact_str,
            "direction": direction,
            "reason": reason
        })

    return explanations


def explain_crop_recommendation(shap_values, feature_names, crop_name):
    """
    Returns: {"why_recommended": "Your soil's high Nitrogen (90) strongly favors Rice. Adequate rainfall (202mm) supports growth.", "top_factors": [...]}
    """
    if isinstance(shap_values, dict):
        shap_dict = shap_values
    else:
        # Handle case where shap_values is an array/list
        shap_dict = dict(zip(feature_names, shap_values))

    sorted_feats = sorted(shap_dict.items(), key=lambda x: abs(x[1]), reverse=True)
    
    readable = {
        'N': 'Nitrogen',
        'P': 'Phosphorus',
        'K': 'Potassium',
        'temperature': 'Temperature',
        'humidity': 'Humidity',
        'ph': 'Soil pH',
        'rainfall': 'Rainfall'
    }

    top_factors = []
    reasons = []

    for feat, val in sorted_feats[:3]:
        name = readable.get(feat, feat)
        influence = "favors_crop" if val >= 0 else "discourages_crop"
        top_factors.append({
            "factor": name,
            "shap_value": float(val),
            "influence": influence
        })
        if val >= 0:
            reasons.append(name)

    crop_title = crop_name.capitalize()
    if len(reasons) >= 2:
        why = f"Your soil and climate's optimal {reasons[0]} and {reasons[1]} levels strongly favor growing {crop_title}."
    elif len(reasons) == 1:
        why = f"Your soil's {reasons[0]} levels are the primary driver making {crop_title} the most recommended crop."
    else:
        why = f"The overall balanced nutrient levels and weather profile are highly compatible with {crop_title}."

    return {
        "why_recommended": why,
        "top_factors": top_factors
    }

def explain_sell_timing(features, prediction, commodity: str = "", mandi: str = "", lang: str = "en"):
    """
    Returns natural language explanation with Maharashtra market context.
    """
    current_price = features.get('current_price', 0.0)
    peak_price = features.get('peak_price', 0.0)
    peak_week = features.get('peak_week', 1)
    volatility = features.get('volatility_score', 0.05)

    diff_pct = 0.0
    if peak_price > 0:
        diff_pct = ((peak_price - current_price) / peak_price) * 100.0

    vol_level = "low"
    if volatility > 0.15: vol_level = "high"
    elif volatility > 0.08: vol_level = "moderate"

    # Maharashtra market context
    mh_ctx = MH_MARKET_CONTEXT.get(commodity.lower().strip(), "")
    ctx_suffix = f" {mh_ctx}" if mh_ctx else ""

    if prediction == 1:
        if current_price >= 0.95 * peak_price:
            explanation = (f"Current price ₹{int(current_price)} is within 5% of the seasonal peak of "
                           f"₹{int(peak_price)} (expected in Week {peak_week}). Volatility is {vol_level}. "
                           f"Sell now to capitalize on peak prices.{ctx_suffix}")
        else:
            explanation = (f"Current price ₹{int(current_price)} is {int(diff_pct)}% below peak, but market "
                           f"volatility is high ({int(volatility*100)}%). Selling now is safer to avoid price crash risks.{ctx_suffix}")
    else:
        explanation = (f"Current price ₹{int(current_price)} is {int(diff_pct)}% below the seasonal peak of "
                       f"₹{int(peak_price)} expected in Week {peak_week}. Volatility is {vol_level}. "
                       f"Hold stock for 2-4 weeks to capture seasonal price gains.{ctx_suffix}")

    return explanation
