import { randomUUID } from 'node:crypto';
import type {
  EsignProvider,
  EsignStartInput,
  EsignStartResult,
  EsignStatusResult,
} from './esign-provider';

export class StubEsignProvider implements EsignProvider {
  readonly name = 'stub';
  private sessions = new Map<string, EsignStatusResult>();

  async startSigning(input: EsignStartInput): Promise<EsignStartResult> {
    const providerReferenceId = `esign_stub_${randomUUID()}`;
    this.sessions.set(providerReferenceId, { status: 'PENDING' });
    return {
      providerReferenceId,
      signingUrl: `https://stub.example.com/esign/${providerReferenceId}?agreement=${input.agreementId}`,
    };
  }

  async getStatus(providerReferenceId: string): Promise<EsignStatusResult> {
    return this.sessions.get(providerReferenceId) ?? { status: 'EXPIRED' };
  }

  simulateSigned(providerReferenceId: string): void {
    this.sessions.set(providerReferenceId, { status: 'SIGNED', signedAt: new Date() });
  }
}