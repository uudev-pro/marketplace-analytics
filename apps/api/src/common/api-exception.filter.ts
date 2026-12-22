import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { type ApiErrorBody, ApiException } from './api-exception.js';

const MESSAGES: Partial<Record<number, Omit<ApiErrorBody, 'field'>>> = {
  [HttpStatus.BAD_REQUEST]: { code: 'BAD_REQUEST', message: 'Некорректный запрос' },
  [HttpStatus.NOT_FOUND]: { code: 'NOT_FOUND', message: 'Адрес не найден' },
  [HttpStatus.PAYLOAD_TOO_LARGE]: { code: 'PAYLOAD_TOO_LARGE', message: 'Слишком большой запрос' },
  [HttpStatus.TOO_MANY_REQUESTS]: {
    code: 'TOO_MANY_REQUESTS',
    message: 'Слишком много запросов. Повторите через минуту',
  },
};

const INTERNAL: Omit<ApiErrorBody, 'field'> = {
  code: 'INTERNAL_ERROR',
  message: 'Внутренняя ошибка сервера. Попробуйте ещё раз',
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof ApiException) {
      response.status(exception.getStatus()).json(exception.getResponse());
      return;
    }

    const status: number =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    if (status >= 500) this.logger.error(exception);

    response.status(status).json({ ...(MESSAGES[status] ?? INTERNAL), field: null });
  }
}
