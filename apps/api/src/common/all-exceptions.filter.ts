import { randomUUID } from 'node:crypto';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();
    const requestId = (req.headers['x-request-id'] as string | undefined) || randomUUID();
    res.setHeader('x-request-id', requestId);

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let code = 'INTERNAL_ERROR';
    let extraDetails: Record<string, any> | undefined = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const payload = exception.getResponse();
      if (typeof payload === 'string') {
        message = payload;
      } else if (typeof payload === 'object' && payload) {
        const obj = payload as Record<string, any>;
        if ('message' in obj) {
          const m = obj.message;
          message = Array.isArray(m) ? m.join(', ') : String(m);
        }
        if ('code' in obj && typeof obj.code === 'string') {
          code = obj.code;
        }
        // Extract safe custom details (e.g. PLAN_LIMIT_REACHED fields)
        const { message: _m, code: _c, ...rest } = obj;
        if (Object.keys(rest).length > 0) {
          extraDetails = rest;
        }
      }
      if (code === 'INTERNAL_ERROR') {
        code = status === 400 ? 'BAD_REQUEST'
          : status === 401 ? 'UNAUTHORIZED'
          : status === 403 ? 'FORBIDDEN'
          : status === 404 ? 'NOT_FOUND'
          : status === 409 ? 'CONFLICT'
          : status === 429 ? 'TOO_MANY_REQUESTS'
          : 'HTTP_ERROR';
      }
    } else if (exception instanceof Error && exception.message === 'TENANT_CONTEXT_MISSING') {
      status = HttpStatus.FORBIDDEN;
      message = 'Tenant context is required';
      code = 'TENANT_CONTEXT_MISSING';
    } else if (exception && typeof exception === 'object' && 'code' in exception) {
      // Prisma error mapping
      const prismaCode = String((exception as any).code);
      if (prismaCode === 'P2002') {
        status = HttpStatus.CONFLICT;
        message = 'A resource with this unique value already exists';
        code = 'RESOURCE_ALREADY_EXISTS';
      } else if (prismaCode === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        message = 'The requested resource was not found';
        code = 'NOT_FOUND';
      } else if (prismaCode === 'P2003') {
        status = HttpStatus.BAD_REQUEST;
        message = 'A referenced resource (tenant, user, room, or bed) does not exist';
        code = 'FOREIGN_KEY_VIOLATION';
      }
    }

    if (status >= 500) {
      this.logger.error(
        {
          requestId,
          path: req.url,
          method: req.method,
          err: exception instanceof Error ? exception.message : String(exception),
          stack: exception instanceof Error ? exception.stack : undefined,
        },
        'Unhandled server exception',
      );

      if (process.env.NODE_ENV === 'production') {
        message = 'An unexpected internal error occurred. Please contact support with the request ID.';
      } else if (exception instanceof Error && exception.message) {
        message = exception.message;
      }
    }

    res.status(status).json({
      success: false,
      message,
      error: {
        code,
        message,
        ...(extraDetails ? { details: extraDetails } : {}),
      },
      requestId,
    });
  }
}

