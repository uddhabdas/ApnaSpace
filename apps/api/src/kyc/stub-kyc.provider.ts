import { randomUUID } from 'node:crypto';
import type {
  GetKycStatusResult,
  KycProvider,
  KycProviderStatus,
  StartKycInput,
  StartKycResult,
} from './kyc-provider';

type StubSession = {
  status: KycProviderStatus;
  failureReason?: string;
};

/**
 * Dev/CI KYC provider. Never talks to a real Aadhaar vendor.
 * Does not accept or store Aadhaar numbers.
 */
export class StubKycProvider implements KycProvider {
  readonly name = 'stub';
  private readonly sessions = new Map<string, StubSession>();

  async startVerification(_input: StartKycInput): Promise<StartKycResult> {
    const providerReferenceId = `stub_${randomUUID()}`;
    this.sessions.set(providerReferenceId, { status: 'IN_PROGRESS' });
    return { providerReferenceId, status: 'IN_PROGRESS' };
  }

  async getVerificationStatus(providerReferenceId: string): Promise<GetKycStatusResult> {
    const session = this.sessions.get(providerReferenceId);
    if (!session) {
      return { status: 'EXPIRED', failureReason: 'Unknown provider reference' };
    }
    return { status: session.status, failureReason: session.failureReason };
  }

  async simulateResult(
    providerReferenceId: string,
    outcome: 'VERIFIED' | 'FAILED' | 'EXPIRED',
    failureReason?: string,
  ): Promise<void> {
    this.sessions.set(providerReferenceId, {
      status: outcome,
      failureReason: outcome === 'FAILED' ? failureReason ?? 'Stub verification failed' : undefined,
    });
  }
}
