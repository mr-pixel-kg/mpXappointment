import {
    IsEnum,
    IsOptional,
    IsString,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

import { FormFieldType } from './enums/form-field-type.enum';

import { TextSettingsDto } from './settings/text-settings.dto';
import { EmailSettingsDto } from './settings/email-settings.dto';
import { NumberSettingsDto } from './settings/number-settings.dto';
import { PasswordSettingsDto } from './settings/password-settings.dto';
import { TextAreaSettingsDto } from './settings/textarea-settings.dto';
import { SelectSettingsDto } from './settings/select-settings.dto';
import { RadioSettingsDto } from './settings/radio-settings.dto';
import { CheckboxSettingsDto } from './settings/checkbox-settings.dto';
import { DateSettingsDto } from './settings/date-settings.dto';

import { TextValidationRulesDto } from './validations/text-validation.dto';
import { EmailValidationRulesDto } from './validations/email-validation.dto';
import { NumberValidationRulesDto } from './validations/number-validation.dto';
import { PasswordValidationRulesDto } from './validations/password-validation.dto';
import { TextAreaValidationRulesDto } from './validations/textarea-validation.dto';
import { SelectValidationRulesDto } from './validations/select-validation.dto';
import { RadioValidationRulesDto } from './validations/radio-validation.dto';
import { CheckboxValidationRulesDto } from './validations/checkbox-validation.dto';
import { DateValidationRulesDto } from './validations/date-validation.dto';

export type AllSettingsDto = 
    | TextSettingsDto 
    | EmailSettingsDto 
    | NumberSettingsDto 
    | PasswordSettingsDto 
    | TextAreaSettingsDto 
    | SelectSettingsDto 
    | RadioSettingsDto 
    | CheckboxSettingsDto 
    | DateSettingsDto;

export type AllValidationDto = 
    | TextValidationRulesDto 
    | EmailValidationRulesDto 
    | NumberValidationRulesDto 
    | PasswordValidationRulesDto 
    | TextAreaValidationRulesDto 
    | SelectValidationRulesDto 
    | RadioValidationRulesDto 
    | CheckboxValidationRulesDto 
    | DateValidationRulesDto;

export const SettingsTypeMap: Record<FormFieldType, new () => unknown> = {
    [FormFieldType.TEXT]: TextSettingsDto,
    [FormFieldType.EMAIL]: EmailSettingsDto,
    [FormFieldType.NUMBER]: NumberSettingsDto,
    [FormFieldType.PASSWORD]: PasswordSettingsDto,
    [FormFieldType.TEXTAREA]: TextAreaSettingsDto,
    [FormFieldType.SELECT]: SelectSettingsDto,
    [FormFieldType.RADIO]: RadioSettingsDto,
    [FormFieldType.CHECKBOX]: CheckboxSettingsDto,
    [FormFieldType.DATE]: DateSettingsDto,
};

export const ValidationTypeMap: Record<FormFieldType, new () => unknown> = {
    [FormFieldType.TEXT]: TextValidationRulesDto,
    [FormFieldType.EMAIL]: EmailValidationRulesDto,
    [FormFieldType.NUMBER]: NumberValidationRulesDto,
    [FormFieldType.PASSWORD]: PasswordValidationRulesDto,
    [FormFieldType.TEXTAREA]: TextAreaValidationRulesDto,
    [FormFieldType.SELECT]: SelectValidationRulesDto,
    [FormFieldType.RADIO]: RadioValidationRulesDto,
    [FormFieldType.CHECKBOX]: CheckboxValidationRulesDto,
    [FormFieldType.DATE]: DateValidationRulesDto,
};

function resolveSettingsType(options: any) {
    const object = options?.object as FormFieldDto;
    return SettingsTypeMap[object?.type] || TextSettingsDto;
}

function resolveValidationType(options: any) {
    const object = options?.object as FormFieldDto;
    return ValidationTypeMap[object?.type] || TextValidationRulesDto;
}

export class FormFieldDto {
    @ApiProperty({
        description: 'Unique field name within the form step',
        example: 'firstName'
    })
    @IsString()
    name: string;

    @ApiProperty({
        description: 'Display label for the field',
        example: 'First Name',
        required: false
    })
    @IsOptional()
    @IsString()
    label?: string;

    @ApiProperty({
        description: 'Help text or description for the field',
        example: 'Enter your first name as it appears on official documents',
        required: false
    })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({
        description: 'Type of form field',
        enum: FormFieldType,
        example: FormFieldType.TEXT
    })
    @IsEnum(FormFieldType)
    type: FormFieldType;

    @ApiProperty({
        description: 'Field-specific settings (e.g., placeholder, options)',
        required: false
    })
    @IsOptional()
    @ValidateNested()
    @Type(resolveSettingsType)
    settings?: AllSettingsDto;

    @ApiProperty({
        description: 'Validation rules for the field',
        required: false
    })
    @IsOptional()
    @ValidateNested()
    @Type(resolveValidationType)
    validation?: AllValidationDto;
}