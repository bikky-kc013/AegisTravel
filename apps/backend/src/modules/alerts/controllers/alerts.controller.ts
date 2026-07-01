import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { AlertService } from '../services/alert.service';
import { CreateAlertDto } from '../dto/create-alert.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { ROLES } from '../../../common/constants/roles.constant';
import { User } from '../../users/entities/user.entity';

@Controller({ path: 'alerts', version: '1' })
@UseGuards(JwtAuthGuard, RolesGuard)
export class AlertsController {
  constructor(private readonly alertService: AlertService) {}

  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateAlertDto) {
    return this.alertService.create(user.id, dto).then((alert) => ({
      message: 'Alert created successfully',
      alert,
    }));
  }

  @Get()
  @Roles(ROLES.ADMIN, ROLES.AUTHORITY)
  async findAll(@Query('page') page = 1, @Query('limit') limit = 50) {
    const result = await this.alertService.findAll(+page, +limit);
    return { message: 'Alerts fetched successfully', ...result };
  }

  @Get('active')
  @Roles(ROLES.ADMIN, ROLES.AUTHORITY)
  async findActive() {
    const alerts = await this.alertService.findActive();
    return { message: 'Active alerts fetched', alerts };
  }

  @Get('stats')
  @Roles(ROLES.ADMIN, ROLES.AUTHORITY)
  async getStats() {
    const stats = await this.alertService.getStats();
    return { message: 'Alert stats fetched', data: stats };
  }

  @Get('my')
  async myAlerts(@CurrentUser() user: User) {
    const alerts = await this.alertService.findByUser(user.id);
    return { message: 'Your alerts fetched', alerts };
  }

  @Post(':id/resolve')
  @Roles(ROLES.ADMIN, ROLES.AUTHORITY)
  async resolve(@Param('id') id: string) {
    const alert = await this.alertService.resolve(id);
    return { message: 'Alert resolved successfully', alert };
  }
}
