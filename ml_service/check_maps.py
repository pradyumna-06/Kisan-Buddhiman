import joblib
import sys

try:
    cat_maps = joblib.load('category_mappings.pkl')
    print("Top 10 Commodities:", list(cat_maps['commodities'].values())[:10])
    
    # Check what mandis contain 'nashik'
    nashik_mandis = [m for m in cat_maps['mandis'].values() if 'nashik' in m.lower()]
    print("Nashik mandis found:", nashik_mandis)
    
except Exception as e:
    print(f"Error: {e}")
