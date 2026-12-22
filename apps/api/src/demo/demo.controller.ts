import { Controller, HttpCode, Post } from '@nestjs/common';
import { ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { WriteEndpoint } from '../common/write-endpoint.decorator.js';
import { DemoService } from './demo.service.js';

@ApiTags('Демо')
@Controller('demo')
export class DemoController {
  constructor(private readonly demo: DemoService) {}

  @Post('reset')
  @HttpCode(204)
  @WriteEndpoint()
  @ApiOperation({ summary: 'Удалить все операции и вернуть исходные данные' })
  @ApiNoContentResponse()
  reset(): Promise<void> {
    return this.demo.reset();
  }
}
