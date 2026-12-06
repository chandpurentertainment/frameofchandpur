import { signInWithPopup, signOut } from 'firebase/auth';
import { ADMIN_EMAIL, auth, googleProvider, isAuthorizedAdminEmail } from '../firebase';
import { ensureAdminUserRecord } from './cloudStore';

const PWD_STORAGE_KEY = 'foc_admin_pwd_hash_v2';
const SESSION_STORAGE_KEY = 'foc_admin_session_active';
const SALT = 'foc_frame_chandpur_secure_salt_2026';
const DEFAULT_INITIAL_HASH = '4044a57f543cac4f1737b868c71e83b1b926426b0d65282da9a345a8fe9e8fd5';

export async function hashString(value: string): Promise<string> {
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(value + SALT);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    let hash = 0;
    const str = value + SALT;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return Math.abs(hash).toString(16);
  }
}

export async function verifyAdminPassword(inputPassword: string): Promise<boolean> {
  const currentHash = localStorage.getItem(PWD_STORAGE_KEY) || DEFAULT_INITIAL_HASH;
  const inputHash = await hashString(inputPassword);
  return inputHash === currentHash;
}

export async function changeAdminPassword(
  oldPassword: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  const isOldValid = await verifyAdminPassword(oldPassword);
  if (!isOldValid) {
    return { success: false, message: 'বর্তমান পাসওয়ার্ডটি সঠিক নয়।' };
  }
  if (!newPassword || newPassword.length < 6) {
    return { success: false, message: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' };
  }

  const newHash = await hashString(newPassword);
  localStorage.setItem(PWD_STORAGE_KEY, newHash);
  return { success: true, message: 'অ্যাডমিন পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।' };
}

export function isCloudAdminConnected(): boolean {
  const user = auth.currentUser;
  return Boolean(user && isAuthorizedAdminEmail(user.email, user.emailVerified));
}

export function isUserAdminAuthenticated(): boolean {
  if (isCloudAdminConnected()) {
    return true;
  }
  try {
    return sessionStorage.getItem(SESSION_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAdminAuthenticatedSession(authenticated: boolean): void {
  try {
    if (authenticated) {
      sessionStorage.setItem(SESSION_STORAGE_KEY, 'true');
    } else {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export async function signInAdminWithGoogle(): Promise<{
  success: boolean;
  email?: string;
  error?: string;
}> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;

    if (!isAuthorizedAdminEmail(user.email, user.emailVerified)) {
      await signOut(auth);
      setAdminAuthenticatedSession(false);
      return {
        success: false,
        error: `দুঃখিত! "${user.email || 'এই অ্যাকাউন্ট'}" অ্যাডমিন হিসেবে অনুমোদিত নয়। অনুগ্রহ করে অনুমোদিত অ্যাডমিন ই-মেইল (${ADMIN_EMAIL}) দিয়ে লগইন করুন।`,
      };
    }

    setAdminAuthenticatedSession(true);
    await ensureAdminUserRecord();
    return {
      success: true,
      email: user.email || ADMIN_EMAIL,
    };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-closed-by-user') {
      return {
        success: false,
        error: 'লগইন পপ-আপটি বন্ধ করা হয়েছে। আবার চেষ্টা করুন।',
      };
    }
    if (code === 'auth/popup-blocked') {
      return {
        success: false,
        error: 'ব্রাউজার পপ-আপ ব্লক করেছে। অনুগ্রহ করে পপ-আপ অনুমতি দিয়ে আবার ক্লিক করুন।',
      };
    }
    return {
      success: false,
      error: 'Google অ্যাডমিন লগইনে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
    };
  }
}

export async function signOutAdmin(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // ignore
  }
  setAdminAuthenticatedSession(false);
}
