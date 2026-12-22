import { ApiProperty } from '@nestjs/swagger';
import type { ApiErrorBody } from './api-exception.js';

export class ApiErrorDto implements ApiErrorBody {
  @ApiProperty({ example: 'VALIDATION_ERROR' })
  code: string;

  @ApiProperty({ example: 'Количество должно быть больше нуля' })
  message: string;

  @ApiProperty({ type: String, nullable: true, example: 'qty' })
  field: string | null;
}
