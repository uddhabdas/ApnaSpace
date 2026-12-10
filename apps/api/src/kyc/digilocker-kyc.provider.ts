import { randomUUID } from 'node:crypto';
import { getEnv } from '@apnaspace/config';
import type {
  GetKycStatusResult,
  KycProvider,
  KycProviderStatus,
  StartKycInput,
  StartKycResult,
} from './kyc-provider';

type SessionRecord = {
  status: KycProviderStatus;
  failureReason?: string;
  residentId: string;
};

/**
 * DigiLocker via Setu (or compatible) gateway. Stores only session references — no Aadhaar numbers.
 */
export class DigilockerKycProvider implements KycProvider {
  readonly name = 'digilocker';

  private readonly sessions = new Map<string, SessionRecord>();

  async startVerification(input: StartKycInput): Promise<StartKycResult> {
    const env = getEnv();
    const clientId = env.KYC_PROVIDER_KEY;
    const clientSecret = env.KYC_PROVIDER_SECRET;
    if (!clientId || !clientSecret) {
      throw new Error('DigiLocker client id/secret (KYC_PROVIDER_KEY/SECRET) required');
    }

    const providerReferenceId = `dg_${randomUUID()}`;
    const redirectUri =
      env.DIGILOCKER_REDIRECT_URI ||
      `${env.API_PUBLIC_URL}/kyc/me/digilocker/callback`;

    const initRes = await fetch(`${env.DIGILOCKER_BASE_URL}/api/digilocker/sandbox/init`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': clientId,
        'x-client-secret': clientSecret,
      },
      body: JSON.stringify({
        redirectUrl: redirectUri,
        consent: true,
        externalId: providerReferenceId,
        customerIdentifier: input.mobile,
        customerName: input.fullName ?? 'Resident',
      }),
    });

    if (!initRes.ok) {
      const text = await initRes.text();
      throw new Error(`DigiLocker init failed: ${initRes.status} ${text}`);
    }

    const json = (await initRes.json()) as { id?: string; url?: string; status?: string };
    const ref = json.id ?? providerReferenceId;
    this.sessions.set(ref, {
      status: 'IN_PROGRESS',
      residentId: input.residentId,
    });

    return {
      providerReferenceId: ref,
      status: 'IN_PROGRESS',
      redirectUrl: json.url,
    };
  }

  async getVerificationStatus(providerReferenceId: string): Promise<GetKycStatusResult> {
    const local = this.sessions.get(providerReferenceId);
    if (local?.status === 'VERIFIED' || local?.status === 'FAILED' || local?.status === 'EXPIRED') {
      return { status: local.status, failureReason: local.failureReason };
    }

    const env = getEnv();
    try {
      const res = await fetch(
        `${env.DIGILOCKER_BASE_URL}/api/digilocker/sandbox/status/${providerReferenceId}`,
        {
          headers: {
            'x-client-id': env.KYC_PROVIDER_KEY,
            'x-client-secret': env.KYC_PROVIDER_SECRET,
          },
        },
      );
      if (!res.ok) {
        return { status: 'IN_PROGRESS' };
      }
      const json = (await res.json()) as { status?: string; error?: string };
      const status = this.mapRemote(json.status);
      if (local) {
        this.sessions.set(providerReferenceId, {
          ...local,
          status,
          failureReason: json.error,
        });
      }
      return { status, failureReason: json.error };
    } catch {
      return { status: local?.status ?? 'IN_PROGRESS' };
    }
  }

  async applyWebhookOutcome(
    providerReferenceId: string,
    outcome: 'VERIFIED' | 'FAILED' | 'EXPIRED',
    failureReason?: string,
  ): Promise<void> {
    const existing = this.sessions.get(providerReferenceId) ?? {
      status: 'IN_PROGRESS' as const,
      residentId: '',
    };
    this.sessions.set(providerReferenceId, {
      ...existing,
      status: outcome,
      failureReason,
    });
  }

  private mapRemote(status?: string): KycProviderStatus {
    const s = (status ?? '').toLowerCase();
    if (['success', 'verified', 'complete', 'completed'].includes(s)) return 'VERIFIED';
    if (['failed', 'rejected'].includes(s)) return 'FAILED';
    if (['expired'].includes(s)) return 'EXPIRED';
    return 'IN_PROGRESS';
  }
}