import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiTooManyRequestsResponse } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ApiErrorDto } from './api-error.dto.js';

/** Limits how often one client can call an endpoint that changes data. */
export function WriteEndpoint(): MethodDecorator {
  return applyDecorators(
    UseGuards(ThrottlerGuard),
    ApiTooManyRequestsResponse({ type: ApiErrorDto, description: 'Превышена частота запросов' }),
  );
}
