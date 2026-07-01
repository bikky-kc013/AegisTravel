import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  IsOptional,
  IsIn,
  Matches,
} from 'class-validator';

export class CreateUserDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/, {
    message:
      'Password must contain at least 1 uppercase, 1 lowercase, 1 number, and 1 special character',
  })
  password: string;

  @IsString()
  @Matches(/^\+?\d{10,15}$/, { message: 'Phone must be 10-15 digits, optionally starting with +' })
  phone: string;

  @IsOptional()
  @IsString()
  @Matches(/^$|^\+?\d{10,15}$/, { message: 'Emergency contact must be 10-15 digits' })
  emergencyContact?: string;

  @IsOptional()
  @IsIn(['tourist', 'admin', 'authority', 'police', 'tourism_official'])
  role?: string;
}
