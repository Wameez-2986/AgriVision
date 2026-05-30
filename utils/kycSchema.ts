import { z } from 'zod';

export const kycSchema = z.object({
  // Step 1: Personal Information
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  phoneNumber: z.string().length(10, 'Phone number must be exactly 10 digits').regex(/^\d+$/, 'Phone number must contain only numbers'),
  dateOfBirth: z.date().refine((date) => {
    const today = new Date();
    let age = today.getFullYear() - date.getFullYear();
    const m = today.getMonth() - date.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < date.getDate())) {
      age--;
    }
    return age >= 18;
  }, 'You must be at least 18 years old'),
  gender: z.enum(['Male', 'Female', 'Other']),

  // Step 2: Address Details
  houseNo: z.string().min(1, 'House No. / Village is required'),
  gramPanchayat: z.string().min(1, 'Gram Panchayat is required'),
  district: z.string().min(1, 'District is required'),
  state: z.string().min(1, 'State is required'),
  pinCode: z.string().length(6, 'PIN Code must be exactly 6 digits').regex(/^\d+$/, 'PIN Code must contain only numbers'),
  landmark: z.string().optional(),

  // Step 3: Crop Information
  primaryCrop: z.string().min(1, 'Primary crop is required'),
  secondaryCrop: z.string().optional(),
  otherCrops: z.array(z.string()).optional(),

  // Step 4: Consent
  confirmCorrect: z.boolean().refine(val => val === true, {
    message: 'You must confirm the information',
  }),
  agreeTerms: z.boolean().refine(val => val === true, {
    message: 'You must agree to terms',
  }),
  authorizeData: z.boolean().refine(val => val === true, {
    message: 'You must authorize data use',
  }),
});

export type KYCFormData = z.infer<typeof kycSchema>;

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
].map(state => ({ label: state, value: state }));

export const CROP_OPTIONS = [
  { label: 'Rice', value: 'Rice' },
  { label: 'Wheat', value: 'Wheat' },
  { label: 'Cotton', value: 'Cotton' },
  { label: 'Sugarcane', value: 'Sugarcane' },
  { label: 'Maize', value: 'Maize' },
  { label: 'Pulses', value: 'Pulses' },
  { label: 'Oilseeds', value: 'Oilseeds' },
  { label: 'Jute', value: 'Jute' },
  { label: 'Spices', value: 'Spices' },
  { label: 'Vegetables', value: 'Vegetables' },
  { label: 'Fruits', value: 'Fruits' },
];
