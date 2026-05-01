import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNotEmpty()
  categoryId!: bigint;

  @IsOptional()
  taxRuleId?: bigint;

  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  baseCost!: number;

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
