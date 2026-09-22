import { Module, Global } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { NotificationRouterService } from './notification-router.service';
import {
  WHATSAPP_PROVIDER,
  SMS_PROVIDER,
  EMAIL_PROVIDER,
} from './provider/notification-provider.interface';
import { StubWhatsAppProvider } from './provider/stub-whatsapp.provider';
import { StubSmsProvider } from './provider/stub-sms.provider';
import { StubEmailProvider } from './provider/stub-email.provider';

@Global()
@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [NotificationsController],
  providers: [
    {
      provide: WHATSAPP_PROVIDER,
      useClass: StubWhatsAppProvider,
    },
    {
      provide: SMS_PROVIDER,
      useClass: StubSmsProvider,
    },
    {
      provide: EMAIL_PROVIDER,
      useClass: StubEmailProvider,
    },
    NotificationRouterService,
    NotificationsService,
  ],
  exports: [
    NotificationsService,
    NotificationRouterService,
    WHATSAPP_PROVIDER,
    SMS_PROVIDER,
    EMAIL_PROVIDER,
  ],
})
export class NotificationsModule {}
