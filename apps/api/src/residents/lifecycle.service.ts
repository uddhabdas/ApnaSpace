import { BadRequestException, Injectable } from '@nestjs/common';
import { ResidentLifecycleStatus } from '@apnaspace/database';
import { AuditService } from '../audit/audit.service';

/**
 * Resident lifecycle transitions.
 * PROFILE_PENDING covers “profile in progress / complete” (no PROFILE_COMPLETED enum).
 * Attempt-level IN_PROGRESS lives on ResidentKyc.status, not resident lifecycle.
 *
 * Phase 9 additions: READY_FOR_CHECKIN → CHECKED_IN/ACTIVE → CHECKOUT_REQUESTED → CHECKED_OUT
 */
const ALLOWED: Partial<Record<ResidentLifecycleStatus, ResidentLifecycleStatus[]>> = {
  [ResidentLifecycleStatus.INVITED]: [
    ResidentLifecycleStatus.OTP_VERIFIED,
    ResidentLifecycleStatus.BED_ALLOCATED,
    ResidentLifecycleStatus.ARCHIVED,
  ],
  [ResidentLifecycleStatus.OTP_VERIFIED]: [
    ResidentLifecycleStatus.PROFILE_PENDING,
    ResidentLifecycleStatus.BED_ALLOCATED,
  ],
  [ResidentLifecycleStatus.PROFILE_PENDING]: [
    ResidentLifecycleStatus.KYC_PENDING,
    ResidentLifecycleStatus.BED_ALLOCATED, // when KYC not required
  ],
  [ResidentLifecycleStatus.KYC_PENDING]: [
    ResidentLifecycleStatus.KYC_VERIFIED,
    ResidentLifecycleStatus.BED_ALLOCATED,
  ],
  [ResidentLifecycleStatus.KYC_VERIFIED]: [ResidentLifecycleStatus.BED_ALLOCATED],
  [ResidentLifecycleStatus.BED_ALLOCATED]: [
    ResidentLifecycleStatus.AGREEMENT_PENDING,
    ResidentLifecycleStatus.PAYMENT_PENDING, // skip agreement when not mandatory
  ],
  [ResidentLifecycleStatus.AGREEMENT_PENDING]: [ResidentLifecycleStatus.PAYMENT_PENDING],
  [ResidentLifecycleStatus.PAYMENT_PENDING]: [ResidentLifecycleStatus.READY_FOR_CHECKIN],
  [ResidentLifecycleStatus.READY_FOR_CHECKIN]: [
    ResidentLifecycleStatus.CHECKED_IN,
    ResidentLifecycleStatus.ACTIVE,
  ],
  [ResidentLifecycleStatus.CHECKED_IN]: [
    ResidentLifecycleStatus.ACTIVE,
    ResidentLifecycleStatus.CHECKOUT_REQUESTED,
    ResidentLifecycleStatus.CHECKED_OUT,
  ],
  [ResidentLifecycleStatus.ACTIVE]: [
    ResidentLifecycleStatus.CHECKOUT_REQUESTED,
    ResidentLifecycleStatus.CHECKED_OUT,
  ],
  [ResidentLifecycleStatus.CHECKOUT_REQUESTED]: [
    ResidentLifecycleStatus.ACTIVE, // revert on reject
    ResidentLifecycleStatus.CHECKED_OUT,
  ],
  [ResidentLifecycleStatus.CHECKED_OUT]: [ResidentLifecycleStatus.ARCHIVED],
};

@Injectable()
export class LifecycleService {
  constructor(private readonly audit: AuditService) {}

  assertCanTransition(from: ResidentLifecycleStatus, to: ResidentLifecycleStatus): void {
    if (from === to) return;
    const allowed = ALLOWED[from] ?? [];
    if (!allowed.includes(to)) {
      throw new BadRequestException(`Invalid lifecycle transition: ${from} → ${to}`);
    }
  }

  async transition(params: {
    residentId: string;
    from: ResidentLifecycleStatus;
    to: ResidentLifecycleStatus;
    metadata?: Record<string, unknown>;
  }): Promise<ResidentLifecycleStatus> {
    this.assertCanTransition(params.from, params.to);
    if (params.from === params.to) return params.to;
    await this.audit.log({
      action: 'RESIDENT_LIFECYCLE_CHANGED',
      entityType: 'resident',
      entityId: params.residentId,
      metadata: {
        from: params.from,
        to: params.to,
        ...(params.metadata ?? {}),
      },
    });
    return params.to;
  }
}
