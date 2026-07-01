import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { ROLES } from '../../../common/constants/roles.constant';
import { MeshService } from '../services/mesh.service';
import { UpdateMeshConfigDto } from '../dto/update-mesh-config.dto';

@Controller({ path: 'mesh', version: '1' })
@UseGuards(JwtAuthGuard, RolesGuard)
export class MeshController {
  constructor(private readonly meshService: MeshService) {}

  @Get('config')
  @Roles(ROLES.ADMIN)
  getConfig() {
    return this.meshService.getConfig();
  }

  @Patch('config')
  @Roles(ROLES.ADMIN)
  updateConfig(@Body() dto: UpdateMeshConfigDto) {
    return this.meshService.updateConfig(dto);
  }
}
