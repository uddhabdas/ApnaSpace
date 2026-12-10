import { Module, forwardRef } from '@nestjs/common';
import { ResidentsModule } from '../residents/residents.module';
import { KYC_PROVIDER } from './kyc-provider';
import { KycController } from './kyc.controller';
import { KycService } from './kyc.service';
import { createKycProvider } from './create-kyc-provider';

@Module({
  imports: [forwardRef(() => ResidentsModule)],
  controllers: [KycController],
  providers: [
    KycService,
    {
      provide: KYC_PROVIDER,
      useFactory: () => createKycProvider(),
    },
  ],
  exports: [KycService],
})
export class KycModule {}
