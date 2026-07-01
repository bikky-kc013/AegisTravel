import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, map } from 'rxjs';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  timestamp: string;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((data) => ({
        success: true,
        ...(data && typeof data === 'object' && 'message' in data
          ? { message: data.message }
          : { message: 'Success' }),
        ...(data && typeof data === 'object' && 'data' in data
          ? { data: data.data }
          : data !== undefined && data !== null
            ? { data }
            : {}),
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
