import { IsArray, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { FormStepDto } from './form/step.dto';

export class UpdateFormSchemaDto {
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => FormStepDto)
    formSteps?: FormStepDto[];
}