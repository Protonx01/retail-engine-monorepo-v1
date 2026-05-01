import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  @MaxLength(100)
  name?: string;

  @IsEmail()
  @IsOptional()
  @MaxLength(150)
  email?: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  password?: string;

  @IsOptional()
  roleId?: bigint;

  @IsOptional()
  locationId?: bigint;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
