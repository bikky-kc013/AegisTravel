import { IsNumber, IsBoolean, IsOptional, Min, Max } from 'class-validator';

export class UpdateMeshConfigDto {
  @IsOptional()
  @IsNumber()
  @Min(5000)
  @Max(300000)
  syncInterval?: number;

  @IsOptional()
  @IsNumber()
  @Min(5000)
  @Max(120000)
  scanInterval?: number;

  @IsOptional()
  @IsNumber()
  @Min(60000)
  @Max(1800000)
  locationSyncInterval?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(20)
  ttl?: number;

  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(30)
  maxHopCount?: number;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
