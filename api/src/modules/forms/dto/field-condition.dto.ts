import {
  IsString,
  IsEnum,
  IsOptional,
  IsArray,
  ValidateNested,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum ComparisonOperator {
  EQUALS = 'equals',
  NOT_EQUALS = 'notEquals',
  IS_EMPTY = 'isEmpty',
  IS_NOT_EMPTY = 'isNotEmpty',
  IN = 'in',
  NOT_IN = 'notIn',
}

export enum LogicalOperator {
  AND = 'AND',
  OR = 'OR',
}

export class ConditionRuleDto {
  @ApiProperty({
    description: 'Name of the field to check',
    example: 'is_business',
  })
  @IsString()
  @IsNotEmpty()
  sourceField: string;

  @ApiProperty({
    description:
      'Step name where the source field is located (optional, defaults to current step)',
    example: 'contact_info',
    required: false,
  })
  @IsOptional()
  @IsString()
  sourceStep?: string;

  @ApiProperty({
    description: 'Comparison operator to use',
    enum: ComparisonOperator,
    example: ComparisonOperator.EQUALS,
  })
  @IsEnum(ComparisonOperator)
  operator: ComparisonOperator;

  @ApiProperty({
    description:
      'Value to compare against (not required for isEmpty/isNotEmpty operators)',
    example: true,
    required: false,
  })
  @IsOptional()
  value?: any;
}

export class ConditionGroupDto {
  @ApiProperty({
    description:
      'How to combine the rules (AND requires all rules to be true, OR requires at least one)',
    enum: LogicalOperator,
    example: LogicalOperator.AND,
  })
  @IsEnum(LogicalOperator)
  operator: LogicalOperator;

  @ApiProperty({
    description: 'Array of condition rules to evaluate',
    type: () => [ConditionRuleDto],
    example: [
      {
        sourceField: 'is_business',
        operator: 'equals',
        value: true,
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConditionRuleDto)
  rules: ConditionRuleDto[];
}

export class FieldConditionsDto {
  @ApiProperty({
    description: 'Conditions that control field visibility',
    type: () => [ConditionGroupDto],
    required: false,
    example: [
      {
        operator: 'AND',
        rules: [
          {
            sourceField: 'is_business',
            operator: 'equals',
            value: true,
          },
        ],
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConditionGroupDto)
  visibility?: ConditionGroupDto[];

  @ApiProperty({
    description: 'Conditions that control whether the field is required',
    type: () => [ConditionGroupDto],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConditionGroupDto)
  required?: ConditionGroupDto[];

  @ApiProperty({
    description: 'Conditions that control whether the field is disabled',
    type: () => [ConditionGroupDto],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConditionGroupDto)
  disabled?: ConditionGroupDto[];
}
