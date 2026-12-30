import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { z } from 'zod';
import {
  loginSchema,
  sendOtpSchema,
  verifyOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '@apnaspace/validation';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(200)
  login(
    @Body(new ZodValidationPipe(loginSchema)) body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.auth.login(loginSchema.parse(body), res);
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token =
      (req.body as { refreshToken?: string } | undefined)?.refreshToken ??
      (req.cookies as { refresh_token?: string } | undefined)?.refresh_token;
    return this.auth.refresh(token, res);
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = (req.cookies as { refresh_token?: string } | undefined)?.refresh_token;
    return this.auth.logout(token, res);
  }

  @Post('resident/send-otp')
  @HttpCode(200)
  sendOtp(
    @Body(new ZodValidationPipe(sendOtpSchema)) body: unknown,
    @Req() req: Request,
  ) {
    const parsed = sendOtpSchema.parse(body);
    const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    return this.auth.sendResidentOtp(parsed.mobile, ip);
  }

  @Post('resident/verify-otp')
  @HttpCode(200)
  verifyOtp(
    @Body(new ZodValidationPipe(verifyOtpSchema)) body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.auth.verifyResidentOtp(verifyOtpSchema.parse(body), res);
  }

  @Post('forgot-password')
  @HttpCode(200)
  forgotPassword(
    @Body(new ZodValidationPipe(forgotPasswordSchema)) body: unknown,
  ) {
    const parsed = forgotPasswordSchema.parse(body);
    return this.auth.forgotPassword(parsed.identifier);
  }

  @Post('reset-password')
  @HttpCode(200)
  resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: unknown,
  ) {
    const parsed = resetPasswordSchema.parse(body);
    return this.auth.resetPassword(parsed.token, parsed.newPassword);
  }

  @Post('set-password')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  setPassword(
    @Req() req: Request,
    @Body(
      new ZodValidationPipe(
        z
          .object({
            password: z.string().min(8, 'Password must be at least 8 characters').max(128),
            confirmPassword: z.string().min(8).max(128),
          })
          .refine((d) => d.password === d.confirmPassword, {
            message: 'Passwords do not match',
            path: ['confirmPassword'],
          }),
      ),
    )
    body: { password: string; confirmPassword: string },
  ) {
    return this.auth.setPassword(req.user!.id, body.password);
  }
}
