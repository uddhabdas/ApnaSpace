import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PoliceVerificationService {
  constructor(private readonly prisma: PrismaService) {}

  async exportForResident(residentId: string, format: 'json' | 'html' = 'json') {
    const resident = await this.prisma.db.resident.findFirst({
      where: { id: residentId },
      include: {
        profile: true,
        user: { select: { email: true, mobile: true } },
        stays: {
          where: { status: { in: ['ACTIVE', 'CHECKED_IN', 'CHECKOUT_REQUESTED'] } },
          include: {
            bed: { include: { room: { include: { floor: { include: { building: { include: { property: true } } } } } } } },
          },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        kyc: { orderBy: { createdAt: 'desc' }, take: 1 },
        emergencyContacts: true,
        addresses: true,
      },
    });
    if (!resident) throw new NotFoundException('Resident not found');

    const stay = resident.stays[0];
    const property = stay?.bed?.room?.floor?.building?.property;
    const kyc = resident.kyc[0];

    const payload = {
      generatedAt: new Date().toISOString(),
      purpose: 'Police verification / tenant register (Form C style)',
      pgProperty: property
        ? {
            name: property.name,
            address: property.address,
            city: property.city,
            state: property.state,
          }
        : null,
      tenant: {
        fullName: resident.profile?.fullName,
        mobile: resident.mobile,
        email: resident.profile?.email ?? resident.user?.email,
        gender: resident.profile?.gender,
        dateOfBirth: resident.profile?.dateOfBirth,
        permanentAddress: resident.addresses.find((a) => a.kind === 'PERMANENT') ?? resident.addresses[0],
        emergencyContacts: resident.emergencyContacts.map((c) => ({
          name: c.name,
          phone: c.phone,
          relationship: c.relationship,
        })),
      },
      stay: stay
        ? {
            checkInDate: stay.checkInDate,
            expectedCheckout: stay.expectedCheckout,
            roomNumber: stay.bed?.room?.number,
            bedLabel: stay.bed?.label,
            rentPaise: stay.rentPaise,
          }
        : null,
      kyc: kyc
        ? {
            status: kyc.status,
            provider: kyc.provider,
            verifiedAt: kyc.verifiedAt,
            referenceId: kyc.providerReferenceId,
          }
        : null,
      disclaimer:
        'No government ID numbers are stored in ApnaSpace. Attach uploaded ID scans separately from secure document storage.',
    };

    if (format === 'html') {
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Police Verification Export</title></head><body><h1>Tenant Police Verification Form</h1><pre>${JSON.stringify(payload, null, 2)}</pre></body></html>`;
      return { success: true, data: { format: 'html', content: html, payload } };
    }

    return { success: true, data: { format: 'json', payload } };
  }
}