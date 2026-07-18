# Kisan Seva (किसान सेवा)
### *AI-Powered Smart Agriculture & P2P Marketplace Ecosystem*

---

## 1. Project Title & Core Idea

### **Project Title**: Kisan Seva
### **Core Idea**
**Kisan Seva** is a mobile-first, multilingual, intelligence-driven agricultural platform designed to empower smallholder Indian farmers by bridging information gaps and eliminating intermediary exploitation. 

The platform blends:
1. **Generative AI (Google Gemini 3.5 Flash)** to translate real-time market data into localized, actionable business intelligence for crop selling.
2. **Computer Vision (Plant.id API)** to identify crop diseases instantly and provide detailed organic/chemical treatment blueprints.
3. **Interactive GIS Mapping (MapLibre)** to display live Mandi (market) locations and prices, helping farmers decide where to sell.
4. **Direct P2P Marketplace (Supabase)** that allows farmers to sell directly to buyers (wholesalers, retailers, consumers), bypassing predatory middlemen.

---

## 2. Problem Statement

Indian agriculture supports over 58% of the country's population, yet the average farmer faces severe operational inefficiencies:

*   **Information Asymmetry & Price Manipulation**: Farmers do not have easy, real-time access to wholesale market rates (Agmarknet). Local middlemen (*arthiyas*) manipulate prices, buying crops at extremely low rates.
*   **Devastating Crop Diseases**: Plant diseases destroy 20% to 40% of agricultural yields annually. Farmers in remote areas lack immediate access to botanists or agricultural experts, leading to late or incorrect pesticide application.
*   **Intermediary Exploitation**: Due to a lack of direct marketing channels, crops pass through 3–5 middlemen before reaching the end buyer, leaving farmers with only a fraction of the consumer price.
*   **Fragmented Tooling**: Farmers must navigate multiple channels for weather forecasts, news, government subsidy eligibility, and mandi pricing.
*   **Language & Usability Barriers**: Most modern agricultural tech platforms are in English, rendering them inaccessible to the regional farming demographic.

---

## 3. Detailed Description (Features & Workflow)

Kisan Seva solves these challenges by offering a unified, high-performance, and localized mobile experience with two targeted flows:

### **A. Farmer Ecosystem**
1.  **AI-Powered Market Intelligence**:
    *   Integrates with the Government of India's **AGMARKNET Agmarknet API** (`api.data.gov.in`) to fetch daily mandi prices.
    *   Feeds data to the **Google Gemini 3.5 Flash** model to generate short, bite-sized, regional market forecasts and selling suggestions (e.g., "Tomato prices in Raipur have jumped by 15%; consider selling at Raipur Mandi instead of local dealers").
2.  **Instant Plant Pathology (Disease Detection)**:
    *   Farmers capture a photo of an infected leaf using the smartphone camera.
    *   The app uses a fast neural network health assessment (**Plant.id**) to analyze the leaf image, identify the disease (e.g., *Tomato Late Blight*), assess the confidence score, and deliver structured treatment plans across three categories: **Chemical, Organic/Biological, and Cultural/Preventative**.
3.  **Direct Mandi Map View**:
    *   Interactive maps showing all nearby Mandis, complete with color-coded markers based on the current modal price of the farmer's primary crop.
4.  **Weather-Driven Smart Advisories**:
    *   Integrates with OpenWeatherMap to offer 5-day local forecasts with rainfall probabilities, warning farmers when to delay pesticide spraying or harvesting.
5.  **Multilingual Support**:
    *   Fully localized using **i18next** supporting English and Hindi (extensible to other regional languages) for frictionless adoption.

### **B. Buyer & Market Ecosystem**
1.  **P2P Marketplace**:
    *   Farmers list their harvest details (item name, price per quintal/kg, available quantity, photos, pickup location, contact info).
    *   Buyers browse list and map views showing available produce directly in their district, creating a transparent, direct farm-to-table transaction pipeline.
2.  **Farmer Verification (KYC)**:
    *   A robust verification form requiring farmers to provide their primary/secondary crops and regional location details, building trust with institutional buyers.

---

## 4. Tech Stack

Kisan Seva utilizes a cutting-edge, high-performance, and scalable modern stack:

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend Mobile App** | **React Native (Expo 54, TypeScript)** | High-performance cross-platform native iOS & Android application. |
| **Styling & Design** | **Vanilla CSS + Curated HSL Theme Variables** | Premium UI using fluid gradients, card layouts, and accessible color scales. |
| **Database & Auth** | **Supabase (PostgreSQL, Realtime, Storage)** | Real-time backend database, secure image storage (crop listings, KYC documents). |
| **Authentication** | **Clerk Auth (`@clerk/clerk-expo`)** | State-of-the-art authentication system. |
| **AI (Generative)** | **Google Gemini API (`gemini-3.5-flash`)** | Natural language analytics of Agmarknet pricing sheets and agricultural insights. |
| **AI (Computer Vision)** | **Plant.id API (v2 Health Assessment)** | Crop health analysis and instant disease diagnosis. |
| **Maps & GIS** | **MapLibre React Native & Nominatim API** | Vector mapping engine and address geocoding (OpenStreetMap). |
| **State Management** | **TanStack React Query (v5)** | High-performance server state management, caching, and auto-refetches. |
| **Notifications** | **Expo Notifications** | Native push notifications for price alerts and weather warnings. |
| **Localization** | **i18next & react-i18next** | Multi-lingual localization handling translation bundles. |
| **Form Handling** | **React Hook Form + Zod** | Secure, client-side validation of crop listings and KYC entries. |
| **External APIs** | **OpenWeatherMap & Agmarknet Portal** | Live weather alerts and official government commodity pricing logs. |
