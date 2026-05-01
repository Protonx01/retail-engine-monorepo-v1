import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { Prisma } from '@prisma/inventory-client';
import type { ApiErrorResponse } from '../types/api-response.type.js';

/**
 * Maps all unhandled exceptions (domain, Prisma, unknown) to the standard error shape.
 * In development, full stack traces are shown. In production, 500s hide internals.
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(private readonly configService: ConfigService) { }

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const isDev = this.configService.get<string>('nodeEnv') === 'development';

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'An unexpected error occurred';

    // Domain / HTTP exceptions thrown by our services
    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resp = exceptionResponse as Record<string, unknown>;
        code = (resp['code'] as string) ?? this.statusToCode(statusCode);
        message = (resp['message'] as string) ?? exception.message;
      } else {
        code = this.statusToCode(statusCode);
        message = exception.message;
      }
    }
    // Prisma known request errors
    else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002':
          statusCode = HttpStatus.CONFLICT;
          code = 'UNIQUE_CONSTRAINT_VIOLATION';
          message = `A record with that value already exists`;
          break;
        case 'P2025':
          statusCode = HttpStatus.NOT_FOUND;
          code = 'RECORD_NOT_FOUND';
          message = 'The requested record was not found';
          break;
        default:
          statusCode = HttpStatus.BAD_REQUEST;
          code = `PRISMA_${exception.code}`;
          message = isDev ? exception.message : 'A database error occurred';
      }
    }
    // Unknown errors
    else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
      if (isDev) {
        message = exception.message;
      }
    }

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: {
        code,
        message,
        statusCode,
      },
    };

    response.status(statusCode).json(errorResponse);
  }

  private statusToCode(status: number): string {
    switch (status) {
      case 400:
        return 'BAD_REQUEST';
      case 401:
        return 'UNAUTHORIZED';
      case 403:
        return 'FORBIDDEN';
      case 404:
        return 'NOT_FOUND';
      case 409:
        return 'CONFLICT';
      case 422:
        return 'UNPROCESSABLE_ENTITY';
      default:
        return 'INTERNAL_SERVER_ERROR';
    }
  }
}
