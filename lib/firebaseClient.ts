import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
};

export function isFirebasePhoneConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebasePhoneConfigured()) return null;
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  return getAuth(app);
}

/**
 * Normalizes a user-entered mobile number into E.164 format required by Firebase Phone Auth.
 * Defaults 10-digit Indian mobile numbers (or 0-prefixed 10 digits) to +91.
 */
export function formatE164Phone(rawPhone: string): string {
  const cleaned = rawPhone.trim().replace(/[\s\-().]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) {
    return `+${cleaned.slice(1).replace(/\D/g, '')}`;
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+91${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

export function getFirebaseOtpErrorMessage(err: any): string {
  const code = String(err?.code || '');
  switch (code) {
    case 'auth/invalid-phone-number':
      return 'Invalid mobile number. Include country code (e.g. +91XXXXXXXXXX or 10-digit Indian mobile number).';
    case 'auth/missing-phone-number':
      return 'Please enter your mobile number.';
    case 'auth/too-many-requests':
      return 'Too many OTP attempts from this device or number. Please wait a few minutes and try again.';
    case 'auth/quota-exceeded':
      return 'Firebase SMS quota exceeded for this project. Please check your Firebase Phone Auth quota.';
    case 'auth/operation-not-allowed':
      return 'Phone Sign-In is disabled in Firebase Console. Enable Authentication > Sign-in method > Phone.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Console (Authentication > Settings > Authorized domains).';
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA verification failed. Please try again.';
    case 'auth/invalid-verification-code':
      return 'Incorrect 6-digit OTP code. Please check the SMS on your phone and try again.';
    case 'auth/code-expired':
      return 'This OTP code has expired. Please click Resend OTP to receive a new SMS.';
    case 'auth/billing-not-enabled':
      return 'Firebase SMS requires a Blaze billing plan (or configured test phone numbers) in Firebase Console.';
    default:
      return err?.message || 'Unable to verify mobile OTP via Firebase. Please try again.';
  }
}
