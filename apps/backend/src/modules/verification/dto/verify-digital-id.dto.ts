import { IsString, MinLength } from 'class-validator';

export class VerifyDigitalIdDto {
  @IsString()
  digitalId: string;
}
