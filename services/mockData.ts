export const MOCK_WEATHER = {
  current: { temp: 28, feelsLike: 31, humidity: 65, windSpeed: 12, description: 'Partly Cloudy', icon: 'cloud-sun' },
  forecast: [
    { day: 'Mon', min: 22, max: 30, rainfall: 10, icon: 'cloud-rain' },
    { day: 'Tue', min: 24, max: 32, rainfall: 0, icon: 'sun' },
    { day: 'Wed', min: 25, max: 33, rainfall: 0, icon: 'sun' },
    { day: 'Thu', min: 23, max: 29, rainfall: 40, icon: 'cloud-lightning' },
    { day: 'Fri', min: 22, max: 28, rainfall: 20, icon: 'cloud-rain' },
    { day: 'Sat', min: 24, max: 31, rainfall: 0, icon: 'cloud-sun' },
    { day: 'Sun', min: 25, max: 32, rainfall: 5, icon: 'cloud' },
  ]
};

export const MOCK_PRODUCTS = [
  { id: '1', name: 'Fresh Tomatoes', price: 40, quantity: 150, unit: 'kg', category: 'Vegetables', location: 'Farm A, District 1', farmerPhone: '9876543210', imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400', isActive: true },
  { id: '2', name: 'Premium Wheat', price: 2100, quantity: 50, unit: 'quintal', category: 'Grains', location: 'Farm B, District 2', farmerPhone: '9876543210', imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400', isActive: true },
  { id: '3', name: 'Organic Apples', price: 120, quantity: 500, unit: 'kg', category: 'Fruits', location: 'Orchard C, District 3', farmerPhone: '1112223334', imageUrl: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6fd6c?w=400', isActive: true },
];

export const MOCK_NEWS = [
  { id: '1', headline: 'Govt increases MSP for Wheat by ₹150', source: 'AgriNews India', date: '2026-04-10', description: 'The minimum support price for wheat has been increased by ₹150 for the upcoming rabi season to support farmers amid rising input costs.', imageUrl: 'https://images.unsplash.com/photo-1586771107445-d3ca888129ff?w=400', url: 'https://krishijagran.com/agriculture-world/cabinet-approves-msp-for-rabi-crops-for-marketing-season-2024-25/' },
  { id: '2', headline: 'New organic farming techniques to double yield', source: 'Kisan Weekly', date: '2026-04-12', description: 'Agricultural experts suggest that combining crop rotation with natural pest management will help in doubling the yield without chemical fertilizers.', imageUrl: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400', url: 'https://www.india.gov.in/spotlight/paramparagat-krishi-vikas-yojana' },
  { id: '3', headline: 'Weather Department forecasts normal monsoon', source: 'Weather Daily', date: '2026-04-15', description: 'The upcoming monsoon season is expected to be normal, bringing relief to states that faced drought-like conditions last year.', imageUrl: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?w=400', url: 'https://mausam.imd.gov.in/' },
];

export const MOCK_SUBSIDIES = [
  { id: '1', name: 'PM-KISAN Samman Nidhi', ministry: 'Ministry of Agriculture', type: 'Central', benefit: '₹6000/year to small farmers', landSize: '< 2 hectares', cropType: 'All', incomeGroup: 'Low', applyLink: 'https://pmkisan.gov.in/', details: 'The PM KISAN Scheme offers financial support of ₹6000 per year in three equal installments to eligible farmer families.', eligibility: ['Must own agricultural land', 'Bank account linked to Aadhaar'], requiredDocs: ['Aadhaar Card', 'Land Record (Khatauni)', 'Bank Passbook'] },
  { id: '2', name: 'State Tractor Subsidies', ministry: 'State Dept of Agriculture', type: 'State', benefit: 'Up to 50% off on tractors', landSize: '> 2 hectares', cropType: 'Various', incomeGroup: 'Moderate', applyLink: 'https://agrimachinery.nic.in/', details: 'Get up to 50% subsidies on new tractors. Aimed at promoting mechanization in farming.', eligibility: ['Must have minimum 2 hectares of land', 'Valid tractor driving license'], requiredDocs: ['Aadhaar Card', 'Land Record', 'Quotation from dealer'] },
  { id: '3', name: 'Organic Farming Grant', ministry: 'Ministry of Agriculture', type: 'Central', benefit: '₹10,000 per hectare', landSize: 'Any', cropType: 'Organic', incomeGroup: 'Any', applyLink: 'https://pgsindia-ncof.gov.in/', details: 'Provides financial assistance to promote organic farming across the country.', eligibility: ['Must transition to organic farming', 'Must register with local agriculture department'], requiredDocs: ['Aadhaar Card', 'Land Record', 'Field Inspection Report'] },
];

export const MOCK_FARMERS = [
  { id: '1', fullName: 'Shri Ram Singh', phoneNumber: '9876543210', gender: 'Male', district: 'Raipur', state: 'Chhattisgarh', primaryCrop: 'Rice', secondaryCrop: 'Tomato', verified: true, dateOfBirth: '1985-05-15', houseNo: 'Plot 42', gramPanchayat: 'Green Village', pinCode: '492001' },
  { id: '2', fullName: 'Smt. Anita Patil', phoneNumber: '9123456789', gender: 'Female', district: 'Nashik', state: 'Maharashtra', primaryCrop: 'Onion', secondaryCrop: 'Grapes', verified: true, dateOfBirth: '1992-08-20', houseNo: 'B-12', gramPanchayat: 'Agri Vihar', pinCode: '422001' },
  { id: '3', fullName: 'Vikram Reddy', phoneNumber: '9988776655', gender: 'Male', district: 'Guntur', state: 'Andhra Pradesh', primaryCrop: 'Chilli', secondaryCrop: 'Cotton', verified: false, dateOfBirth: '1980-01-10', houseNo: '101', gramPanchayat: 'Mirchi Nagar', pinCode: '522001' },
  { id: '4', fullName: 'Gurpreet Singh', phoneNumber: '9555444333', gender: 'Male', district: 'Amritsar', state: 'Punjab', primaryCrop: 'Wheat', secondaryCrop: 'Mustard', verified: true, dateOfBirth: '1978-12-05', houseNo: 'Farm House 1', gramPanchayat: 'Pind Majre', pinCode: '143001' },
];
