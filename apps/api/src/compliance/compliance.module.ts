import { Module } from '@nestjs/common';
import { getEnv } from '@apnaspace/config';
import { StorageModule } from '../storage/storage.module';
import { AgreementsService } from './agreements.service';
import { ComplianceController } from './compliance.controller';
import { DigioEsignProvider } from './digio-esign.provider';
import { DocumentsService } from './documents.service';
import { ESIGN_PROVIDER } from './esign-provider';
import { PoliceVerificationService } from './police-verification.service';
import { StubEsignProvider } from './stub-esign.provider';

@Module({
  imports: [StorageModule],
  controllers: [ComplianceController],
  providers: [
    DocumentsService,
    PoliceVerificationService,
    AgreementsService,
    {
      provide: ESIGN_PROVIDER,
      useFactory: () => {
        const name = (getEnv().ESIGN_PROVIDER ?? 'stub').toLowerCase();
        if (name === 'digio' || name === 'leegality') {
          return new DigioEsignProvider();
        }
        return new StubEsignProvider();
      },
    },
  ],
  exports: [DocumentsService, PoliceVerificationService, AgreementsService],
})
export class ComplianceModule {}