import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { StaffService } from './staff.service';

const inviteStaffSchema = z.object({
  mobile: z.string().min(8).max(20),
  email: z.string().email().optional(),
  password: z.string().min(8).max(128),
  roleCode: z.enum(['PG_MANAGER', 'PG_STAFF']),
});

const updateStaffSchema = z.object({
  roleCode: z.enum(['PG_MANAGER', 'PG_STAFF']).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
});

@ApiTags('staff')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  @Get()
  @Roles('PG_OWNER', 'PG_MANAGER')
  list() {
    return this.staff.listStaff();
  }

  @Post()
  @Roles('PG_OWNER')
  invite(@Body(new ZodValidationPipe(inviteStaffSchema)) body: z.infer<typeof inviteStaffSchema>) {
    return this.staff.inviteStaff(body);
  }

  @Patch(':id')
  @Roles('PG_OWNER')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateStaffSchema)) body: z.infer<typeof updateStaffSchema>,
  ) {
    return this.staff.updateStaff(id, body);
  }

  @Delete(':id')
  @Roles('PG_OWNER')
  remove(@Param('id') id: string) {
    return this.staff.removeStaff(id);
  }
}
