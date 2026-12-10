import { getEnv } from '@apnaspace/config';
import type {
  EsignProvider,
  EsignStartInput,
  EsignStartResult,
  EsignStatusResult,
} from './esign-provider';

export class DigioEsignProvider implements EsignProvider {
  readonly name = 'digio';

  private authHeader(): string {
    const env = getEnv();
    const key = env.ESIGN_PROVIDER_KEY;
    const secret = env.ESIGN_API_SECRET || env.ESIGN_PROVIDER_KEY;
    if (!key) throw new Error('ESIGN_PROVIDER_KEY required for Digio');
    return `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`;
  }

  async startSigning(input: EsignStartInput): Promise<EsignStartResult> {
    const env = getEnv();
    const res = await fetch(`${env.ESIGN_BASE_URL}/v2/client/document/upload`, {
      method: 'POST',
      headers: {
        Authorization: this.authHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        file_name: `rental-${input.agreementId}.pdf`,
        signers: [
          {
            identifier: input.signerMobile,
            name: input.signerName,
            sign_type: 'aadhaar',
          },
        ],
        expire_in_days: 7,
        callback: `${env.API_PUBLIC_URL}/webhooks/esign/digio`,
        reference_id: input.agreementId,
        storage_key: input.documentStorageKey,
      }),
    });
    if (!res.ok) {
      throw new Error(`Digio eSign failed: ${res.status} ${await res.text()}`);
    }
    const json = (await res.json()) as { id?: string; signing_parties?: { sign_url?: string }[] };
    return {
      providerReferenceId: json.id ?? input.agreementId,
      signingUrl: json.signing_parties?.[0]?.sign_url,
    };
  }

  async getStatus(providerReferenceId: string): Promise<EsignStatusResult> {
    const env = getEnv();
    const res = await fetch(`${env.ESIGN_BASE_URL}/v2/client/document/${providerReferenceId}`, {
      headers: { Authorization: this.authHeader() },
    });
    if (!res.ok) {
      return { status: 'FAILED' };
    }
    const json = (await res.json()) as { agreement_status?: string; updated_at?: string };
    const s = (json.agreement_status ?? '').toLowerCase();
    if (s.includes('completed') || s.includes('signed')) {
      return { status: 'SIGNED', signedAt: json.updated_at ? new Date(json.updated_at) : new Date() };
    }
    if (s.includes('expired')) return { status: 'EXPIRED' };
    return { status: 'PENDING' };
  }
}