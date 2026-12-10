import { getEnv } from '@apnaspace/config';
import { DigilockerKycProvider } from './digilocker-kyc.provider';
import type { KycProvider } from './kyc-provider';
import { StubKycProvider } from './stub-kyc.provider';

export function createKycProvider(): KycProvider {
  const name = (getEnv().KYC_PROVIDER ?? 'stub').toLowerCase();
  if (name === 'digilocker' || name === 'setu') {
    return new DigilockerKycProvider();
  }
  return new StubKycProvider();
}