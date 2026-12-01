import {
  Body,
  Controller,
  Delete,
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
  allocateBedSchema,
  checkInResidentSchema,
  createComplaintCommentSchema,
  createComplaintSchema,
  createEmergencyContactSchema,
  inviteResidentSchema,
  residentCheckoutRequestSchema,
  residentListQuerySchema,
  updateEmergencyContactSchema,
  updateResidentProfileSchema,
} from '@apnaspace/validation';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AllocationService } from './allocation.service';
import { ComplaintsService } from './complaints.service';
import { ResidentsService } from './residents.service';
import { StayOpsService } from './stay-ops.service';

@ApiTags('residents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('residents')
export class ResidentsController {
  constructor(
    private readonly residents: ResidentsService,
    private readonly allocation: AllocationService,
    private readonly stayOps: StayOpsService,
    private readonly complaints: ComplaintsService,
  ) {}

  @Get()
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  list(@Query(new ZodValidationPipe(residentListQuerySchema)) query: unknown) {
    return this.residents.list(residentListQuerySchema.parse(query));
  }

  @Post()
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  invite(@Body(new ZodValidationPipe(inviteResidentSchema)) body: unknown) {
    return this.residents.invite(inviteResidentSchema.parse(body));
  }

  @Post('invite')
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  inviteAlias(@Body(new ZodValidationPipe(inviteResidentSchema)) body: unknown) {
    return this.residents.invite(inviteResidentSchema.parse(body));
  }

  @Get('me')
  @Roles('RESIDENT')
  me(@Req() req: Request) {
    return this.residents.getMe(req.user!.id);
  }

  @Get('me/stay')
  @Roles('RESIDENT')
  myStay(@Req() req: Request) {
    return this.stayOps.getMyStay(req.user!.id);
  }

  @Get('me/stay/settlement')
  @Roles('RESIDENT')
  mySettlement(@Req() req: Request) {
    return this.stayOps.getMySettlement(req.user!.id);
  }

  @Post('me/checkout-request')
  @HttpCode(201)
  @Roles('RESIDENT')
  createCheckoutRequest(
    @Req() req: Request,
    @Body(new ZodValidationPipe(residentCheckoutRequestSchema)) body: unknown,
  ) {
    return this.stayOps.requestCheckout(
      req.user!.id,
      residentCheckoutRequestSchema.parse(body),
    );
  }

  @Get('me/checkout-request')
  @Roles('RESIDENT')
  getMyCheckoutRequest(@Req() req: Request) {
    return this.stayOps.getMyCheckoutRequest(req.user!.id);
  }

  @Patch('me/profile')
  @Roles('RESIDENT')
  updateProfile(
    @Req() req: Request,
    @Body(new ZodValidationPipe(updateResidentProfileSchema)) body: unknown,
  ) {
    return this.residents.updateMyProfile(req.user!.id, updateResidentProfileSchema.parse(body));
  }

  @Get('me/emergency-contacts')
  @Roles('RESIDENT')
  listEmergency(@Req() req: Request) {
    return this.residents.listMyEmergencyContacts(req.user!.id);
  }

  @Post('me/emergency-contacts')
  @HttpCode(201)
  @Roles('RESIDENT')
  createEmergency(
    @Req() req: Request,
    @Body(new ZodValidationPipe(createEmergencyContactSchema)) body: unknown,
  ) {
    return this.residents.createMyEmergencyContact(
      req.user!.id,
      createEmergencyContactSchema.parse(body),
    );
  }

  @Patch('me/emergency-contacts/:id')
  @Roles('RESIDENT')
  updateEmergency(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateEmergencyContactSchema)) body: unknown,
  ) {
    return this.residents.updateMyEmergencyContact(
      req.user!.id,
      id,
      updateEmergencyContactSchema.parse(body),
    );
  }

  @Delete('me/emergency-contacts/:id')
  @Roles('RESIDENT')
  deleteEmergency(@Req() req: Request, @Param('id') id: string) {
    return this.residents.deleteMyEmergencyContact(req.user!.id, id);
  }

  @Get('me/complaints')
  @Roles('RESIDENT')
  listComplaints(@Req() req: Request) {
    return this.complaints.listMyComplaints(req.user!.id);
  }

  @Post('me/complaints')
  @HttpCode(201)
  @Roles('RESIDENT')
  createComplaint(
    @Req() req: Request,
    @Body(new ZodValidationPipe(createComplaintSchema)) body: unknown,
  ) {
    return this.complaints.createMyComplaint(
      req.user!.id,
      createComplaintSchema.parse(body),
    );
  }

  @Get('me/complaints/:id')
  @Roles('RESIDENT')
  getComplaint(@Req() req: Request, @Param('id') id: string) {
    return this.complaints.getMyComplaint(req.user!.id, id);
  }

  @Post('me/complaints/:id/comments')
  @HttpCode(201)
  @Roles('RESIDENT')
  addComplaintComment(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(createComplaintCommentSchema)) body: unknown,
  ) {
    return this.complaints.addMyComment(
      req.user!.id,
      id,
      createComplaintCommentSchema.parse(body),
    );
  }

  @Get('me/notices')
  @Roles('RESIDENT')
  listNotices(@Req() req: Request) {
    return this.residents.listMyNotices(req.user!.id);
  }

  @Get(':id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF', 'RESIDENT')
  get(@Param('id') id: string, @Req() req: Request) {
    return this.residents.getById(id, { id: req.user!.id, role: req.user?.role });
  }

  @Post(':id/allocate-bed')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  allocate(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(allocateBedSchema)) body: unknown,
  ) {
    return this.allocation.allocateBed(id, allocateBedSchema.parse(body));
  }

  @Post(':id/check-in')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  checkIn(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(checkInResidentSchema)) body: unknown,
  ) {
    return this.stayOps.checkInResident(
      id,
      checkInResidentSchema.parse(body),
    );
  }

  @Get(':id/stay')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  stay(@Param('id') id: string) {
    return this.stayOps.getResidentStay(id);
  }

  @Get(':id/allocation')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  allocationFor(@Param('id') id: string) {
    return this.allocation.getAllocation(id);
  }
}
