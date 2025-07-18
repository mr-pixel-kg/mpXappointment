import {
    IsEnum,
    IsOptional,
    IsString,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

import { FormFieldType } from './enums/form-field-type.enum';
import { TextSettingsDto } from './settings/text-settings.dto';
import { DateSettingsDto } from './settings/date-settings.dto';
import { TextValidationRulesDto } from './validations/text-validation.dto';
import { DateValidationRulesDto } from './validations/date-validation.dto';

import { TextAreaValidationRulesDto } from './validations/textarea-validation.dto';
import { EmailValidationRulesDto } from './validations/email-validation.dto';
import { NumberValidationRulesDto } from './validations/number-validation.dto';
import { PasswordValidationRulesDto } from './validations/password-validation.dto';
import { SelectValidationRulesDto } from './validations/select-validation.dto';
import { RadioValidationRulesDto } from './validations/radio-validation.dto';
import { CheckboxValidationRulesDto } from './validations/checkbox-validation.dto';

export type AllSettingsDto = TextSettingsDto | DateSettingsDto | EmailSettingsDto | NumberSettingsDto | PasswordSettingsDto | TextAreaSettingsDto | SelectSettingsDto | RadioSettingsDto | CheckboxSettingsDto;
export type AllValidationDto = TextValidationRulesDto | EmailValidationRulesDto | NumberValidationRulesDto | PasswordValidationRulesDto | TextAreaValidationRulesDto | SelectValidationRulesDto | RadioValidationRulesDto | CheckboxValidationRulesDto | DateValidationRulesDto;

import { TextAreaSettingsDto } from './settings/textarea-settings.dto';
import { PasswordSettingsDto } from './settings/password-settings.dto';
import { NumberSettingsDto } from './settings/number-settings.dto';
import { SelectSettingsDto } from './settings/select-settings.dto';
import { RadioSettingsDto } from './settings/radio-settings.dto';
import { CheckboxSettingsDto } from './settings/checkbox-settings.dto';
import {EmailSettingsDto} from "./settings/email-settings.dto";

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
    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    label?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsEnum(FormFieldType)
    type: FormFieldType;

    @IsOptional()
    @ValidateNested()
    @Type(resolveSettingsType)
    settings?: AllSettingsDto;

    @IsOptional()
    @ValidateNested()
    @Type(resolveValidationType)
    validation?: AllValidationDto;
}