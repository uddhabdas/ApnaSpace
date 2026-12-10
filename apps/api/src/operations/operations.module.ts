import { Module } from '@nestjs/common';
import { MessService } from './mess.service';
import { OperationsController } from './operations.controller';
import { PropertyPlService } from './property-pl.service';
import { StaffService } from './staff.service';
import { VisitorsService } from './visitors.service';

@Module({
  controllers: [OperationsController],
  providers: [MessService, VisitorsService, StaffService, PropertyPlService],
  exports: [MessService, VisitorsService, StaffService, PropertyPlService],
})
export class OperationsModule {}