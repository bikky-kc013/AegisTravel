import { Module } from '@nestjs/common';
import { MeshController } from './controllers/mesh.controller';
import { MeshService } from './services/mesh.service';

@Module({
  controllers: [MeshController],
  providers: [MeshService],
  exports: [MeshService],
})
export class MeshModule {}
