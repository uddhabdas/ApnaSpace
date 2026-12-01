import { getAppUrl } from '@apnaspace/config';

function appUrl(path: string): string {
  try {
    return `${getAppUrl()}${path}`;
  } catch {
    const base =
      process.env.APP_URL?.trim() ||
      process.env.WEB_ORIGIN?.split(',').map((o) => o.trim()).find(Boolean) ||
      'http://localhost:3000';
    return `${base.replace(/\/+$/, '')}${path}`;
  }
}

export type NotificationType =
  | 'RESIDENT_OTP'
  | 'RESIDENT_WELCOME'
  | 'KYC_STARTED'
  | 'KYC_VERIFIED'
  | 'KYC_FAILED'
  | 'BED_ALLOCATED'
  | 'INVOICE_GENERATED'
  | 'PAYMENT_SUCCESS'
  | 'PAYMENT_FAILED'
  | 'RENT_DUE_REMINDER'
  | 'RENT_DUE_TODAY'
  | 'RENT_OVERDUE'
  | 'CHECKIN_READY'
  | 'CHECKIN_COMPLETED'
  | 'CHECKOUT_REQUESTED'
  | 'CHECKOUT_APPROVED'
  | 'CHECKOUT_REJECTED'
  | 'CHECKOUT_REMINDER'
  | 'CHECKOUT_COMPLETED'
  | 'FINAL_SETTLEMENT_AVAILABLE'
  | 'RECEIPT_AVAILABLE'
  | 'DIRECT_MESSAGE'
  | 'SUBSCRIPTION_TRIAL_STARTED'
  | 'SUBSCRIPTION_TRIAL_EXPIRING'
  | 'SUBSCRIPTION_PAYMENT_SUCCESS'
  | 'SUBSCRIPTION_PAYMENT_FAILED'
  | 'SUBSCRIPTION_RENEWAL_REMINDER'
  | 'SUBSCRIPTION_PAST_DUE'
  | 'SUBSCRIPTION_GRACE_PERIOD'
  | 'SUBSCRIPTION_SUSPENDED'
  | 'SUBSCRIPTION_REACTIVATED'
  | 'SUBSCRIPTION_CANCELLED'
  | 'SUBSCRIPTION_INVOICE_GENERATED'
  | 'SUBSCRIPTION_RECEIPT_AVAILABLE'
  | 'PLAN_UPGRADED'
  | 'PLAN_DOWNGRADED';

export interface RenderedTemplate {
  subject: string;
  body: string;
}

export type TemplateRenderer = (vars: Record<string, any>) => RenderedTemplate;

export const NOTIFICATION_TEMPLATES: Record<NotificationType, TemplateRenderer> = {
  RESIDENT_OTP: (v) => ({
    subject: `Your ApnaSpace Verification Code`,
    body: `Hello ${v.name || 'Resident'}, your ApnaSpace verification code is: ${v.otp}. Valid for 10 minutes. Do not share this code with anyone.`,
  }),

  RESIDENT_WELCOME: (v) => ({
    subject: `Welcome to ${v.propertyName || 'your new PG'}!`,
    body: `🎉 Welcome to ${v.propertyName || 'ApnaSpace'}, ${v.name || 'Resident'}!\nYour stay has been officially registered. Room: ${v.roomNumber || 'TBD'}, Bed: ${v.bedLabel || 'TBD'}.\nYou can view your stay details, rent invoices, and receipts anytime on your resident portal: ${v.portalUrl || appUrl('/resident')}.`,
  }),

  KYC_STARTED: (v) => ({
    subject: `KYC Verification in Progress - ${v.propertyName || 'ApnaSpace'}`,
    body: `Hello ${v.name || 'Resident'}, your KYC verification documents have been received and are currently under review by the property team. We will notify you once verified.`,
  }),

  KYC_VERIFIED: (v) => ({
    subject: `KYC Verified Successfully - ${v.propertyName || 'ApnaSpace'}`,
    body: `✅ Great news, ${v.name || 'Resident'}! Your KYC verification for ${v.propertyName || 'ApnaSpace'} has been verified and approved. You are all set for smooth check-in and stay operations.`,
  }),

  KYC_FAILED: (v) => ({
    subject: `KYC Verification Update - Action Required`,
    body: `⚠️ Attention ${v.name || 'Resident'}, your KYC verification could not be completed. Reason: ${v.reason || 'Document mismatch or unreadable'}.\nPlease log in to your portal and re-upload the necessary documents or contact management.`,
  }),

  BED_ALLOCATED: (v) => ({
    subject: `Bed Allocated: Room ${v.roomNumber} Bed ${v.bedLabel} - ${v.propertyName || 'ApnaSpace'}`,
    body: `🛏️ Hello ${v.name || 'Resident'}, your bed has been allocated at ${v.propertyName || 'ApnaSpace'}.\nRoom: ${v.roomNumber}, Bed: ${v.bedLabel}.\nMonthly Rent: ₹${v.monthlyRent || '0'}.\nCheck-in Date: ${v.startDate || 'Immediate'}.`,
  }),

  INVOICE_GENERATED: (v) => ({
    subject: `New Invoice #${v.invoiceNumber || ''} - ₹${v.amount} Due on ${v.dueDate || ''}`,
    body: `📄 Hello ${v.name || 'Resident'}, a new invoice #${v.invoiceNumber || ''} for ₹${v.amount} (${v.period || 'Monthly Rent'}) has been generated for ${v.propertyName || 'your stay'}.\nDue date: ${v.dueDate || 'Soon'}.\nPay securely here: ${v.paymentUrl || appUrl('/resident/payments')}`,
  }),

  PAYMENT_SUCCESS: (v) => ({
    subject: `Payment Received: ₹${v.amount} - Invoice #${v.invoiceNumber || ''}`,
    body: `✅ Thank you ${v.name || 'Resident'}! We have received your payment of ₹${v.amount} for invoice #${v.invoiceNumber || ''}.\nTransaction ID: ${v.transactionId || v.paymentId || 'N/A'}.\nYour receipt is ready for download in your resident portal.`,
  }),

  PAYMENT_FAILED: (v) => ({
    subject: `Payment Failed for Invoice #${v.invoiceNumber || ''}`,
    body: `❌ Hello ${v.name || 'Resident'}, your payment attempt of ₹${v.amount} for invoice #${v.invoiceNumber || ''} could not be processed.\nReason: ${v.reason || 'Transaction failed or timed out'}.\nPlease try again: ${v.retryUrl || appUrl('/resident/payments')}`,
  }),

  RENT_DUE_REMINDER: (v) => ({
    subject: `Reminder: Rent of ₹${v.amount} Due on ${v.dueDate}`,
    body: `⏰ Friendly reminder, ${v.name || 'Resident'}: Your rent payment of ₹${v.amount} for ${v.propertyName || 'ApnaSpace'} is due in ${v.daysRemaining ?? 'a few'} days on ${v.dueDate}.\nPlease pay on time to avoid late fees: ${v.paymentUrl || appUrl('/resident/payments')}`,
  }),

  RENT_DUE_TODAY: (v) => ({
    subject: `Urgent: Rent of ₹${v.amount} Due Today!`,
    body: `⚠️ Hello ${v.name || 'Resident'}, your rent of ₹${v.amount} for ${v.propertyName || 'ApnaSpace'} is due TODAY (${v.dueDate}).\nPlease complete your payment today: ${v.paymentUrl || appUrl('/resident/payments')}`,
  }),

  RENT_OVERDUE: (v) => ({
    subject: `Overdue Notice: Rent Payment for ${v.propertyName || 'ApnaSpace'}`,
    body: `🚨 Attention ${v.name || 'Resident'}, your invoice #${v.invoiceNumber || ''} for ₹${v.amount} is now OVERDUE by ${v.daysOverdue || 'several'} days.\nPlease clear the dues immediately to prevent service disruption or late penalty charges: ${v.paymentUrl || appUrl('/resident/payments')}`,
  }),

  CHECKIN_READY: (v) => ({
    subject: `Check-in Ready for Room ${v.roomNumber} - ${v.propertyName || 'ApnaSpace'}`,
    body: `🔑 Hello ${v.name || 'Resident'}! Your room ${v.roomNumber} (Bed ${v.bedLabel}) at ${v.propertyName || 'ApnaSpace'} is prepped and ready for check-in on ${v.checkinDate || 'your scheduled date'}.\nPlease bring a valid government ID for quick verification.`,
  }),

  CHECKIN_COMPLETED: (v) => ({
    subject: `Check-in Complete! Welcome to ${v.propertyName || 'ApnaSpace'}`,
    body: `🎉 Check-in completed! Hello ${v.name || 'Resident'}, your check-in at ${v.propertyName || 'ApnaSpace'} (Room ${v.roomNumber}, Bed ${v.bedLabel}) has been verified.\nWi-Fi, rules, and community guidelines can be found on your portal: ${v.portalUrl || appUrl('/resident')}`,
  }),

  CHECKOUT_REQUESTED: (v) => ({
    subject: `Checkout Notice Received - Target Date: ${v.plannedCheckoutDate || v.noticeDate}`,
    body: `📋 Hello ${v.name || 'Resident'}, your checkout notice for ${v.propertyName || 'ApnaSpace'} has been registered. Planned checkout date: ${v.plannedCheckoutDate || 'As requested'}.\nThe property team will review the notice and schedule your exit inspection.`,
  }),

  CHECKOUT_APPROVED: (v) => ({
    subject: `Checkout Notice Approved - ${v.propertyName || 'ApnaSpace'}`,
    body: `✅ Hello ${v.name || 'Resident'}, your checkout request for ${v.propertyName || 'ApnaSpace'} has been approved for ${v.plannedCheckoutDate || 'the requested date'}.\nOur team will conduct the room inspection on or before your departure.`,
  }),

  CHECKOUT_REJECTED: (v) => ({
    subject: `Checkout Request Update - ${v.propertyName || 'ApnaSpace'}`,
    body: `⚠️ Hello ${v.name || 'Resident'}, your checkout request could not be processed at this time.\nReason: ${v.reason || 'Pending notice period requirement or outstanding dues'}.\nPlease contact property management for clarification.`,
  }),

  CHECKOUT_REMINDER: (v) => ({
    subject: `Upcoming Checkout Reminder - Date: ${v.plannedCheckoutDate}`,
    body: `📦 Hello ${v.name || 'Resident'}, reminder that your scheduled checkout from ${v.propertyName || 'ApnaSpace'} (Room ${v.roomNumber}) is on ${v.plannedCheckoutDate}.\nPlease ensure personal belongings are packed and keys are handed over to the warden/manager.`,
  }),

  CHECKOUT_COMPLETED: (v) => ({
    subject: `Checkout Completed - Thank you for staying with ${v.propertyName || 'ApnaSpace'}!`,
    body: `👋 Checkout completed! Hello ${v.name || 'Resident'}, your exit from ${v.propertyName || 'ApnaSpace'} has been processed. We thank you for your stay with us and wish you the very best!`,
  }),

  FINAL_SETTLEMENT_AVAILABLE: (v) => ({
    subject: `Security Deposit & Final Settlement Statement Ready`,
    body: `💰 Hello ${v.name || 'Resident'}, your final checkout settlement for ${v.propertyName || 'ApnaSpace'} is ready.\nOriginal Deposit: ₹${v.depositAmount || '0'}\nDeductions: ₹${v.deductions || '0'}\nNet Refund / Payable: ₹${v.netAmount || '0'}.\nView and download the complete statement: ${v.settlementUrl || appUrl('/resident/settlement')}`,
  }),

  RECEIPT_AVAILABLE: (v) => ({
    subject: `Payment Receipt #${v.receiptNumber || ''} - ₹${v.amount}`,
    body: `🧾 Hello ${v.name || 'Resident'}, your payment receipt #${v.receiptNumber || ''} for ₹${v.amount} is ready.\nDownload your receipt here: ${v.receiptUrl || appUrl('/resident/payments')}`,
  }),

  DIRECT_MESSAGE: (v) => ({
    subject: v.subject || `Notice from ${v.propertyName || 'Property Management'}`,
    body: v.message || v.body || `Hello ${v.name || 'Resident'}, you have a new message from ${v.propertyName || 'management'}.`,
  }),

  SUBSCRIPTION_TRIAL_STARTED: (v) => ({
    subject: `Welcome to ApnaSpace ${v.planName || 'Plan'}! Your ${v.trialDays || 14}-Day Free Trial is Active`,
    body: `🚀 Welcome ${v.ownerName || 'Partner'}! Your ${v.trialDays || 14}-day free trial of ApnaSpace (${v.planName || 'Starter'} plan) is now live until ${v.trialEndsAt || 'the end of your trial'}. Manage your properties, beds, and residents seamlessly.\nExplore your dashboard: ${v.portalUrl || appUrl('/owner')}`,
  }),

  SUBSCRIPTION_TRIAL_EXPIRING: (v) => ({
    subject: `⏳ ApnaSpace Trial Expiring in ${v.daysLeft || 3} Days`,
    body: `Hello ${v.ownerName || 'Partner'}, your free trial of the ${v.planName || 'ApnaSpace'} plan expires on ${v.trialEndsAt || 'soon'}. Upgrade your plan today to retain uninterrupted access to automated rent collection, bed management, and tenant KYC.\nUpgrade now: ${v.billingUrl || appUrl('/owner/billing')}`,
  }),

  SUBSCRIPTION_PAYMENT_SUCCESS: (v) => ({
    subject: `✅ SaaS Subscription Payment Successful - ₹${v.amount}`,
    body: `Thank you ${v.ownerName || 'Partner'}! We have received your subscription payment of ₹${v.amount} for invoice #${v.invoiceNumber || ''} (${v.planName || 'SaaS'} plan).\nNext renewal date: ${v.nextBillingDate || 'N/A'}.\nView receipt: ${v.receiptUrl || appUrl('/owner/billing')}`,
  }),

  SUBSCRIPTION_PAYMENT_FAILED: (v) => ({
    subject: `⚠️ Payment Failed: ApnaSpace Subscription Invoice #${v.invoiceNumber || ''}`,
    body: `Hello ${v.ownerName || 'Partner'}, your recent subscription payment attempt of ₹${v.amount} for your ApnaSpace plan has failed. Reason: ${v.failureReason || 'Payment declined by gateway'}.\nPlease update your payment method or retry the transaction to prevent service interruption: ${v.billingUrl || appUrl('/owner/billing')}`,
  }),

  SUBSCRIPTION_RENEWAL_REMINDER: (v) => ({
    subject: `Upcoming ApnaSpace Subscription Renewal - ${v.renewalDate || 'Soon'}`,
    body: `Hello ${v.ownerName || 'Partner'}, your ApnaSpace subscription for the ${v.planName || 'active'} plan is scheduled to renew on ${v.renewalDate || 'soon'} for ₹${v.amount}.\nManage your plan and invoices: ${v.billingUrl || appUrl('/owner/billing')}`,
  }),

  SUBSCRIPTION_PAST_DUE: (v) => ({
    subject: `Important: ApnaSpace Subscription Past Due (Invoice #${v.invoiceNumber || ''})`,
    body: `Hello ${v.ownerName || 'Partner'}, your subscription invoice #${v.invoiceNumber || ''} for ₹${v.amount} is past due. Please complete payment to ensure continued access to all management features: ${v.billingUrl || appUrl('/owner/billing')}`,
  }),

  SUBSCRIPTION_GRACE_PERIOD: (v) => ({
    subject: `Urgent: ApnaSpace Account in Grace Period - ${v.daysRemaining || 3} Days Remaining`,
    body: `Attention ${v.ownerName || 'Partner'}, your subscription is currently in a grace period ending on ${v.gracePeriodEnd || 'soon'}. After this date, your operational account will be suspended. Please clear invoice #${v.invoiceNumber || ''} (₹${v.amount}) immediately: ${v.billingUrl || appUrl('/owner/billing')}`,
  }),

  SUBSCRIPTION_SUSPENDED: (v) => ({
    subject: `🛑 Notice: Your ApnaSpace Account Has Been Suspended`,
    body: `Hello ${v.ownerName || 'Partner'}, your ApnaSpace account has been suspended due to unresolved subscription dues. Resident operations, automated messaging, and property management features are temporarily restricted.\nSettle your account to restore full access immediately: ${v.billingUrl || appUrl('/owner/billing')}`,
  }),

  SUBSCRIPTION_REACTIVATED: (v) => ({
    subject: `🎉 ApnaSpace Account Reactivated Successfully`,
    body: `Great news ${v.ownerName || 'Partner'}! Your payment was verified and your ApnaSpace ${v.planName || ''} subscription is fully reactivated. All features, automated workflows, and resident portals have been restored.`,
  }),

  SUBSCRIPTION_CANCELLED: (v) => ({
    subject: `Confirmation: ApnaSpace Subscription Cancelled`,
    body: `Hello ${v.ownerName || 'Partner'}, your ApnaSpace subscription has been cancelled as requested. You will retain active access until the end of your billing cycle on ${v.currentPeriodEnd || 'N/A'}.\nWe hope to welcome you back soon!`,
  }),

  SUBSCRIPTION_INVOICE_GENERATED: (v) => ({
    subject: `SaaS Billing: Invoice #${v.invoiceNumber || ''} Generated - ₹${v.amount}`,
    body: `Hello ${v.ownerName || 'Partner'}, your subscription invoice #${v.invoiceNumber || ''} for ₹${v.amount} (${v.planName || 'Plan'} - ${v.cycle || 'Monthly'}) is now ready. Due date: ${v.dueDate || 'Immediate'}.\nPay securely: ${v.paymentUrl || appUrl('/owner/billing')}`,
  }),

  SUBSCRIPTION_RECEIPT_AVAILABLE: (v) => ({
    subject: `Receipt Ready: Subscription Payment #${v.receiptNumber || ''}`,
    body: `Hello ${v.ownerName || 'Partner'}, receipt #${v.receiptNumber || ''} for your payment of ₹${v.amount} has been generated and is ready for download: ${v.receiptUrl || appUrl('/owner/billing')}`,
  }),

  PLAN_UPGRADED: (v) => ({
    subject: `🚀 Plan Upgraded: Welcome to ApnaSpace ${v.newPlanName || 'New Plan'}!`,
    body: `Congratulations ${v.ownerName || 'Partner'}! Your subscription has been upgraded to the ${v.newPlanName || 'higher'} tier.\nNew limits: Up to ${v.maxProperties || 'unlimited'} properties and ${v.maxBeds || 'unlimited'} beds.\nThank you for growing with ApnaSpace!`,
  }),

  PLAN_DOWNGRADED: (v) => ({
    subject: `Plan Changed: ApnaSpace ${v.newPlanName || 'Plan'} Active`,
    body: `Hello ${v.ownerName || 'Partner'}, your subscription has transitioned to the ${v.newPlanName || ''} tier effective ${v.effectiveDate || 'now'}.\nReview your current entitlements and usage: ${v.billingUrl || appUrl('/owner/billing')}`,
  }),
};

/**
 * Render template for specific notification type
 */
export function renderNotificationTemplate(
  type: string,
  variables: Record<string, any> = {},
): RenderedTemplate {
  const renderer = NOTIFICATION_TEMPLATES[type as NotificationType];
  if (!renderer) {
    return {
      subject: `Notification from ${variables.propertyName || 'ApnaSpace'}`,
      body: variables.message || variables.body || `You have a notification from ApnaSpace.`,
    };
  }
  return renderer(variables);
}
