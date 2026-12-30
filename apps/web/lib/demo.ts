/**
 * Controls visibility of 1-Click Demo Sign-In buttons.
 * Disabled in production unless NEXT_PUBLIC_ENABLE_DEMO_LOGIN="true" is explicitly set.
 */
export function isDemoLoginEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === 'true') {
    return true;
  }
  return process.env.NODE_ENV !== 'production';
}
