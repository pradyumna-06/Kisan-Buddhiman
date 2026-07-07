document.addEventListener('DOMContentLoaded', () => {
    // 1. Session Check
    const farmerName = sessionStorage.getItem('farmerName');
    if (!farmerName) {
        window.location.href = 'login.html'; // Redirect to login if not authenticated
        return;
    }

    document.getElementById('greetingName').textContent = `Welcome, ${farmerName}! 👋`;

    // Logout logic
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        sessionStorage.clear();
        window.location.href = 'login.html';
    });

    // Tab Switching Logic
    const navItems = document.querySelectorAll('.nav-item:not(.logout)');
    const tabViews = document.querySelectorAll('.tab-view');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Remove active from all nav items and hide all tab views
            navItems.forEach(nav => nav.classList.remove('active'));
            tabViews.forEach(tab => tab.classList.remove('active'));
            
            // Add active to clicked nav item
            item.classList.add('active');
            
            // Show corresponding tab view
            const targetId = item.getAttribute('data-target');
            if (targetId) {
                const targetView = document.getElementById(targetId);
                if (targetView) targetView.classList.add('active');
            }
        });
    });


    // 2. Fetch Available Crops
    const cropSelect = document.getElementById('cropSelect');

    fetch('/api/crops')
        .then(res => res.json())
        .then(crops => {
            crops.forEach(crop => {
                const option = document.createElement('option');
                option.value = crop;
                option.textContent = crop;
                cropSelect.appendChild(option);
            });
        })
        .catch(err => console.error("Error fetching crops:", err));

    // 3. Handle Crop Selection
    let priceChart = null;

    document.getElementById('predictBtn').addEventListener('click', async (e) => {
        e.preventDefault();
        
        const crop = cropSelect.value;
        if (!crop) {
            alert("Please select a crop first.");
            document.getElementById('dashboardContent').style.display = 'none';
            return;
        }

        const mandi = document.getElementById('mandiSelect').value;
        const fertilizer = document.getElementById('fertilizerSelect').value;
        
        let nValue, pValue, kValue;
        
        // Map simplified fertilizer selection to approx NPK values for the backend
        if (fertilizer === 'high_n') { nValue = 120; pValue = 40; kValue = 40; }
        else if (fertilizer === 'high_p') { nValue = 40; pValue = 120; kValue = 40; }
        else if (fertilizer === 'high_k') { nValue = 40; pValue = 40; kValue = 120; }
        else if (fertilizer === 'balanced') { nValue = 80; pValue = 80; kValue = 80; }

        // Show loading
        const dashboardContent = document.getElementById('dashboardContent');
        const loadingState = document.getElementById('loadingState');

        dashboardContent.style.display = 'none';
        loadingState.style.display = 'block';

        try {
            // Fetch prediction
            const response = await fetch('/api/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    crop,
                    mandi: mandi ? mandi : undefined,
                    N: nValue ? parseFloat(nValue) : undefined,
                    P: pValue ? parseFloat(pValue) : undefined,
                    K: kValue ? parseFloat(kValue) : undefined
                })
            });

            const data = await response.json();

            // Update UI with timeout for realistic "AI processing" feel
            setTimeout(() => {
                loadingState.style.display = 'none';
                dashboardContent.style.display = 'block';

                updateDashboardUI(data);
                renderChart(data.history, data.predicted, crop);
            }, 800);

        } catch (error) {
            console.error("Error fetching prediction:", error);
            loadingState.innerHTML = "<h2>Failed to load data. Please try again later.</h2>";
        }
    });

    // 4. Update UI Elements
    function updateDashboardUI(data) {
        const currentPrice = data.history[data.history.length - 1];
        const predictedPrice = data.predicted;

        document.getElementById('currentPrice').textContent = `₹${currentPrice}`;
        document.getElementById('predictedPrice').textContent = `₹${predictedPrice}`;

        const diff = predictedPrice - currentPrice;
        const diffPercent = ((diff / currentPrice) * 100).toFixed(1);
        const diffEl = document.getElementById('predictionDiff');

        if (diff > 0) {
            diffEl.textContent = `▲ +${diffPercent}% Expected Growth`;
            diffEl.className = 'trend up';
            diffEl.style.color = 'var(--primary)';
        } else {
            diffEl.textContent = `▼ ${diffPercent}% Expected Drop`;
            diffEl.className = 'trend down';
            diffEl.style.color = 'var(--danger)';
        }

        // Best Mandi
        document.getElementById('bestMandiName').textContent = data.bestMandi.name;
        document.getElementById('mandiPrice').textContent = `Est. Price: ₹${data.bestMandi.price}`;

        // Crop Suggestions
        const suggBox = document.getElementById('cropSuggestionsBox');
        suggBox.innerHTML = ''; // Clear old logic

        if (data.cropSuggestion && data.cropSuggestion.length > 0) {
            data.cropSuggestion.forEach(sug => {
                let badgeClass = 'profit-medium';
                if (sug.profit.includes('High')) badgeClass = 'profit-high';
                if (sug.profit.includes('Risk')) badgeClass = 'profit-risk';

                suggBox.innerHTML += `
                    <div class="rec-item ${badgeClass}">
                        <strong>${sug.crop}</strong>
                        <span style="color: #64748B; font-size: 0.9em;">Profitability: ${sug.profit}</span>
                    </div>
                `;
            });
        } else {
            suggBox.innerHTML = '<p>No specific suggestions found. Continue with selected crop if price looks favorable.</p>';
        }

        // SHAP explanations
        const shapBox = document.getElementById('aiExplanationBox');
        shapBox.innerHTML = '';
        if (data.shap_explanations) {
            const exp = data.shap_explanations;
            for (const [feature, impactValue] of Object.entries(exp)) {
                if (Math.abs(impactValue) < 0.1) continue; // ignore very small impacts
                
                const isPositive = impactValue > 0;
                const impactColor = isPositive ? 'var(--primary)' : 'var(--danger)';
                const icon = isPositive ? '▲' : '▼';
                
                shapBox.innerHTML += `
                    <div class="rec-item" style="border-left: 4px solid ${impactColor}; padding: 10px; background: rgba(255,255,255,0.5);">
                        <strong style="text-transform: capitalize;">${feature.replace('_', ' ')}</strong><br>
                        <span style="color: ${impactColor}; font-weight: bold;">${icon} Impact: ₹${Math.abs(impactValue).toFixed(2)}</span>
                    </div>
                `;
            }
        } else {
            shapBox.innerHTML = '<p>No AI explanation available for this prediction.</p>';
        }
    }

    // 5. Chart.js Implementation
    function renderChart(historyPrices, predictedPrice, cropName) {
        const ctx = document.getElementById('priceChart').getContext('2d');

        // Destroy old chart if exists
        if (priceChart) {
            priceChart.destroy();
        }

        const labels = Array.from({ length: historyPrices.length }, (_, i) => `Month ${i + 1}`);
        labels.push('Next Month (Predicted)');

        const dataPoints = [...historyPrices, null];

        // Create predicted points array
        const predictedPoints = new Array(labels.length).fill(null);
        predictedPoints[labels.length - 2] = historyPrices[historyPrices.length - 1];
        predictedPoints[labels.length - 1] = predictedPrice;

        const gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, 'rgba(46, 204, 113, 0.4)');
        gradient.addColorStop(1, 'rgba(46, 204, 113, 0.0)');

        priceChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: `Historical Price (${cropName})`,
                        data: dataPoints,
                        borderColor: '#2C3E50',
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        tension: 0.4,
                        pointBackgroundColor: '#2C3E50',
                        spanGaps: true
                    },
                    {
                        label: 'Predicted Price',
                        data: predictedPoints,
                        borderColor: '#2ECC71',
                        backgroundColor: gradient,
                        borderWidth: 3,
                        borderDash: [5, 5],
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: '#2ECC71',
                        pointRadius: 6,
                        pointHoverRadius: 8,
                        spanGaps: true
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true, // Changed to true
                aspectRatio: 2, // Add fixed aspect ratio (width/height)
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed.y !== null) {
                                    label += '₹' + context.parsed.y;
                                }
                                return label;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        grid: { color: '#E2E8F0' },
                        max: Math.max(...historyPrices, predictedPrice) * 1.1 // Add some padding
                    },
                    x: {
                        grid: { display: false }
                    }
                },
                layout: {
                    padding: {
                        left: 10,
                        right: 10,
                        top: 10,
                        bottom: 10
                    }
                }
            }
        });
    }
});
