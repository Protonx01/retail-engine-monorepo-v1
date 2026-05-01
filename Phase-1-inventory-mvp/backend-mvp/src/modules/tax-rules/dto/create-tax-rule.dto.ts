import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateTaxRuleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  cgstRate!: number;

  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  sgstRate!: number;

  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  igstRate!: number;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  cessRate?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
