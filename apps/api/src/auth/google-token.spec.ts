import { UnauthorizedException } from '@nestjs/common';
import { verifyGoogleIdToken } from './google-token';

describe('verifyGoogleIdToken', () => {
  const clientId = 'test-client-id.apps.googleusercontent.com';
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('rejects when client id is empty', async () => {
    await expect(verifyGoogleIdToken('token', '')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('accepts valid tokeninfo payload', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        aud: clientId,
        sub: 'google-sub-1',
        email: 'resident1@demo-pg-alpha.example',
        email_verified: 'true',
        exp: String(Math.floor(Date.now() / 1000) + 3600),
      }),
    }) as typeof fetch;

    const result = await verifyGoogleIdToken('fake-token', clientId);
    expect(result.email).toBe('resident1@demo-pg-alpha.example');
    expect(result.sub).toBe('google-sub-1');
  });
});