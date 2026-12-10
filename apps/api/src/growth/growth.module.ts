import { Module } from '@nestjs/common';
import { AccountingExportsService } from './accounting-exports.service';
import { CommunityService } from './community.service';
import { GrowthController } from './growth.controller';
import { LeadsService } from './leads.service';
import { PublicGrowthController } from './public-growth.controller';
import { PushNotificationsService } from './push-notifications.service';

@Module({
  controllers: [GrowthController, PublicGrowthController],
  providers: [
    LeadsService,
    CommunityService,
    AccountingExportsService,
    PushNotificationsService,
  ],
  exports: [LeadsService],
})
export class GrowthModule {}