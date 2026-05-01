import { IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdatePriceDto {
  @IsString()
  @IsOptional()
  price?: string;

  @IsOptional()
  @Type(() => Number)
  marginPct?: number;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  changeReason?: string;
}
