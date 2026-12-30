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
import { MetaWhatsAppProvider } from './provider/meta-whatsapp.provider';
import { Msg91SmsProvider } from './provider/msg91-sms.provider';
import { ResendEmailProvider } from './provider/resend-email.provider';

@Global()
@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [NotificationsController],
  providers: [
    {
      provide: WHATSAPP_PROVIDER,
      useFactory: () =>
        (process.env.WHATSAPP_PROVIDER ?? 'stub').toLowerCase() !== 'stub'
          ? new MetaWhatsAppProvider()
          : new StubWhatsAppProvider(),
    },
    {
      provide: SMS_PROVIDER,
      useFactory: () =>
        (process.env.SMS_PROVIDER ?? 'stub').toLowerCase() !== 'stub'
          ? new Msg91SmsProvider()
          : new StubSmsProvider(),
    },
    {
      provide: EMAIL_PROVIDER,
      useFactory: () =>
        (process.env.EMAIL_PROVIDER ?? 'stub').toLowerCase() !== 'stub'
          ? new ResendEmailProvider()
          : new StubEmailProvider(),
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
