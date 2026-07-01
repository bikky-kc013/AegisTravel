import { Injectable, Logger } from '@nestjs/common';
import { UpdateMeshConfigDto } from '../dto/update-mesh-config.dto';

export interface MeshConfig {
  syncInterval: number;
  scanInterval: number;
  locationSyncInterval: number;
  ttl: number;
  maxHopCount: number;
  enabled: boolean;
}

@Injectable()
export class MeshService {
  private readonly logger = new Logger(MeshService.name);

  private config: MeshConfig = {
    syncInterval: 30000,
    scanInterval: 15000,
    locationSyncInterval: 300000,
    ttl: 10,
    maxHopCount: 20,
    enabled: true,
  };

  getConfig(): MeshConfig {
    return { ...this.config };
  }

  updateConfig(dto: UpdateMeshConfigDto): MeshConfig {
    if (dto.syncInterval !== undefined) this.config.syncInterval = dto.syncInterval;
    if (dto.scanInterval !== undefined) this.config.scanInterval = dto.scanInterval;
    if (dto.locationSyncInterval !== undefined) this.config.locationSyncInterval = dto.locationSyncInterval;
    if (dto.ttl !== undefined) this.config.ttl = dto.ttl;
    if (dto.maxHopCount !== undefined) this.config.maxHopCount = dto.maxHopCount;
    if (dto.enabled !== undefined) this.config.enabled = dto.enabled;

    this.logger.log('Mesh config updated', this.config);
    return { ...this.config };
  }
}
