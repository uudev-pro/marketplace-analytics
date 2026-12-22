import { applyDecorators } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, Max, Min, ValidateBy, type ValidationArguments } from 'class-validator';
import { isCalendarDate, todayInMoscow } from './dates.js';

/** 10 000 000 ₽. Together with MAX_QTY keeps every total far below Number.MAX_SAFE_INTEGER. */
const MAX_KOPECKS = 1_000_000_000;
const MAX_QTY = 100_000;
export const MAX_ID = 2_147_483_647;

export function IsCalendarDate(): PropertyDecorator {
  return ValidateBy({
    name: 'isCalendarDate',
    validator: {
      validate: isCalendarDate,
      defaultMessage: () => 'Укажите дату в формате ГГГГ-ММ-ДД',
    },
  });
}

export function IsNotFutureDate(): PropertyDecorator {
  return ValidateBy({
    name: 'isNotFutureDate',
    validator: {
      validate: (value: unknown) => typeof value === 'string' && value <= todayInMoscow(),
      defaultMessage: () => 'Дата не может быть в будущем',
    },
  });
}

export function IsNotBefore(otherField: string, message: string): PropertyDecorator {
  return ValidateBy({
    name: 'isNotBefore',
    validator: {
      validate: (value: unknown, args?: ValidationArguments) => {
        const other = (args?.object as Record<string, unknown> | undefined)?.[otherField];
        return typeof other !== 'string' || typeof value !== 'string' || value >= other;
      },
      defaultMessage: () => message,
    },
  });
}

export function IsQuantity(): PropertyDecorator {
  return applyDecorators(
    IsInt({ message: 'Количество должно быть целым числом' }),
    Min(1, { message: 'Количество должно быть больше нуля' }),
    Max(MAX_QTY, { message: 'Количество не может быть больше 100 000' }),
  );
}

export function IsKopecks(): PropertyDecorator {
  return applyDecorators(
    IsInt({ message: 'Сумма указывается целым числом копеек' }),
    Min(0, { message: 'Сумма не может быть отрицательной' }),
    Max(MAX_KOPECKS, { message: 'Сумма не может быть больше 10 000 000 ₽' }),
  );
}

export function IsId(message: string): PropertyDecorator {
  return applyDecorators(
    Type(() => Number),
    IsInt({ message }),
    Min(1, { message }),
    Max(MAX_ID, { message }),
  );
}
