/**
 * Demo sign-in and OTP bypass UI are allowed only when explicitly enabled for non-production builds.
 */
export function isDemoModeEnabled(): boolean {
  if (process.env.NODE_ENV === 'production') {
    return false;
  }
  const flag = process.env.NEXT_PUBLIC_DEMO_MODE?.trim().toLowerCase();
  if (flag === 'false' || flag === '0') {
    return false;
  }
  return flag === 'true' || flag === '1' || process.env.NODE_ENV === 'development';
}