import { ApiProperty } from '@nestjs/swagger';

export class CreatedDto {
  @ApiProperty({ example: 4 })
  id: number;
}
