import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { OperationsService } from './operations.service';

@ApiTags('operations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('operations')
export class OperationsController {
  constructor(private readonly ops: OperationsService) {}

  @Get('mess/plans')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF', 'RESIDENT')
  listMealPlans() {
    return this.ops.listMealPlans();
  }

  @Post('mess/plans')
  @Roles('PG_OWNER', 'PG_MANAGER')
  createMealPlan(
    @Body(new ZodValidationPipe(z.object({ name: z.string().min(1), pricePaise: z.number().int().nonnegative() })))
    body: { name: string; pricePaise: number },
  ) {
    return this.ops.createMealPlan(body);
  }

  @Post('mess/menus')
  @Roles('PG_OWNER', 'PG_MANAGER')
  upsertMenu(
    @Body(
      new ZodValidationPipe(
        z.object({
          mealPlanId: z.string().uuid(),
          dayOfWeek: z.number().int().min(0).max(6),
          meal: z.string().min(1),
          items: z.string().min(1),
        }),
      ),
    )
    body: { mealPlanId: string; dayOfWeek: number; meal: string; items: string },
  ) {
    return this.ops.upsertMenu(body);
  }

  @Get('mess/attendance')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  listMealAttendance(@Query('date') date?: string) {
    return this.ops.listMealAttendance(date);
  }

  @Post('mess/attendance')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF', 'RESIDENT')
  markMealAttendance(
    @Body(
      new ZodValidationPipe(
        z.object({
          residentId: z.string().uuid(),
          date: z.string().min(4),
          meal: z.string().min(1),
          present: z.boolean().default(true),
        }),
      ),
    )
    body: { residentId: string; date: string; meal: string; present: boolean },
  ) {
    return this.ops.markMealAttendance(body);
  }

  @Get('visitors')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  listVisitors() {
    return this.ops.listVisitors();
  }

  @Post('visitors')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  createVisitor(
    @Body(
      new ZodValidationPipe(
        z.object({
          name: z.string().min(1),
          phone: z.string().optional(),
          notes: z.string().optional(),
        }),
      ),
    )
    body: { name: string; phone?: string; notes?: string },
  ) {
    return this.ops.createVisitor(body);
  }

  @Get('leaves')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF', 'RESIDENT')
  listLeaves(@Query('residentId') residentId?: string) {
    return this.ops.listLeaveRequests(residentId);
  }

  @Post('leaves')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF', 'RESIDENT')
  createLeave(
    @Body(
      new ZodValidationPipe(
        z.object({
          residentId: z.string().uuid(),
          fromDate: z.string().min(4),
          toDate: z.string().min(4),
          reason: z.string().optional(),
        }),
      ),
    )
    body: { residentId: string; fromDate: string; toDate: string; reason?: string },
  ) {
    return this.ops.createLeaveRequest(body);
  }

  @Patch('leaves/:id/status')
  @Roles('PG_OWNER', 'PG_MANAGER')
  updateLeaveStatus(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(z.object({ status: z.enum(['APPROVED', 'REJECTED']) })))
    body: { status: 'APPROVED' | 'REJECTED' },
  ) {
    return this.ops.updateLeaveStatus(id, body.status);
  }

  @Get('maintenance')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  listMaintenance() {
    return this.ops.listMaintenance();
  }

  @Post('maintenance')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF', 'RESIDENT')
  createMaintenance(
    @Body(new ZodValidationPipe(z.object({ title: z.string().min(1), description: z.string().min(1) })))
    body: { title: string; description: string },
  ) {
    return this.ops.createMaintenance(body);
  }

  @Patch('maintenance/:id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  updateMaintenanceStatus(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(z.object({ status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']) })))
    body: { status: string },
  ) {
    return this.ops.updateMaintenanceStatus(id, body.status);
  }

  @Get('agreements')
  @Roles('PG_OWNER', 'PG_MANAGER', 'RESIDENT')
  listAgreements(@Query('stayId') stayId?: string) {
    return this.ops.listAgreements(stayId);
  }

  @Post('agreements')
  @Roles('PG_OWNER', 'PG_MANAGER')
  createAgreement(
    @Body(
      new ZodValidationPipe(
        z.object({
          stayId: z.string().uuid(),
          templateId: z.string().uuid().optional(),
          storageKey: z.string().optional(),
        }),
      ),
    )
    body: { stayId: string; templateId?: string; storageKey?: string },
  ) {
    return this.ops.createAgreement(body);
  }

  @Patch('agreements/:id/sign')
  @Roles('PG_OWNER', 'PG_MANAGER', 'RESIDENT')
  signAgreement(@Param('id') id: string) {
    return this.ops.signAgreement(id);
  }
}
