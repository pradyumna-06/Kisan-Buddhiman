class AlertEngine:
    @staticmethod
    def check_distress_sale(commodity, current_price, month, msp_data, seasonal_profiles):
        """
        Checks if the current transaction is a distress sale due to low prices or below-MSP.
        """
        com = commodity.lower().strip()
        msp = msp_data.get(com, 0.0)
        
        # Check seasonal average price
        profile = seasonal_profiles.get(com, {})
        seasonal_avg = profile.get(month, 0.0)
        
        is_seasonal_low = False
        if seasonal_avg > 0:
            is_seasonal_low = current_price < (0.90 * seasonal_avg)
            
        price_vs_msp = 0.0
        is_below_msp = False
        if msp > 0:
            price_vs_msp = ((current_price - msp) / msp) * 100.0
            is_below_msp = current_price < msp
            
        # Determine alert level
        alert_level = "NONE"
        message = "Market prices are stable."
        local_message = "बाजार की कीमतें स्थिर हैं।"
        avoid_selling = False
        
        if is_below_msp:
            avoid_selling = True
            if price_vs_msp < -15.0:
                alert_level = "DISTRESS"
                message = f"CRITICAL: Current price of {commodity} (₹{int(current_price)}) is {abs(int(price_vs_msp))}% below the government MSP (₹{int(msp)}). Distress selling detected."
                local_message = f"गंभीर चेतावनी: {commodity} की वर्तमान कीमत (₹{int(current_price)}) न्यूनतम समर्थन मूल्य (₹{int(msp)}) से {abs(int(price_vs_msp))}% कम है। बेचने से बचें।"
            else:
                alert_level = "CAUTION"
                message = f"WARNING: Price of {commodity} is below government MSP of ₹{int(msp)} by {abs(int(price_vs_msp))}%. Consider alternative storage or government purchase centers."
                local_message = f"सावधान: {commodity} की कीमत सरकारी न्यूनतम समर्थन मूल्य (₹{int(msp)}) से {abs(int(price_vs_msp))}% कम है।"
        elif is_seasonal_low:
            alert_level = "CAUTION"
            message = f"WARNING: Price is {int((1 - current_price / seasonal_avg)*100)}% below seasonal average (₹{int(seasonal_avg)}) for month {month} due to crop-harvest supply pressure."
            local_message = f"सावधान: फसल कटाई के दबाव के कारण वर्तमान कीमत मौसमी औसत से कम है। यदि संभव हो तो स्टॉक रोकें।"
            avoid_selling = True

        return {
            "is_seasonal_low": is_seasonal_low,
            "seasonal_avg_price": float(seasonal_avg),
            "price_vs_msp": float(price_vs_msp),
            "alert_level": alert_level,
            "message": message,
            "local_message": local_message,
            "avoid_selling": avoid_selling
        }

    @staticmethod
    def check_price_crash(commodity, predicted_prices_4weeks, volatility):
        """
        Detects if prices are projected to decline sharply.
        """
        if not predicted_prices_4weeks or len(predicted_prices_4weeks) < 4:
            return None

        w1_price = predicted_prices_4weeks[0]
        w4_price = predicted_prices_4weeks[-1]
        
        if w1_price <= 0:
            return None
            
        drop_pct = ((w1_price - w4_price) / w1_price) * 100.0

        if drop_pct >= 10.0:
            severity = "CRITICAL" if drop_pct >= 20.0 else "WARNING"
            return {
                "type": "PRICE_CRASH",
                "severity": severity,
                "message": f"Price crash warning: A significant price decline of {int(drop_pct)}% is forecasted over the next 4 weeks for {commodity}.",
                "local_message": f"कीमतों में गिरावट की चेतावनी: अगले 4 हफ्तों में {commodity} की कीमतों में {int(drop_pct)}% गिरावट का अनुमान है।",
                "action_recommended": "Sell immediately before prices decline further, or secure cold storage."
            }
        elif volatility > 0.20:
            return {
                "type": "PRICE_CRASH",
                "severity": "WARNING",
                "message": f"High volatility warning: Price fluctuations of {int(volatility * 100)}% are detected. High risk of price crash.",
                "local_message": f"अत्यधिक अस्थिरता की चेतावनी: {commodity} की कीमतों में भारी उतार-चढ़ाव देखा जा रहा है। जोखिम अधिक है।",
                "action_recommended": "Consider selling a portion of stock now to minimize exposure."
            }
        return None

    @staticmethod
    def check_oversupply(commodity, arrival_index, threshold=0.8):
        """
        Checks if the market is oversupplied based on relative arrival index.
        """
        if arrival_index > threshold:
            pct_over = int(arrival_index * 100)
            return {
                "type": "OVERSUPPLY",
                "severity": "WARNING",
                "message": f"Oversupply alert: Market arrival level is very high ({pct_over}% of peak index). Local mandis may experience downward price pressures.",
                "local_message": f"अत्यधिक आवक चेतावनी: मंडी में फसल की आवक बहुत अधिक है। कीमतें गिर सकती हैं।",
                "action_recommended": "Hold crop or transport to minor nearby mandis with lower arrivals."
            }
        return None

    @staticmethod
    def check_harvest_timing(commodity, month, weather_data):
        """
        Checks if harvest timing coincides with heavy rain risk.
        """
        if not weather_data:
            return None
            
        rainfall = weather_data.get('rainfall_mm', 0.0)
        temp = weather_data.get('temperature_celsius', 25.0)
        
        if rainfall > 100.0:
            return {
                "type": "HARVEST_WARNING",
                "severity": "HIGH",
                "message": f"Harvest warning: Extreme rainfall predicted ({int(rainfall)}mm) which could cause crop rot during harvest season.",
                "local_message": "मौसम चेतावनी: भारी बारिश का अनुमान है, जिससे फसल खराब हो सकती है। कटाई जल्द करें या सुरक्षित रखें।",
                "action_recommended": "Delay harvesting if crops are not mature, or arrange waterproof shelter/tarpaulins immediately."
            }
        return None

    @classmethod
    def get_all_alerts(cls, commodity, mandi, current_price, month, state, msp_data, seasonal_profiles, 
                       predicted_prices_4weeks=None, volatility=0.05, arrival_index=0.5, weather_data=None):
        """
        Runs all check engines and compiles a unified list of active alerts.
        """
        alerts = []
        com = commodity.lower().strip()
        
        # 1. Distress / MSP Check
        distress = cls.check_distress_sale(com, current_price, month, msp_data, seasonal_profiles)
        if distress["alert_level"] != "NONE":
            alerts.append({
                "type": "BELOW_MSP" if distress["price_vs_msp"] < 0 else "DISTRESS",
                "severity": "CRITICAL" if distress["alert_level"] == "DISTRESS" else "WARNING",
                "message": distress["message"],
                "local_message": distress["local_message"],
                "action_recommended": "Avail government procurement schemes or store in warehouses to leverage bank credit."
            })
            
        # 2. Price crash check
        crash = cls.check_price_crash(com, predicted_prices_4weeks, volatility)
        if crash:
            alerts.append(crash)
            
        # 3. Oversupply check
        oversupply = cls.check_oversupply(com, arrival_index)
        if oversupply:
            alerts.append(oversupply)
            
        # 4. Harvest weather warning check
        harvest = cls.check_harvest_timing(com, month, weather_data)
        if harvest:
            alerts.append(harvest)
            
        return alerts
