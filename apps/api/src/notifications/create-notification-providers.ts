import { getEnv } from '@apnaspace/config';
import type { EmailProvider, SmsProvider, WhatsAppProvider } from './provider/notification-provider.interface';
import { GupshupWhatsAppProvider } from './provider/gupshup-whatsapp.provider';
import { Msg91SmsProvider } from './provider/msg91-sms.provider';
import { ResendEmailProvider } from './provider/resend-email.provider';
import { StubEmailProvider } from './provider/stub-email.provider';
import { StubSmsProvider } from './provider/stub-sms.provider';
import { StubWhatsAppProvider } from './provider/stub-whatsapp.provider';

export function createWhatsAppProvider(): WhatsAppProvider {
  const name = (getEnv().WHATSAPP_PROVIDER ?? 'stub').toLowerCase();
  if (name === 'gupshup' || name === 'interakt') {
    return new GupshupWhatsAppProvider();
  }
  return new StubWhatsAppProvider();
}

export function createSmsProvider(): SmsProvider {
  const name = (getEnv().SMS_PROVIDER ?? 'stub').toLowerCase();
  if (name === 'msg91' || name === 'twilio') {
    return new Msg91SmsProvider();
  }
  return new StubSmsProvider();
}

export function createEmailProvider(): EmailProvider {
  const name = (getEnv().EMAIL_PROVIDER ?? 'stub').toLowerCase();
  if (name === 'resend' || name === 'ses') {
    return new ResendEmailProvider();
  }
  return new StubEmailProvider();
}