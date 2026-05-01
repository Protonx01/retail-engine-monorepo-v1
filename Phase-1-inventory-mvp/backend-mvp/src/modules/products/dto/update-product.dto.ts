import { IsBoolean, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateProductDto {
  @IsString()
  @IsOptional()
  @MaxLength(200)
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsOptional()
  categoryId?: bigint;

  @IsOptional()
  taxRuleId?: bigint;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  baseCost?: number;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  hsnCode?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  imageUrl?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
