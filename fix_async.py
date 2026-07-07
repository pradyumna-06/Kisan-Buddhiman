with open('public/app.js', encoding='utf-8') as f:
    src = f.read()

# Fix 1: fetchProfitRiskSnapshot is missing async keyword
src = src.replace(
    'function fetchProfitRiskSnapshot() {\n  try {\n    const data = await fetch',
    'async function fetchProfitRiskSnapshot() {\n  try {\n    const data = await fetch'
)

# Fix 2: renderMHSchemes is missing async keyword
src = src.replace(
    'async function renderMHSchemes()',
    'async function renderMHSchemes()'  # already async, no change needed
)

# Verify fetchProfitRiskSnapshot is now async
if 'async function fetchProfitRiskSnapshot' in src:
    print('OK: fetchProfitRiskSnapshot is async')
else:
    print('WARN: fetchProfitRiskSnapshot still not async')

with open('public/app.js', 'w', encoding='utf-8') as f:
    f.write(src)
print('Done')
