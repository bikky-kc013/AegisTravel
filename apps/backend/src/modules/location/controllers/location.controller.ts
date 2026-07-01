import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { LocationService } from '../services/location.service';
import { UpdateLocationDto } from '../dto/update-location.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { User } from '../../users/entities/user.entity';

@Controller({ path: 'location', version: '1' })
@UseGuards(JwtAuthGuard)
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  @Post('update')
  async update(
    @CurrentUser() user: User,
    @Body() dto: UpdateLocationDto,
  ) {
    await this.locationService.updateLocation(user.id, dto.latitude, dto.longitude);
    return { message: 'Location updated successfully' };
  }
}
