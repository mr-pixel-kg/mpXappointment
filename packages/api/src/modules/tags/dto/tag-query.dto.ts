import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

import { TagScope } from '../enums/tag-scope.enum';

export class TagQueryDto {
  @ApiPropertyOptional({
    enum: TagScope,
    description: 'Filter by scope. Omit to return all tags.',
  })
  @IsOptional()
  @IsEnum(TagScope)
  scope?: TagScope;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  isGroup?: boolean;

  @ApiPropertyOptional({ description: 'Search by name' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
