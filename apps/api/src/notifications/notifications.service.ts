import { Injectable, Logger, Inject, Optional, NotFoundException } from '@nestjs/common';
import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { NotificationChannel, NotificationStatus, InvoiceStatus, CheckoutRequestStatus, Prisma } from '@apnaspace/database';
import { getAppUrl, getEnv } from '@apnaspace/config';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { TenantContext } from '../tenant/tenant-context';
import {
  NotificationProvider,
  WHATSAPP_PROVIDER,
  SMS_PROVIDER,
  EMAIL_PROVIDER,
  SendNotificationResult,
} from './provider/notification-provider.interface';
import { NotificationRouterService } from './notification-router.service';
import {
  NotificationType,
  renderNotificationTemplate,
} from './templates/notification-templates';
import {
  NotificationListQuery,
  UpdateNotificationSettingsInput,
} from '@apnaspace/validation';

export interface DispatchNotificationParams {
  tenantId: string;
  residentId?: string | null;
  type: NotificationType | string;
  channel?: NotificationChannel;
  recipientPhone?: string | null;
  recipientEmail?: string | null;
  recipient?: string | null;
  variables?: Record<string, any>;
  templateVars?: Record<string, any>;
  customSubject?: string;
  customBody?: string;
  idempotencyKey?: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private queue: Queue | null = null;
  private redisClient: IORedis | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly router: NotificationRouterService,
    @Inject(WHATSAPP_PROVIDER) private readonly whatsAppProvider: NotificationProvider,
    @Inject(SMS_PROVIDER) private readonly smsProvider: NotificationProvider,
    @Inject(EMAIL_PROVIDER) private readonly emailProvider: NotificationProvider,
  ) {
    this.initQueue();
  }

  private initQueue() {
    if (process.env.NODE_ENV === 'test' || process.env.DISABLE_REDIS_QUEUE === 'true') {
      return;
    }

    try {
      this.redisClient = new IORedis(getEnv().REDIS_URL, {
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
        lazyConnect: true,
      });

      this.redisClient.on('error', (err) => {
        this.logger.warn(`Redis connection error in NotificationsService: ${err.message}`);
      });

      this.queue = new Queue('notifications', {
        connection: this.redisClient,
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 3000,
          },
          removeOnComplete: 100,
          removeOnFail: 200,
        },
      });
    } catch (err: any) {
      this.logger.warn(`Failed to initialize BullMQ notifications queue: ${err.message}`);
      this.queue = null;
    }
  }

  /**
   * Dispatch a notification non-blockingly.
   * Handles idempotency, routing, template rendering, and DB persistence.
   */
  async dispatch(params: DispatchNotificationParams) {
    try {
      let tenantId = params.tenantId;
      if (
        tenantId &&
        !tenantId.match(
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
        )
      ) {
        const found = await this.prisma.raw.tenant.findFirst({
          where: {
            OR: [
              { id: tenantId },
              { slug: tenantId },
              {
                slug:
                  tenantId === 'demo-a'
                    ? 'demo-pg-alpha'
                    : tenantId === 'demo-b'
                      ? 'demo-pg-beta'
                      : tenantId,
              },
              { domains: { some: { domain: { startsWith: tenantId } } } },
            ],
          },
        });
        if (found) tenantId = found.id;
      }
      const { type, idempotencyKey } = params;

      // 1. Idempotency Check
      if (idempotencyKey) {
        const existing = await this.prisma.raw.notification.findUnique({
          where: { idempotencyKey },
        });

        if (existing) {
          this.logger.log(
            `[Dispatch] Duplicate notification skipped for key: ${idempotencyKey} (status: ${existing.status})`,
          );
          return existing;
        }
      }

      // 2. Resolve recipient phone and email if residentId is provided
      let recipientPhone = params.recipientPhone;
      let recipientEmail = params.recipientEmail;
      if (params.recipient) {
        if (params.recipient.includes('@')) {
          recipientEmail = recipientEmail || params.recipient;
        } else {
          recipientPhone = recipientPhone || params.recipient;
        }
      }
      let residentName = params.variables?.name;

      if (params.residentId && (!recipientPhone || !recipientEmail || !residentName)) {
        const resident = await this.prisma.raw.resident.findUnique({
          where: { id: params.residentId },
          include: { user: true, profile: true },
        });
        if (resident) {
          if (!recipientPhone) recipientPhone = resident.mobile || resident.user?.mobile;
          if (!recipientEmail) recipientEmail = resident.user?.email;
          if (!residentName) residentName = resident.profile?.fullName;
        }
      }

      // 3. Routing decision (WhatsApp is default/primary)
      const routing = await this.router.route({
        tenantId,
        requestedChannel: params.channel,
        recipientPhone,
        recipientEmail,
      });

      const channel = routing.primaryChannel;
      const targetRecipient =
        channel === NotificationChannel.EMAIL
          ? recipientEmail ?? ''
          : recipientPhone ?? '';

      // 4. Render template
      const templateVars = {
        ...params.variables,
        name: residentName || params.variables?.name || 'Resident',
      };
      const rendered = renderNotificationTemplate(type, templateVars);
      const subject = params.customSubject || rendered.subject;
      const body = params.customBody || rendered.body;

      // Clean variables for metadata (never persist secrets or sensitive KYC fields)
      const sanitizedVariables = { ...params.variables };
      delete sanitizedVariables.aadhaarNumber;
      delete sanitizedVariables.password;
      delete sanitizedVariables.token;

      const provider = this.getProviderForChannel(channel);
      // 5. Create notification record in DB (status: QUEUED)
      const notification = await this.prisma.raw.notification.create({
        data: {
          tenantId,
          residentId: params.residentId ?? null,
          channel,
          type,
          provider: provider.name,
          status: NotificationStatus.QUEUED,
          recipient: targetRecipient,
          subject,
          body,
          idempotencyKey: idempotencyKey ?? null,
          metadata: {
            variables: sanitizedVariables,
            fallbackChannel: routing.fallbackChannel ?? null,
            routeDecision: routing.enabled,
          },
        },
      });

      if (this.queue && process.env.NODE_ENV !== 'test') {
        await this.queue.add('send-notification', { notificationId: notification.id }, {
          jobId: `notification:${notification.id}`,
        });
        return notification;
      } else {
        // Run immediately (test or direct synchronous mode)
        const processed = await this.processNotification(notification.id);
        return processed || notification;
      }
    } catch (err: any) {
      this.logger.error(`[Dispatch] Error dispatching notification: ${err.message}`, err.stack);
      // Non-blocking: Return null so caller operations never fail due to notification dispatch
      return null;
    }
  }

  /**
   * Process a single notification job (called by worker or sync runner).
   */
  async processNotification(notificationId: string) {
    const notification = await this.prisma.raw.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      this.logger.warn(`[Process] Notification #${notificationId} not found`);
      return null;
    }

    if (
      notification.status === NotificationStatus.SENT ||
      notification.status === NotificationStatus.DELIVERED ||
      notification.status === NotificationStatus.CANCELLED
    ) {
      return notification;
    }

    // Mark as SENDING
    await this.prisma.raw.notification.update({
      where: { id: notificationId },
      data: { status: NotificationStatus.SENDING },
    });

    const provider = this.getProviderForChannel(notification.channel);
    let result: SendNotificationResult;

    try {
      result = await provider.send({
        recipient: notification.recipient,
        subject: notification.subject ?? undefined,
        body: notification.body,
        metadata: (notification.metadata as Record<string, any>) ?? {},
      });
    } catch (err: any) {
      result = {
        success: false,
        error: err.message,
        retryable: true,
      };
    }

    // Success path
    if (result.success) {
      const updated = await this.prisma.raw.notification.update({
        where: { id: notificationId },
        data: {
          status: NotificationStatus.SENT,
          sentAt: new Date(),
          providerMessageId: result.providerMessageId,
          metadata: {
            ...((notification.metadata as Record<string, any>) || {}),
            providerResult: (result.metadata as any) ?? null,
          } as Prisma.InputJsonValue,
        },
      });

      await TenantContext.run({ tenantId: notification.tenantId }, async () => {
        await this.auditService.log({
          action: 'NOTIFICATION_SENT',
          entityType: 'Notification',
          entityId: notification.id,
          metadata: {
            channel: notification.channel,
            type: notification.type,
            recipient: notification.recipient,
            providerMessageId: result.providerMessageId,
          },
        });
      });

      return updated;
    }

    // Failure path with potential fallback
    const meta = (notification.metadata as Record<string, any>) || {};
    const fallbackChannel = meta.fallbackChannel as NotificationChannel | undefined;

    if (fallbackChannel && fallbackChannel !== notification.channel) {
      this.logger.warn(
        `[Process] Primary channel ${notification.channel} failed for #${notificationId}. Attempting fallback channel ${fallbackChannel}`,
      );

      const fallbackProvider = this.getProviderForChannel(fallbackChannel);
      let fallbackResult: SendNotificationResult;

      try {
        fallbackResult = await fallbackProvider.send({
          recipient: notification.recipient,
          subject: notification.subject ?? undefined,
          body: notification.body,
          metadata: { ...meta, isFallback: true, primaryError: result.error },
        });
      } catch (err: any) {
        fallbackResult = {
          success: false,
          error: err.message,
          retryable: false,
        };
      }

      if (fallbackResult.success) {
        const updated = await this.prisma.raw.notification.update({
          where: { id: notificationId },
          data: {
            channel: fallbackChannel,
            status: NotificationStatus.SENT,
            sentAt: new Date(),
            providerMessageId: fallbackResult.providerMessageId,
            metadata: {
              ...meta,
              fallbackFrom: notification.channel,
              fallbackSuccess: true,
              primaryError: result.error,
              providerResult: (fallbackResult.metadata as any) ?? null,
            } as Prisma.InputJsonValue,
          },
        });

        await TenantContext.run({ tenantId: notification.tenantId }, async () => {
          await this.auditService.log({
            action: 'NOTIFICATION_SENT_FALLBACK',
            entityType: 'Notification',
            entityId: notification.id,
            metadata: {
              originalChannel: notification.channel,
              channel: fallbackChannel,
              providerMessageId: fallbackResult.providerMessageId,
            },
          });
        });

        return updated;
      }
    }

    // Final failure
    const updated = await this.prisma.raw.notification.update({
      where: { id: notificationId },
      data: {
        status: NotificationStatus.FAILED,
        failureReason: result.error || 'Provider delivery failed',
        retryCount: { increment: 1 },
        metadata: {
          ...meta,
          failedAt: new Date().toISOString(),
          error: result.error,
        } as Prisma.InputJsonValue,
      },
    });

    await TenantContext.run({ tenantId: notification.tenantId }, async () => {
      await this.auditService.log({
        action: 'NOTIFICATION_FAILED',
        entityType: 'Notification',
        entityId: notification.id,
        metadata: {
          channel: notification.channel,
          type: notification.type,
          error: result.error,
        },
      });
    });

    return updated;
  }

  private getProviderForChannel(channel: NotificationChannel): NotificationProvider {
    switch (channel) {
      case NotificationChannel.WHATSAPP:
        return this.whatsAppProvider;
      case NotificationChannel.SMS:
        return this.smsProvider;
      case NotificationChannel.EMAIL:
        return this.emailProvider;
      default:
        return this.whatsAppProvider;
    }
  }

  /**
   * List notifications with pagination and filters (tenant-scoped).
   */
  async listNotifications(query: NotificationListQuery) {
    const ctx = TenantContext.get();
    const tenantId = ctx?.tenantId;
    if (!tenantId) {
      throw new NotFoundException('Tenant context not found');
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.NotificationWhereInput = {
      tenantId,
      ...(query.channel ? { channel: query.channel as NotificationChannel } : {}),
      ...(query.status ? { status: query.status as NotificationStatus } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.residentId ? { residentId: query.residentId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { recipient: { contains: query.search, mode: 'insensitive' } },
              { subject: { contains: query.search, mode: 'insensitive' } },
              { body: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.raw.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          resident: {
            select: {
              id: true,
              mobile: true,
              user: {
                select: {
                  mobile: true,
                  email: true,
                },
              },
              profile: {
                select: {
                  fullName: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.raw.notification.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get single notification details.
   */
  async getNotification(id: string) {
    const ctx = TenantContext.get();
    const tenantId = ctx?.tenantId;

    const notification = await this.prisma.raw.notification.findFirst({
      where: {
        id,
        ...(tenantId ? { tenantId } : {}),
      },
      include: {
        resident: {
          select: {
            id: true,
            mobile: true,
            user: {
              select: {
                mobile: true,
                email: true,
              },
            },
            profile: {
              select: {
                fullName: true,
              },
            },
          },
        },
      },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    return notification;
  }

  /**
   * Get notification history for a specific resident (resident-scoped).
   */
  async getMyNotifications(userId: string, query: { page?: number; limit?: number }) {
    const resident = await this.prisma.raw.resident.findFirst({
      where: { userId },
      select: { id: true, tenantId: true },
    });

    if (!resident) {
      return { items: [], total: 0, page: 1, limit: query.limit ?? 20, totalPages: 0 };
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.NotificationWhereInput = {
      tenantId: resident.tenantId,
      residentId: resident.id,
    };

    const [items, total] = await Promise.all([
      this.prisma.raw.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.raw.notification.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get tenant notification settings or return default configuration.
   */
  async getSettings(tenantId?: string) {
    const ctx = TenantContext.get();
    const targetTenantId = tenantId || ctx?.tenantId;
    if (!targetTenantId) {
      throw new NotFoundException('Tenant context not found');
    }

    let settings = await this.prisma.raw.tenantNotificationSettings.findUnique({
      where: { tenantId: targetTenantId },
    });

    if (!settings) {
      // Return default settings
      settings = {
        id: `default_${targetTenantId}`,
        tenantId: targetTenantId,
        whatsappEnabled: true,
        smsEnabled: true,
        emailEnabled: true,
        invoiceReminders: true,
        paymentNotifications: true,
        checkoutNotifications: true,
        welcomeMessages: true,
        kycNotifications: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    return {
      ...settings,
      rentReminderDays: (settings as any).rentReminderDays ?? [7, 3, 1],
    };
  }

  /**
   * Update tenant notification settings.
   */
  async updateSettings(input: UpdateNotificationSettingsInput, tenantId?: string) {
    const ctx = TenantContext.get();
    const targetTenantId = tenantId || ctx?.tenantId;
    if (!targetTenantId) {
      throw new NotFoundException('Tenant context not found');
    }

    const settings = await this.prisma.raw.tenantNotificationSettings.upsert({
      where: { tenantId: targetTenantId },
      create: {
        tenantId: targetTenantId,
        whatsappEnabled: input.whatsappEnabled ?? true,
        smsEnabled: input.smsEnabled ?? false,
        emailEnabled: input.emailEnabled ?? false,
        invoiceReminders: input.invoiceReminders ?? true,
        paymentNotifications: input.paymentNotifications ?? true,
        checkoutNotifications: input.checkoutNotifications ?? true,
        welcomeMessages: input.welcomeMessages ?? true,
        kycNotifications: input.kycNotifications ?? true,
      },
      update: {
        ...(input.whatsappEnabled !== undefined ? { whatsappEnabled: input.whatsappEnabled } : {}),
        ...(input.smsEnabled !== undefined ? { smsEnabled: input.smsEnabled } : {}),
        ...(input.emailEnabled !== undefined ? { emailEnabled: input.emailEnabled } : {}),
        ...(input.invoiceReminders !== undefined ? { invoiceReminders: input.invoiceReminders } : {}),
        ...(input.paymentNotifications !== undefined ? { paymentNotifications: input.paymentNotifications } : {}),
        ...(input.checkoutNotifications !== undefined ? { checkoutNotifications: input.checkoutNotifications } : {}),
        ...(input.welcomeMessages !== undefined ? { welcomeMessages: input.welcomeMessages } : {}),
        ...(input.kycNotifications !== undefined ? { kycNotifications: input.kycNotifications } : {}),
      },
    });

    await this.auditService.log({
      action: 'NOTIFICATION_SETTINGS_UPDATED',
      entityType: 'TenantNotificationSettings',
      entityId: settings.id,
      metadata: { ...input },
    });

    return {
      ...settings,
      rentReminderDays: input.rentReminderDays ?? [7, 3, 1],
    };
  }

  /**
   * Scheduled Reminders Sweep:
   * 1. Finds unpaid invoices due in 7, 3, 1 days, due today, or overdue.
   * 2. Finds approved checkouts occurring within 2 days.
   * Dispatches notifications with deterministic idempotency keys.
   */
  async runScheduledReminders(targetTenantId?: string) {
    this.logger.log(`[ScheduledReminders] Running sweep for tenant: ${targetTenantId || 'ALL'}`);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    let totalInvoicesChecked = 0;
    let remindersDispatched = 0;

    // 1. Sweep Invoices
    const invoiceWhere: Prisma.InvoiceWhereInput = {
      status: { in: [InvoiceStatus.ISSUED, InvoiceStatus.PARTIALLY_PAID, InvoiceStatus.OVERDUE] },
      ...(targetTenantId ? { tenantId: targetTenantId } : {}),
    };

    const unpaidInvoices = await this.prisma.raw.invoice.findMany({
      where: invoiceWhere,
      include: {
        stay: {
          include: {
            resident: {
              include: {
                user: true,
                profile: true,
              },
            },
            property: true,
          },
        },
      },
      take: 200,
    });

    totalInvoicesChecked = unpaidInvoices.length;

    for (const inv of unpaidInvoices) {
      const resident = inv.stay?.resident;
      if (!resident || !inv.dueDate) continue;

      const dueDate = new Date(inv.dueDate);
      const diffTime = dueDate.getTime() - startOfToday.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
      const dueDateStr = dueDate.toISOString().split('T')[0];
      const propertyName = inv.stay?.property?.name || 'ApnaSpace PG';

      let reminderType: NotificationType | null = null;
      let stage = '';

      if (diffDays === 7) {
        reminderType = 'RENT_DUE_REMINDER';
        stage = '7d';
      } else if (diffDays === 3) {
        reminderType = 'RENT_DUE_REMINDER';
        stage = '3d';
      } else if (diffDays === 1) {
        reminderType = 'RENT_DUE_REMINDER';
        stage = '1d';
      } else if (diffDays === 0) {
        reminderType = 'RENT_DUE_TODAY';
        stage = 'today';
      } else if (diffDays < 0) {
        reminderType = 'RENT_OVERDUE';
        stage = `overdue_${Math.abs(diffDays)}d`;
      }

      if (reminderType) {
        const idempotencyKey = `reminder:inv:${inv.id}:${stage}:${dueDateStr}`;
        const res = await this.dispatch({
          tenantId: inv.tenantId,
          residentId: resident.id,
          type: reminderType,
          idempotencyKey,
          variables: {
            name: resident.profile?.fullName || resident.mobile,
            amount: (inv.totalPaise / 100).toFixed(2),
            invoiceNumber: inv.number,
            dueDate: dueDateStr,
            daysRemaining: Math.max(diffDays, 0),
            daysOverdue: Math.abs(diffDays),
            propertyName,
            paymentUrl: `${getAppUrl()}/resident/payments`,
          },
        });

        if (res) remindersDispatched++;
      }
    }

    // 2. Sweep Upcoming Checkouts
    const twoDaysFromNow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
    const checkouts = await this.prisma.raw.checkoutRequest.findMany({
      where: {
        status: { in: [CheckoutRequestStatus.APPROVED] },
        expectedCheckoutDate: {
          gte: startOfToday,
          lte: twoDaysFromNow,
        },
        ...(targetTenantId ? { tenantId: targetTenantId } : {}),
      },
      include: {
        resident: {
          include: {
            user: true,
            profile: true,
          },
        },
        stay: {
          include: {
            property: true,
            bed: { include: { room: true } },
          },
        },
      },
      take: 50,
    });

    for (const co of checkouts) {
      if (!co.resident || !co.expectedCheckoutDate) continue;
      const exitDateStr = co.expectedCheckoutDate.toISOString().split('T')[0];
      const idempotencyKey = `reminder:co:${co.id}:${exitDateStr}`;

      const res = await this.dispatch({
        tenantId: co.tenantId,
        residentId: co.residentId,
        type: 'CHECKOUT_REMINDER',
        idempotencyKey,
        variables: {
          name: co.resident.profile?.fullName || co.resident.mobile,
          plannedCheckoutDate: exitDateStr,
          roomNumber: co.stay?.bed?.room?.number || 'TBD',
          propertyName: co.stay?.property?.name || 'ApnaSpace PG',
        },
      });

      if (res) remindersDispatched++;
    }

    this.logger.log(
      `[ScheduledReminders] Completed. Invoices checked: ${totalInvoicesChecked}, Reminders dispatched: ${remindersDispatched}`,
    );

    return {
      invoicesChecked: totalInvoicesChecked,
      checkoutsChecked: checkouts.length,
      remindersDispatched,
    };
  }

  async onModuleDestroy() {
    if (this.queue) {
      await this.queue.close().catch(() => {});
    }
    if (this.redisClient) {
      await this.redisClient.quit().catch(() => {});
    }
  }
}
