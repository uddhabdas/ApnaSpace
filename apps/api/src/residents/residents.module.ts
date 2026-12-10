import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AllocationService } from './allocation.service';
import { CheckoutRequestsController } from './checkout-requests.controller';
import { ComplaintsController } from './complaints.controller';
import { ComplaintsService } from './complaints.service';
import { LifecycleService } from './lifecycle.service';
import { ResidentsController } from './residents.controller';
import { ResidentsService } from './residents.service';
import { StayOpsService } from './stay-ops.service';

@Module({
  imports: [AuditModule],
  controllers: [ResidentsController, CheckoutRequestsController, ComplaintsController],
  providers: [
    ResidentsService,
    AllocationService,
    LifecycleService,
    StayOpsService,
    ComplaintsService,
  ],
  exports: [
    ResidentsService,
    AllocationService,
    LifecycleService,
    StayOpsService,
    ComplaintsService,
  ],
})
export class ResidentsModule {}
