import { IsString, IsOptional, IsIn, IsNumber, Min, Max, MinLength } from 'class-validator';

export class CreateAlertDto {
  @IsOptional()
  @IsIn([
    'panic',
    'medical',
    'accident',
    'theft',
    'harassment',
    'lost',
    'natural_disaster',
    'fire',
    'violence',
    'suspicious_activity',
    'transport',
    'other',
  ])
  type?: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @IsOptional()
  @IsString()
  @MinLength(1)
  message?: string;
}
