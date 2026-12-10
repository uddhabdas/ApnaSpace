export type KycProviderStatus = 'PENDING' | 'IN_PROGRESS' | 'VERIFIED' | 'FAILED' | 'EXPIRED';

export type StartKycInput = {
  tenantId: string;
  residentId: string;
  mobile: string;
  fullName?: string | null;
};

export type StartKycResult = {
  providerReferenceId: string;
  status: KycProviderStatus;
  /** DigiLocker / OAuth handoff URL when applicable */
  redirectUrl?: string;
};

export type GetKycStatusResult = {
  status: KycProviderStatus;
  failureReason?: string;
};

export interface KycProvider {
  readonly name: string;
  startVerification(input: StartKycInput): Promise<StartKycResult>;
  getVerificationStatus(providerReferenceId: string): Promise<GetKycStatusResult>;
  /** Test/stub only — real providers use webhooks. */
  simulateResult?(
    providerReferenceId: string,
    outcome: 'VERIFIED' | 'FAILED' | 'EXPIRED',
    failureReason?: string,
  ): Promise<void>;
}

export const KYC_PROVIDER = Symbol('KYC_PROVIDER');
