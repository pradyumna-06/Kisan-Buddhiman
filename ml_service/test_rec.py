import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from app import _run_crop_recommendation, crop_labels, crop_model

print("Crop Labels:", crop_labels)
print("\nRunning Kharif:")
kharif_res = _run_crop_recommendation(
    N=90, P=42, K=43, temp=28, hum=72, ph=6.5, rain=120,
    state="maharashtra", season="kharif", land=1.0
)
for r in kharif_res:
    print(r["crop_name"], r["confidence_score"])

print("\nRunning Rabi:")
rabi_res = _run_crop_recommendation(
    N=90, P=42, K=43, temp=28, hum=72, ph=6.5, rain=120,
    state="maharashtra", season="rabi", land=1.0
)
for r in rabi_res:
    print(r["crop_name"], r["confidence_score"])
