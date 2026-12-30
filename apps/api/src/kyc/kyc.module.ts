import { Module, forwardRef } from '@nestjs/common';
import { ResidentsModule } from '../residents/residents.module';
import { HttpKycProvider } from './http-kyc.provider';
import { KYC_PROVIDER } from './kyc-provider';
import { KycController } from './kyc.controller';
import { KycService } from './kyc.service';
import { StubKycProvider } from './stub-kyc.provider';

@Module({
  imports: [forwardRef(() => ResidentsModule)],
  controllers: [KycController],
  providers: [
    KycService,
    {
      provide: KYC_PROVIDER,
      useFactory: () => {
        const providerName = (process.env.KYC_PROVIDER ?? 'stub').toLowerCase();
        if (providerName !== 'stub') {
          return new HttpKycProvider(providerName);
        }
        return new StubKycProvider();
      },
    },
  ],
  exports: [KycService],
})
export class KycModule {}
