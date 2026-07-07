const seasonalFactors = {
    rice: [1.0, 0.95, 0.9, 0.85, 0.9, 0.95, 1.0, 1.05, 1.1, 1.15, 1.05, 1.0], // Jan to Dec
    wheat: [1.1, 1.15, 1.05, 0.9, 0.85, 0.9, 0.95, 1.0, 1.02, 1.05, 1.08, 1.1],
    onion: [1.2, 1.1, 0.9, 0.8, 0.85, 0.9, 1.0, 1.1, 1.25, 1.3, 1.25, 1.2],
    tomato: [1.1, 1.0, 0.9, 0.95, 1.05, 1.2, 1.25, 1.15, 1.0, 0.95, 1.0, 1.15],
    soybean: [1.0, 1.0, 0.95, 0.9, 0.95, 1.0, 1.05, 1.1, 1.05, 0.85, 0.9, 0.95],
    cotton: [1.0, 1.02, 1.05, 1.0, 0.95, 0.9, 0.92, 0.95, 1.0, 1.05, 0.9, 0.95],
    maize: [1.05, 1.0, 0.95, 0.88, 0.92, 0.95, 1.0, 1.05, 1.1, 0.9, 0.92, 0.98],
    groundnut: [1.0, 1.02, 0.95, 0.88, 0.92, 0.95, 0.98, 1.02, 1.05, 0.9, 0.92, 0.98],
    default: [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]
};

const getSeasonalFactor = (crop, month) => {
    if (!crop || !month) return 1.0;
    const c = crop.toLowerCase().trim();
    const factors = seasonalFactors[c] || seasonalFactors.default;
    return factors[month - 1] || 1.0;
};

const calculateVolatility = (historicalPrices) => {
    if (!historicalPrices || historicalPrices.length === 0) return 0;
    const subset = historicalPrices.slice(-8);
    const n = subset.length;
    const mean = subset.reduce((a, b) => a + b, 0) / n;
    const variance = subset.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n;
    return Math.sqrt(variance);
};

const detectTrend = (historicalPrices) => {
    if (!historicalPrices || historicalPrices.length < 2) return 'stable';
    const n = historicalPrices.length;

    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumX2 = 0;

    const count = Math.min(n, 8);
    const subset = historicalPrices.slice(-count);
    const m = subset.length;

    for (let i = 0; i < m; i++) {
        sumX += i;
        sumY += subset[i];
        sumXY += i * subset[i];
        sumX2 += i * i;
    }

    const denominator = (m * sumX2 - sumX * sumX);
    if (denominator === 0) return 'stable';
    const slope = (m * sumXY - sumX * sumY) / denominator;

    const threshold = 0.005 * (sumY / m); // 0.5% threshold
    if (slope > threshold) return 'rising';
    if (slope < -threshold) return 'falling';
    return 'stable';
};

const getWeeklyForecast = (historicalPrices, crop, startMonth) => {
    if (!historicalPrices || historicalPrices.length === 0) return [];

    const volatility = calculateVolatility(historicalPrices);
    const trend = detectTrend(historicalPrices);

    const n = historicalPrices.length;
    const k = Math.min(n, 4);
    let weightedSum = 0;
    let weightSum = 0;
    for (let i = 0; i < k; i++) {
        const idx = n - k + i;
        const weight = i + 1;
        weightedSum += historicalPrices[idx] * weight;
        weightSum += weight;
    }
    const wma = weightedSum / weightSum;

    const forecast = [];
    let currentBase = wma;

    for (let w = 1; w <= 4; w++) {
        let adjustment = 0;
        if (trend === 'rising') adjustment = volatility * 0.2 * w;
        if (trend === 'falling') adjustment = -volatility * 0.2 * w;

        const targetMonth = startMonth ? ((startMonth - 1 + Math.floor((w + 2) / 4)) % 12 + 1) : 5;
        const factor = getSeasonalFactor(crop || 'default', targetMonth);

        const pred = (currentBase + adjustment) * factor;
        forecast.push(Math.round(pred));
    }
    return forecast;
};

const predictPrice = (historicalPrices, crop = 'default', month = 5) => {
    // If the input is not array, or array is empty, return defaults
    if (!Array.isArray(historicalPrices) || historicalPrices.length === 0) {
        return {
            predictedPrice: 0,
            weeklyForecast: [],
            trend: 'stable',
            volatility: 0,
            confidenceLow: 0,
            confidenceHigh: 0
        };
    }

    const n = historicalPrices.length;
    let weightedSum = 0;
    let weightSum = 0;

    for (let i = 0; i < n; i++) {
        const weight = i + 1;
        weightedSum += historicalPrices[i] * weight;
        weightSum += weight;
    }

    const wma = weightedSum / weightSum;
    const factor = getSeasonalFactor(crop, month);
    const predictedPrice = Math.round(wma * factor);

    const volatility = calculateVolatility(historicalPrices);
    const trend = detectTrend(historicalPrices);
    const weeklyForecast = getWeeklyForecast(historicalPrices, crop, month);

    const confidenceLow = Math.round(predictedPrice - 1.96 * volatility);
    const confidenceHigh = Math.round(predictedPrice + 1.96 * volatility);

    return {
        predictedPrice,
        weeklyForecast,
        trend,
        volatility: Math.round(volatility * 100) / 100,
        confidenceLow: Math.max(0, confidenceLow),
        confidenceHigh
    };
};

module.exports = {
    predictPrice,
    getWeeklyForecast,
    detectTrend,
    calculateVolatility,
    getSeasonalFactor
};
