import { HttpException, HttpStatus } from '@nestjs/common';

/** The only error shape the API returns. */
export interface ApiErrorBody {
  code: string;
  message: string;
  field: string | null;
}

export class ApiException extends HttpException {
  constructor(status: HttpStatus, code: string, message: string, field: string | null = null) {
    super({ code, message, field } satisfies ApiErrorBody, status);
  }

  static validation(message: string, field: string | null): ApiException {
    return new ApiException(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR', message, field);
  }

  static notFound(message: string, field: string | null = null): ApiException {
    return new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', message, field);
  }

  static unprocessable(code: string, message: string, field: string | null = null): ApiException {
    return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, code, message, field);
  }
}
