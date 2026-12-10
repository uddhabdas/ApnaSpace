import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  createStaffSchema,
  createVisitorSchema,
  mealAttendanceSchema,
  messOptInSchema,
  messProcurementSchema,
  propertyExpenseSchema,
  propertyPlQuerySchema,
  upsertMenuSchema,
  utilityReadingSchema,
  visitorQrActionSchema,
} from '@apnaspace/validation';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { MessService } from './mess.service';
import { PropertyPlService } from './property-pl.service';
import { StaffService } from './staff.service';
import { VisitorsService } from './visitors.service';

@ApiTags('operations')
@Controller()
export class OperationsController {
  constructor(
    private readonly mess: MessService,
    private readonly visitors: VisitorsService,
    private readonly staff: StaffService,
    private readonly propertyPl: PropertyPlService,
  ) {}

  @Get('mess/meal-plans')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  mealPlans() {
    return this.mess.listMealPlans();
  }

  @Post('mess/meal-plans/default')
  @HttpCode(201)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  ensurePlan() {
    return this.mess.ensureDefaultPlan();
  }

  @Post('mess/menus')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  upsertMenu(@Body(new ZodValidationPipe(upsertMenuSchema)) body: unknown) {
    return this.mess.upsertMenu(upsertMenuSchema.parse(body));
  }

  @Post('mess/attendance')
  @HttpCode(201)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  attendance(@Body(new ZodValidationPipe(mealAttendanceSchema)) body: unknown) {
    return this.mess.recordAttendance(mealAttendanceSchema.parse(body));
  }

  @Get('mess/attendance')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  listAttendance(@Query('date') date?: string) {
    return this.mess.listAttendance(date ? new Date(date) : undefined);
  }

  @Post('mess/procurement')
  @HttpCode(201)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  procurement(
    @Req() req: Request,
    @Body(new ZodValidationPipe(messProcurementSchema)) body: unknown,
  ) {
    return this.mess.addProcurement(req.user!.id, messProcurementSchema.parse(body));
  }

  @Get('mess/procurement')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  listProcurement(@Query('from') from?: string, @Query('to') to?: string) {
    return this.mess.listProcurement(
      from ? new Date(from) : undefined,
      to ? new Date(to) : undefined,
    );
  }

  @Get('residents/me/mess-opt-in')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('RESIDENT')
  myMessOptIn(@Req() req: Request) {
    return this.mess.getMyMessOptIn(req.user!.id);
  }

  @Patch('residents/me/mess-opt-in')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('RESIDENT')
  setMessOptIn(
    @Req() req: Request,
    @Body(new ZodValidationPipe(messOptInSchema)) body: unknown,
  ) {
    return this.mess.setMyMessOptIn(req.user!.id, messOptInSchema.parse(body));
  }

  @Get('visitors')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  listVisitors(@Query('status') status?: string) {
    return this.visitors.list(status);
  }

  @Post('visitors')
  @HttpCode(201)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  createVisitor(@Body(new ZodValidationPipe(createVisitorSchema)) body: unknown) {
    return this.visitors.create(createVisitorSchema.parse(body));
  }

  @Get('public/visitor-pass/:qrToken')
  publicVisitorPass(@Param('qrToken') qrToken: string) {
    return this.visitors.getPublicByToken(qrToken);
  }

  @Get('visitors/pass/:qrToken')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  visitorPass(@Param('qrToken') qrToken: string) {
    return this.visitors.getByToken(qrToken);
  }

  @Post('visitors/check-in')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  checkIn(@Body(new ZodValidationPipe(visitorQrActionSchema)) body: unknown) {
    return this.visitors.checkIn(visitorQrActionSchema.parse(body).qrToken);
  }

  @Post('visitors/check-out')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  checkOut(@Body(new ZodValidationPipe(visitorQrActionSchema)) body: unknown) {
    return this.visitors.checkOut(visitorQrActionSchema.parse(body).qrToken);
  }

  @Get('staff')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER')
  listStaff() {
    return this.staff.list();
  }

  @Post('staff')
  @HttpCode(201)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER')
  createStaff(@Body(new ZodValidationPipe(createStaffSchema)) body: unknown) {
    return this.staff.create(createStaffSchema.parse(body));
  }

  @Post('property-expenses')
  @HttpCode(201)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  addExpense(@Body(new ZodValidationPipe(propertyExpenseSchema)) body: unknown) {
    return this.propertyPl.addExpense(propertyExpenseSchema.parse(body));
  }

  @Post('utility-readings')
  @HttpCode(201)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  utilityReading(
    @Req() req: Request,
    @Body(new ZodValidationPipe(utilityReadingSchema)) body: unknown,
  ) {
    return this.propertyPl.addUtilityReading(req.user!.id, utilityReadingSchema.parse(body));
  }

  @Get('property-pl/summary')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  plSummary(@Query(new ZodValidationPipe(propertyPlQuerySchema)) query: unknown) {
    const q = propertyPlQuerySchema.parse(query);
    return this.propertyPl.summary(q.propertyId, q.from, q.to);
  }
}