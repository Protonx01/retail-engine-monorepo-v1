import { IsBoolean, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateSkuVariantDto {
  @IsString()
  @IsOptional()
  @MaxLength(100)
  skuCode?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  variantName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  unitType?: string;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  unitsPerPack?: number;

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
