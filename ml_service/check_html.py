import sys
sys.stdout.reconfigure(encoding='utf-8')

with open("../public/index.html", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if "getsmart" in line.lower() or "getcroprec" in line.lower() or "onclick" in line.lower() and "cr" in line.lower():
        print(f"{i+1}: {line.strip()}")
