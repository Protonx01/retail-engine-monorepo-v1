import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import type { ApiSuccessResponse, PaginationMeta } from '../types/api-response.type.js';

/**
 * Wraps all successful responses in the standard { success, data, meta } shape.
 * Services can return raw data or { data, meta } for paginated responses.
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiSuccessResponse<T>> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiSuccessResponse<T>> {
    return next.handle().pipe(
      map((responseData) => {
        // If the service already returned { data, meta }, unwrap it
        if (
          responseData !== null &&
          typeof responseData === 'object' &&
          'data' in responseData &&
          'meta' in responseData
        ) {
          const typed = responseData as unknown as { data: T; meta: PaginationMeta };
          return {
            success: true as const,
            data: typed.data,
            meta: typed.meta,
          };
        }

        return {
          success: true as const,
          data: responseData,
        };
      }),
    );
  }
}
