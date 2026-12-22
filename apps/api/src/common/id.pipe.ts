import { Injectable, type PipeTransform } from '@nestjs/common';
import { ApiException } from './api-exception.js';
import { MAX_ID } from './validators.js';

@Injectable()
export class IdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = Number(value);
    if (!Number.isInteger(id) || id < 1 || id > MAX_ID) {
      throw ApiException.validation('Некорректный идентификатор', 'id');
    }
    return id;
  }
}
