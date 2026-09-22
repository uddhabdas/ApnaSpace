import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AllocationService } from './allocation.service';
import { CheckoutRequestsController } from './checkout-requests.controller';
import { LifecycleService } from './lifecycle.service';
import { ResidentsController } from './residents.controller';
import { ResidentsService } from './residents.service';
import { StayOpsService } from './stay-ops.service';

@Module({
  imports: [AuditModule],
  controllers: [ResidentsController, CheckoutRequestsController],
  providers: [ResidentsService, AllocationService, LifecycleService, StayOpsService],
  exports: [ResidentsService, AllocationService, LifecycleService, StayOpsService],
})
export class ResidentsModule {}
