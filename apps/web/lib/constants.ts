export const ROOM_TYPE_OPTIONS = [
  { value: 'SINGLE', label: 'Single' },
  { value: 'DOUBLE', label: 'Double' },
  { value: 'TRIPLE', label: 'Triple' },
] as const;

export const GENDER_OPTIONS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
] as const;

export const RESIDENT_STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'BED_ALLOCATED', label: 'Bed Allocated' },
  { value: 'READY_FOR_CHECKIN', label: 'Ready for Check-in' },
  { value: 'INVITED', label: 'Invited' },
  { value: 'CHECKOUT_REQUESTED', label: 'Checkout Requested' },
] as const;

export const PAYMENT_METHOD_OPTIONS = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
] as const;

export const STAFF_ROLE_OPTIONS = [
  { value: 'PG_MANAGER', label: 'Manager' },
  { value: 'PG_STAFF', label: 'Staff' },
] as const;

export const BILLING_CYCLE_OPTIONS = [
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'QUARTERLY', label: 'Quarterly' },
] as const;

export const NOTIFICATION_CHANNEL_OPTIONS = [
  { value: 'WHATSAPP', label: 'WhatsApp' },
  { value: 'SMS', label: 'SMS' },
  { value: 'EMAIL', label: 'Email' },
] as const;

export const ID_TYPE_CONFIG = {
  AADHAAR: {
    label: 'Aadhaar Number',
    placeholder: '123456789012',
    maxLength: 12,
    sanitize: (v: string) => v.replace(/\D/g, '').slice(0, 12),
    regex: /^[0-9]{12}$/,
    errorMsg: 'Aadhaar Number must be exactly 12 digits.',
  },
  PAN: {
    label: 'PAN Number',
    placeholder: 'ABCDE1234F',
    maxLength: 10,
    sanitize: (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10),
    regex: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
    errorMsg: 'PAN Number must follow format ABCDE1234F.',
  },
  PASSPORT: {
    label: 'Passport Number',
    placeholder: 'A1234567',
    maxLength: 9,
    sanitize: (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9),
    regex: /^[A-Z0-9]{7,9}$/,
    errorMsg: 'Passport Number must be 7–9 alphanumeric characters.',
  },
} as const;
