import { IsNotEmpty } from 'class-validator';

export class UpdatePfpDto {
    @IsNotEmpty()
    pfp: Buffer;
}