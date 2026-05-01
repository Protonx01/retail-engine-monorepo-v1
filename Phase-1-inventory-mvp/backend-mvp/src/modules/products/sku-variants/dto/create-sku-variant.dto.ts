import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateSkuVariantDto {
  @IsNotEmpty()
  productId!: bigint;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  skuCode!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  variantName!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  unitType!: string;

  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  unitsPerPack!: number;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  barcode?: string;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  weightGrams?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
