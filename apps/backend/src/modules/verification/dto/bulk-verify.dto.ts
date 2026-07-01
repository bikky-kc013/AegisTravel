import { IsArray, ArrayMinSize, ArrayMaxSize, IsString } from 'class-validator';

export class BulkVerifyDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsString({ each: true })
  digitalIds: string[];
}
