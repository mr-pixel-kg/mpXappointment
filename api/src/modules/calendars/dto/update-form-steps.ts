import {
    IsArray,
    IsBoolean,
    IsEnum,
    IsNumber,
    IsObject,
    IsOptional,
    IsString,
    ValidateIf,
    ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';

export enum FormFieldType {
    TEXT = 'text',
    EMAIL = 'email',
    NUMBER = 'number',
    PASSWORD = 'password',
    TEXTAREA = 'textarea',
    SELECT = 'select',
    RADIO = 'radio',
    CHECKBOX = 'checkbox',
    DATE = 'date',
}

export class FieldValidationRules {
    @IsOptional()
    @IsBoolean()
    required?: boolean;

    @IsOptional()
    @IsNumber()
    minLength?: number;

    @IsOptional()
    @IsNumber()
    maxLength?: number;

    @IsOptional()
    @IsString()
    pattern?: string;
}
class OptionDto {
    @IsString()
    label: string;

    @IsString()
    value: string;
}

class FieldSettings {
    @IsOptional()
    @IsString()
    placeholder?: string;

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => OptionDto)
    options?: OptionDto[];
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
    @Type(() => FieldSettings)
    settings?: FieldSettings;

    @IsOptional()
    @ValidateNested()
    @Type(() => FieldValidationRules)
    validation?: FieldValidationRules;
}

export class FormStepDto {
    @IsString()
    stepName: string;

    @IsOptional()
    @IsString()
    title?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => FormFieldDto)
    fields: FormFieldDto[];
}



export class UpdateFormSchemaDto {
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => FormStepDto)
    @IsOptional()
    formSteps?: FormStepDto[];
}