import re

with open('public/app.js', encoding='utf-8') as f:
    src = f.read()

pattern = r'function initDashboard\(\) \{.*?\n\}'
replacement = (
    "function initDashboard() {\n"
    "  // MSP reference table\n"
    "  const tbl = document.getElementById('msp-reference-table');\n"
    "  if (tbl) {\n"
    "    tbl.innerHTML = Object.entries(MSP_2024_25).map(([k, v]) =>\n"
    "      '<span style=\"color:#616161;text-transform:capitalize\">' + k.replace(/_/g,' ') + '</span>'\n"
    "      + '<span style=\"font-weight:700\">\u20b9' + v.toLocaleString('en-IN') + '</span>'\n"
    "    ).join('');\n"
    "  }\n"
    "  // Dashboard panels\n"
    "  fetchHeroPriceCard();\n"
    "  fetchDashboardWeather();\n"
    "  fetchProfitRiskSnapshot();\n"
    "  renderMHSchemes();\n"
    "  initFeatureImportanceChart();\n"
    "  startAlertTicker();\n"
    "  // Set welcome message\n"
    "  if (window.currentUser) {\n"
    "    const nameEl = document.getElementById('user-name-display');\n"
    "    const emailEl = document.getElementById('user-email-display');\n"
    "    if (nameEl) nameEl.textContent = window.currentUser.name;\n"
    "    if (emailEl) emailEl.textContent = window.currentUser.email;\n"
    "  }\n"
    "}"
)

new_src = re.sub(pattern, replacement, src, flags=re.DOTALL, count=1)
if new_src == src:
    print('ERROR: pattern not matched')
else:
    with open('public/app.js', 'w', encoding='utf-8') as f:
        f.write(new_src)
    print('OK: initDashboard replaced, lines:', new_src.count('\n'))
