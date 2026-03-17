import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

import { TagScope } from '../enums/tag-scope.enum';

export class UpdateTagItemDto {
  @ApiPropertyOptional({ description: 'Existing tag ID (omit for new tags)' })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty({ example: 'Marketing' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  @Transform(({ value }: { value: string }) => value?.trim())
  name: string;

  @ApiPropertyOptional({ example: 'Tags related to marketing campaigns' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }: { value: string }) => value?.trim())
  description?: string | null;

  @ApiPropertyOptional({ example: '#FF5733' })
  @IsOptional()
  @Matches(/^#[0-9A-Fa-f]{6}$/)
  color?: string | null;

  @ApiPropertyOptional({
    enum: TagScope,
    nullable: true,
    description: 'null = all types, calendar = calendars only, form = forms only',
  })
  @IsOptional()
  @IsEnum(TagScope)
  scope?: TagScope | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  isGroup?: boolean;
}

export class UpdateTagsDto {
  @ApiProperty({
    type: [UpdateTagItemDto],
    description: 'Complete ordered list of tags. Array index = display order.',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateTagItemDto)
  tags: UpdateTagItemDto[];
}
