import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(
    private readonly logger: Logger,
    private readonly configService: ConfigService,
  ) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal Server Error';
    let details: string | string[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const resp = exceptionResponse as Record<string, unknown>;
        details = resp.message as string | string[];
        message = Array.isArray(details) ? details.join('; ') : ((resp.error as string) || exception.message);

        if (status === HttpStatus.TOO_MANY_REQUESTS) {
          message = 'Too many requests. Please try again later.';
        }

        if (status === HttpStatus.UNAUTHORIZED) {
          message = 'Authentication required';
        }

        if (status === HttpStatus.FORBIDDEN && !details) {
          message = 'You do not have permission to perform this action';
        }
      }
    }

    this.logger.error(
      `${request.method} ${request.url} ${status} - ${message}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    const body: Record<string, unknown> = {
      success: false,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    if (details && Array.isArray(details)) {
      body.details = details;
    }

    response.status(status).json(body);
  }
}
