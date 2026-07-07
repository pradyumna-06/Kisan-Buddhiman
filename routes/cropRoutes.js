const express = require('express');
const router = express.Router();
const path = require('path');
const axios = require('axios');

const dataPath = path.join(__dirname, '../data/cropPrices.json');
const db = require(dataPath);

// Map frontend crops to ones known by ml model (agmarknet typically has specific spellings)
const ML_URL = 'http://127.0.0.1:8000';

// GET /api/crops
router.get('/crops', (req, res) => {
    res.json(db.crops);
});

// POST /api/predict
router.post('/predict', async (req, res) => {
    const { crop, mandi, month } = req.body;

    if (!crop || !db.crops.includes(crop)) {
        return res.status(400).json({ success: false, message: 'Invalid or missing crop.' });
    }

    const history = db.historicalPrices[crop] || [];
    const prevPrice = history.length > 0 ? history[history.length - 1] : 0;
    
    let predictedPrice = prevPrice;
    let shap_explanations = null;

    // Call ML Service for Price Prediction
    try {
        const payload = {
            commodity: crop,
            mandi: mandi || "nashik", // default fallback
            month: month || new Date().getMonth() + 1,
            prev_month_price: prevPrice
        };
        const mlRes = await axios.post(`${ML_URL}/predict-price`, payload);
        if (mlRes.data.predicted_price) {
            predictedPrice = Math.round(mlRes.data.predicted_price);
            shap_explanations = mlRes.data.shap_explanations;
        }
    } catch (error) {
        console.error("ML Service Price Prediction Error:", error.message);
        // Fallback to mock logic if ML service is down/failing
        predictedPrice = prevPrice * 1.05; // mock 5% increase
    }

    let recommendedCrop = null;
    let crop_shap = null;
    
    // Call ML Service for Crop Recommendation using mock soil data if not provided
    try {
        const { N, P, K, temperature, humidity, ph, rainfall } = req.body;
        const cropPayload = {
            N: N || 90,
            P: P || 42,
            K: K || 43,
            temperature: temperature || 20.8,
            humidity: humidity || 82.0,
            ph: ph || 6.5,
            rainfall: rainfall || 202.9
        };
        const cropRes = await axios.post(`${ML_URL}/crop-recommendation`, cropPayload);
        if (cropRes.data.recommended_crop) {
            recommendedCrop = cropRes.data.recommended_crop;
        }
    } catch (error) {
         console.error("ML Service Crop Recommendation Error:", error.message);
    }

    // Find best mandi (from JSON for now for prototype)
    const suitableMandis = db.mandis.filter(m => m.crops.includes(crop));
    
    let bestMandi = null;
    if (suitableMandis.length > 0) {
        suitableMandis.sort((a, b) => b.premium - a.premium);
        const topMandi = suitableMandis[0];
        bestMandi = {
            name: topMandi.name,
            price: predictedPrice + topMandi.premium
        };
    } else {
        bestMandi = {
            name: mandi || "Local Mandi",
            price: predictedPrice
        };
    }

    // Prepare crop suggestions object
    let cropSuggestion = [];
    if (recommendedCrop) {
        cropSuggestion.push({ crop: recommendedCrop, profit: "High (AI Recommended)" });
    } else {
        cropSuggestion = db.cropSuggestions
            .filter(s => s.suitableFor.includes(crop))
            .map(s => ({ crop: s.crop, profit: s.profit }));
    }

    res.json({
        history,
        predicted: predictedPrice,
        bestMandi,
        cropSuggestion,
        shap_explanations
    });
});

module.exports = router;
