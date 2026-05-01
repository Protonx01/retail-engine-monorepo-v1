import { IsDecimal, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePriceDto {
  @IsNotEmpty()
  skuVariantId!: bigint;

  @IsOptional()
  locationId?: bigint;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  channel!: string;

  @IsString()
  @IsNotEmpty()
  price!: string;

  @IsOptional()
  @Type(() => Number)
  marginPct?: number;

  @IsInt()
  @IsOptional()
  @Type(() => Number)
  minQuantity?: number;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  changeReason?: string;
}
