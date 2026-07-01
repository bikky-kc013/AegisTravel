import {
  Controller,
  Get,
  Body,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserService } from '../services/user.service';
import { UpdateUserDto } from '../dto/update-user.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { ROLES } from '../../../common/constants/roles.constant';

@Controller({ path: 'users', version: '1' })
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @Roles(ROLES.ADMIN)
  async findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 100,
  ) {
    const result = await this.userService.findAll(+page, +limit);
    return { message: 'Users fetched successfully', ...result };
  }

  @Get('stats')
  @Roles(ROLES.ADMIN)
  async getStats() {
    const stats = await this.userService.getStats();
    return { message: 'Stats fetched successfully', data: stats };
  }

  @Get(':id')
  @Roles(ROLES.ADMIN)
  async findOne(@Param('id') id: string) {
    const user = await this.userService.findById(id);
    return { message: 'User fetched successfully', user };
  }

  @Patch(':id')
  @Roles(ROLES.ADMIN)
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    const user = await this.userService.update(id, dto);
    return { message: 'User updated successfully', user };
  }
}
