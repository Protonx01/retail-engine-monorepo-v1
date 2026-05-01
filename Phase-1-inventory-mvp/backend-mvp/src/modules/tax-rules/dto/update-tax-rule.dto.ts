import { IsBoolean, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateTaxRuleDto {
  @IsString()
  @IsOptional()
  @MaxLength(100)
  name?: string;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  cgstRate?: number;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  sgstRate?: number;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  igstRate?: number;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  cessRate?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
