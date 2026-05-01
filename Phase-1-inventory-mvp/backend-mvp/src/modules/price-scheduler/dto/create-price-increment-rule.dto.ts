import { IsBoolean, IsDecimal, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePriceIncrementRuleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsOptional()
  skuVariantId?: bigint;

  @IsOptional()
  categoryId?: bigint;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  channel!: string;

  /** 'PERCENTAGE' or 'FIXED' */
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  incrementType!: string;

  @IsNotEmpty()
  @Type(() => Number)
  incrementValue!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  cronExpression!: string;

  @IsOptional()
  @Type(() => Number)
  maxPriceCap?: number;
}
