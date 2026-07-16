import { z } from 'zod';

export const kycSchema = z.object({
  // Step 1: Personal Information
  fullName: z.string().min(2, 'validation.name_min'),
  phoneNumber: z.string().length(10, 'validation.phone_digits').regex(/^\d+$/, 'validation.phone_numbers'),
  dateOfBirth: z.date().refine((date) => {
    const today = new Date();
    let age = today.getFullYear() - date.getFullYear();
    const m = today.getMonth() - date.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < date.getDate())) {
      age--;
    }
    return age >= 18;
  }, 'validation.age_limit'),
  gender: z.enum(['Male', 'Female', 'Other']),

  // Step 2: Address Details
  houseNo: z.string().min(1, 'validation.house_required'),
  gramPanchayat: z.string().min(1, 'validation.panchayat_required'),
  district: z.string().min(1, 'validation.district_required'),
  state: z.string().min(1, 'validation.state_required'),
  pinCode: z.string().length(6, 'validation.pincode_digits').regex(/^\d+$/, 'validation.pincode_numbers'),
  landmark: z.string().optional(),

  // Step 3: Crop Information
  primaryCrop: z.string().min(1, 'validation.crop_required'),
  secondaryCrop: z.string().optional(),
  otherCrops: z.array(z.string()).optional(),

  // Step 4: Consent
  confirmCorrect: z.boolean().refine(val => val === true, {
    message: 'validation.confirm_required',
  }),
  agreeTerms: z.boolean().refine(val => val === true, {
    message: 'validation.terms_required',
  }),
  authorizeData: z.boolean().refine(val => val === true, {
    message: 'validation.data_required',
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
