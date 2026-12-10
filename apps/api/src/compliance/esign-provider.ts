export type EsignStartInput = {
  tenantId: string;
  agreementId: string;
  signerName: string;
  signerEmail?: string;
  signerMobile: string;
  documentStorageKey: string;
};

export type EsignStartResult = {
  providerReferenceId: string;
  signingUrl?: string;
};

export type EsignStatusResult = {
  status: 'PENDING' | 'SIGNED' | 'FAILED' | 'EXPIRED';
  signedAt?: Date;
};

export interface EsignProvider {
  readonly name: string;
  startSigning(input: EsignStartInput): Promise<EsignStartResult>;
  getStatus(providerReferenceId: string): Promise<EsignStatusResult>;
}

export const ESIGN_PROVIDER = Symbol('ESIGN_PROVIDER');