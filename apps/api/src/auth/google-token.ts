import { UnauthorizedException } from '@nestjs/common';

type GoogleTokenInfo = {
  aud?: string;
  sub?: string;
  email?: string;
  email_verified?: string;
  exp?: string;
};

export async function verifyGoogleIdToken(
  idToken: string,
  clientId: string,
): Promise<{ sub: string; email: string }> {
  const trimmedClient = clientId.trim();
  if (!trimmedClient) {
    throw new UnauthorizedException('Google sign-in is not configured');
  }

  const url = new URL('https://oauth2.googleapis.com/tokeninfo');
  url.searchParams.set('id_token', idToken);

  let payload: GoogleTokenInfo;
  try {
    const res = await fetch(url.toString());
    if (!res.ok) {
      throw new UnauthorizedException('Invalid Google sign-in token');
    }
    payload = (await res.json()) as GoogleTokenInfo;
  } catch (err) {
    if (err instanceof UnauthorizedException) throw err;
    throw new UnauthorizedException('Unable to verify Google sign-in');
  }

  if (!payload.sub || !payload.email) {
    throw new UnauthorizedException('Google account did not return an email');
  }

  if (payload.aud !== trimmedClient) {
    throw new UnauthorizedException('Google sign-in token audience mismatch');
  }

  const verified =
    payload.email_verified === 'true' || payload.email_verified === '1';
  if (!verified) {
    throw new UnauthorizedException('Google email is not verified');
  }

  const expSec = payload.exp ? Number(payload.exp) : 0;
  if (expSec > 0 && expSec * 1000 < Date.now() - 60_000) {
    throw new UnauthorizedException('Google sign-in token expired');
  }

  return { sub: payload.sub, email: payload.email.trim().toLowerCase() };
}