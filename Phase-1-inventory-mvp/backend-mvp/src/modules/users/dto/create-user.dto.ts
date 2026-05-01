import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsEmail()
  @IsNotEmpty()
  @MaxLength(150)
  email!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  password!: string;

  @IsNotEmpty()
  roleId!: bigint;

  @IsOptional()
  locationId?: bigint;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
