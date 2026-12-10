import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { updatePublicProfileSchema } from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { TenantContext } from './tenant-context';
import { PlatformCitiesService } from '../cities/platform-cities.service';

@ApiTags('tenant-public-profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tenants/current/public-profile')
export class PublicProfileController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly platformCities: PlatformCitiesService,
  ) {}

  @Get()
  @Roles('PG_OWNER', 'PG_MANAGER')
  async getProfile() {
    const tenantId = TenantContext.requireTenantId();

    let profile = await this.prisma.raw.tenantPublicProfile.findUnique({
      where: { tenantId },
    });

    if (!profile) {
      const tenant = await this.prisma.raw.tenant.findUnique({
        where: { id: tenantId },
      });
      if (!tenant) throw new NotFoundException('Tenant not found');

      profile = await this.prisma.raw.tenantPublicProfile.create({
        data: {
          tenantId,
          slug: tenant.slug,
          name: tenant.name,
          shortDescription: `${tenant.name} is a premier PG.`,
          description: `Welcome to ${tenant.name}. We offer premium amenities and clean spaces.`,
          visibility: 'PUBLIC',
          startingPricePaise: 800000,
        },
      });
    }

    return { success: true, data: profile };
  }

  @Put()
  @Roles('PG_OWNER')
  async updateProfile(
    @Req() req: Request,
    @Body(new ZodValidationPipe(updatePublicProfileSchema)) body: unknown,
  ) {
    const tenantId = TenantContext.requireTenantId();
    const data = updatePublicProfileSchema.parse(body);
    if (data.city !== undefined && data.city !== null && data.city !== '') {
      data.city = await this.platformCities.requireCanonicalCityName(data.city);
    }

    const tenant = await this.prisma.raw.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    const updated = await this.prisma.raw.tenantPublicProfile.upsert({
      where: { tenantId },
      create: {
        tenantId,
        slug: data.slug || tenant.slug,
        name: data.name || tenant.name,
        shortDescription: data.shortDescription,
        description: data.description,
        visibility: data.visibility || 'PUBLIC',
        customUrl: data.customUrl,
        genderPolicy: data.genderPolicy || 'COED',
        foodIncluded: data.foodIncluded || false,
        foodType: data.foodType,
        startingPricePaise: data.startingPricePaise,
        minPricePaise: data.minPricePaise,
        maxPricePaise: data.maxPricePaise,
        roomTypes: data.roomTypes || undefined,
        amenities: data.amenities || undefined,
        rules: data.rules || undefined,
        photos: data.photos || undefined,
        coverImageUrl: data.coverImageUrl,
        logoUrl: data.logoUrl,
        contactPhone: data.contactPhone,
        contactEmail: data.contactEmail,
        address: data.address,
        locality: data.locality,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        latitude: data.latitude,
        longitude: data.longitude,
        locationAccuracy: data.locationAccuracy,
        publishedAt: new Date(),
      },
      update: {
        ...(data.slug ? { slug: data.slug } : {}),
        ...(data.name ? { name: data.name } : {}),
        ...(data.shortDescription !== undefined ? { shortDescription: data.shortDescription } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.visibility ? { visibility: data.visibility } : {}),
        ...(data.customUrl !== undefined ? { customUrl: data.customUrl } : {}),
        ...(data.genderPolicy !== undefined ? { genderPolicy: data.genderPolicy } : {}),
        ...(data.foodIncluded !== undefined ? { foodIncluded: data.foodIncluded } : {}),
        ...(data.foodType !== undefined ? { foodType: data.foodType } : {}),
        ...(data.startingPricePaise !== undefined ? { startingPricePaise: data.startingPricePaise } : {}),
        ...(data.minPricePaise !== undefined ? { minPricePaise: data.minPricePaise } : {}),
        ...(data.maxPricePaise !== undefined ? { maxPricePaise: data.maxPricePaise } : {}),
        ...(data.roomTypes !== undefined ? { roomTypes: data.roomTypes || [] } : {}),
        ...(data.amenities !== undefined ? { amenities: data.amenities || [] } : {}),
        ...(data.rules !== undefined ? { rules: data.rules || [] } : {}),
        ...(data.photos !== undefined ? { photos: data.photos || [] } : {}),
        ...(data.coverImageUrl !== undefined ? { coverImageUrl: data.coverImageUrl } : {}),
        ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl } : {}),
        ...(data.contactPhone !== undefined ? { contactPhone: data.contactPhone } : {}),
        ...(data.contactEmail !== undefined ? { contactEmail: data.contactEmail } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.locality !== undefined ? { locality: data.locality } : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.state !== undefined ? { state: data.state } : {}),
        ...(data.pincode !== undefined ? { pincode: data.pincode } : {}),
        ...(data.latitude !== undefined ? { latitude: data.latitude } : {}),
        ...(data.longitude !== undefined ? { longitude: data.longitude } : {}),
        ...(data.locationAccuracy !== undefined ? { locationAccuracy: data.locationAccuracy } : {}),
      },
    });

    await this.audit.log({
      action: 'PUBLIC_PROFILE_UPDATED',
      entityType: 'TenantPublicProfile',
      entityId: updated.id,
      metadata: {
        slug: updated.slug,
        visibility: updated.visibility,
        city: updated.city,
      },
    });

    return { success: true, data: updated };
  }
}
