import { z } from 'zod';
import { securityAuditLogger } from './securityAuditLogger';

/**
 * Sanitize plain text inputs to prevent XSS (Script Injection), SQL injection,
 * and dangerous control character exploitation.
 */
export const sanitizeTextInput = (input?: string | null, maxLength: number = 500): string => {
  if (!input || typeof input !== 'string') return '';

  let sanitized = input
    // Remove HTML and script tags
    .replace(/<[^>]*>?/gm, '')
    // Remove inline event handlers (onerror=, onload=, etc.)
    .replace(/on\w+\s*=/gi, '')
    // Remove javascript: and data: URIs
    .replace(/(javascript|data):/gi, '')
    // Remove dangerous control characters
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim();

  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }

  return sanitized;
};

/**
 * Sanitize search queries for marketplace and news screens.
 */
export const sanitizeSearchQuery = (query?: string | null): string => {
  if (!query) return '';
  const sanitized = sanitizeTextInput(query, 100);
  // Remove regex special characters that could cause catastrophic backtracking
  return sanitized.replace(/[.*+?^${}()|[\]\\]/g, '');
};

/**
 * Validates image upload parameters to prevent path traversal and unvalidated file type execution.
 */
export const validateImageUpload = (
  fileUriOrBase64: string,
  maxSizeBytes: number = 5 * 1024 * 1024 // 5 MB
): { isValid: boolean; error?: string } => {
  if (!fileUriOrBase64) {
    return { isValid: false, error: 'No image file provided.' };
  }

  // Path traversal check
  if (fileUriOrBase64.includes('../') || fileUriOrBase64.includes('..\\')) {
    securityAuditLogger.logEvent(
      'SECURITY_VIOLATION',
      'CRITICAL',
      'Path traversal attempt detected in image upload URL',
      { fileUriPrefix: fileUriOrBase64.substring(0, 50) }
    );
    return { isValid: false, error: 'Invalid file path.' };
  }

  // Base64 validation
  if (fileUriOrBase64.startsWith('data:')) {
    const isImageBase64 = /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(fileUriOrBase64);
    if (!isImageBase64) {
      return { isValid: false, error: 'Only JPEG, PNG, and WEBP image formats are supported.' };
    }
    // Estimate base64 payload size
    const stringLength = fileUriOrBase64.length - (fileUriOrBase64.indexOf(',') + 1);
    const sizeInBytes = (stringLength * 3) / 4;
    if (sizeInBytes > maxSizeBytes) {
      return { isValid: false, error: 'Image size exceeds maximum limit of 5MB.' };
    }
    return { isValid: true };
  }

  // URI Scheme check
  const isAllowedScheme = 
    fileUriOrBase64.startsWith('file://') || 
    fileUriOrBase64.startsWith('ph://') || 
    fileUriOrBase64.startsWith('content://') ||
    fileUriOrBase64.startsWith('https://');

  if (!isAllowedScheme) {
    return { isValid: false, error: 'Invalid image URI scheme.' };
  }

  return { isValid: true };
};

/**
 * Strict Zod Validation Schema for Farmer Product Submissions
 */
export const productSchema = z.object({
  name: z.string()
    .min(2, 'Product name must be at least 2 characters long.')
    .max(100, 'Product name cannot exceed 100 characters.')
    .transform(val => sanitizeTextInput(val, 100)),

  price: z.number()
    .positive('Price must be a positive number.')
    .max(1000000, 'Price exceeds maximum allowed amount (₹10,00,000).'),

  quantity: z.number()
    .positive('Quantity must be greater than zero.')
    .max(100000, 'Quantity exceeds maximum allowed limit (100,000 units).'),

  unit: z.enum(['Quintal', 'Kg', 'Tonne', 'Litre', 'Dozen', 'Piece']),

  category: z.string()
    .min(2, 'Category is required.')
    .max(50)
    .transform(val => sanitizeTextInput(val, 50)),

  location: z.string()
    .min(2, 'Location is required.')
    .max(150)
    .transform(val => sanitizeTextInput(val, 150)),

  farmerPhone: z.string()
    .length(10, 'Phone number must be exactly 10 digits.')
    .regex(/^\d+$/, 'Phone number must contain only numbers.'),
});

export type ProductFormData = z.infer<typeof productSchema>;

/**
 * Strict Zod Validation Schema for Order Placement
 */
export const orderSchema = z.object({
  productId: z.string().min(1, 'Product ID is required.'),
  farmerId: z.string().min(1, 'Farmer ID is required.'),
  quantity: z.number().positive('Quantity must be greater than zero.'),
  totalPrice: z.number().positive('Total price must be positive.'),
  deliveryAddress: z.string()
    .min(5, 'Delivery address must be at least 5 characters long.')
    .max(300, 'Delivery address cannot exceed 300 characters.')
    .transform(val => sanitizeTextInput(val, 300))
    .refine(val => val.length >= 5, 'Delivery address must be at least 5 characters long.'),
});

export type OrderFormData = z.infer<typeof orderSchema>;

/**
 * Strict Zod Validation Schema for Chat Messages
 */
export const messageSchema = z.object({
  receiverId: z.string().min(1, 'Receiver ID is required.'),
  content: z.string()
    .min(1, 'Message content cannot be empty.')
    .max(1000, 'Message cannot exceed 1000 characters.')
    .transform(val => sanitizeTextInput(val, 1000))
    .refine(val => val.length >= 1, 'Message content cannot be empty.'),
});

export type MessageFormData = z.infer<typeof messageSchema>;

/**
 * Strict Zod Validation Schema for User Role Selection
 */
export const roleSchema = z.object({
  role: z.enum(['farmer', 'buyer']),
  userId: z.string().min(1, 'User ID is required.'),
});
