import { ValidationPipe, type ValidationError } from '@nestjs/common';
import { ApiException } from './api-exception.js';

function toApiException(errors: ValidationError[]): ApiException {
  const [error] = errors;
  if (!error) return ApiException.validation('Некорректный запрос', null);

  const { whitelistValidation, ...constraints } = error.constraints ?? {};
  // The most basic check is registered first, so its message is the most useful one.
  const message = whitelistValidation
    ? 'Неизвестное поле'
    : (Object.values(constraints)[0] ?? 'Некорректное значение');
  return ApiException.validation(message, error.property);
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    exceptionFactory: toApiException,
  });
}
