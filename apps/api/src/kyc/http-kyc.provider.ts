import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type {
  GetKycStatusResult,
  KycProvider,
  KycProviderStatus,
  StartKycInput,
  StartKycResult,
} from './kyc-provider';

/**
 * Configurable HTTP KYC provider adapter (DigiLocker / IDfy / Signzy compatible).
 * Uses KYC_PROVIDER_URL and KYC_PROVIDER_KEY from environment.
 */
export class HttpKycProvider implements KycProvider {
  readonly name: string;
  private readonly logger = new Logger(HttpKycProvider.name);
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(providerName = 'digilocker') {
    this.name = providerName;
    this.apiKey = process.env.KYC_PROVIDER_KEY ?? '';
    this.baseUrl = (process.env.KYC_PROVIDER_URL ?? '').replace(/\/+$/, '');
  }

  async startVerification(input: StartKycInput): Promise<StartKycResult> {
    if (!this.baseUrl || !this.apiKey) {
      throw new Error(`KYC provider "${this.name}" requires KYC_PROVIDER_URL and KYC_PROVIDER_KEY`);
    }

    const res = await fetch(`${this.baseUrl}/verifications`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        referenceId: randomUUID(),
        tenantId: input.tenantId,
        residentId: input.residentId,
        mobile: input.mobile,
        fullName: input.fullName,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      this.logger.error(`KYC start failed (${res.status}): ${body}`);
      throw new Error(`KYC provider error: ${res.status}`);
    }

    const data = (await res.json()) as { providerReferenceId?: string; id?: string; status?: KycProviderStatus };
    return {
      providerReferenceId: data.providerReferenceId ?? data.id ?? `kyc_${randomUUID()}`,
      status: data.status ?? 'IN_PROGRESS',
    };
  }

  async getVerificationStatus(providerReferenceId: string): Promise<GetKycStatusResult> {
    if (!this.baseUrl || !this.apiKey) {
      return { status: 'IN_PROGRESS' };
    }

    const res = await fetch(`${this.baseUrl}/verifications/${encodeURIComponent(providerReferenceId)}`, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
    });

    if (!res.ok) {
      return { status: 'IN_PROGRESS' };
    }

    const data = (await res.json()) as { status?: KycProviderStatus; failureReason?: string };
    return {
      status: data.status ?? 'IN_PROGRESS',
      failureReason: data.failureReason,
    };
  }
}
