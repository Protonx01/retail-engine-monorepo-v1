import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdatePriceIncrementRuleDto {
  @IsString()
  @IsOptional()
  @MaxLength(150)
  name?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  incrementType?: string;

  @IsOptional()
  @Type(() => Number)
  incrementValue?: number;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  cronExpression?: string;

  @IsOptional()
  @Type(() => Number)
  maxPriceCap?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
