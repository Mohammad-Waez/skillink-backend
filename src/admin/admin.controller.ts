import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiParam } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { TasksService } from '../tasks/tasks.service.js';
import { AdminService } from './admin.service.js';
import { ListUsersDto } from './dto/list-users.dto.js';
import { UpdateSettingDto } from './dto/update-setting.dto.js';
import { Role } from '../generated/prisma/client.js';

@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly tasks: TasksService,
  ) {}

  @Get('users')
  @ApiDoc('List users', 'Filters users by role, active state, or case-insensitive search text; supports pagination.', { paginated: true })
  listUsers(@Query() q: ListUsersDto) {
    return this.admin.listUsers(q);
  }

  @HttpCode(200)
  @Post('users/:id/disable')
  @ApiDoc('Disable user', 'Disables the specified user account.')
  @ApiParam({ name: 'id', type: Number, description: 'User ID.' })
  disable(
    @CurrentUser('id') adminId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.admin.disableUser(adminId, id);
  }

  @HttpCode(200)
  @Post('users/:id/enable')
  @ApiDoc('Enable user', 'Enables the specified user account.')
  @ApiParam({ name: 'id', type: Number, description: 'User ID.' })
  enable(@Param('id', ParseIntPipe) id: number) {
    return this.admin.enableUser(id);
  }

  @Get('settings')
  @ApiDoc('List settings', 'Returns configurable platform settings.')
  listSettings() {
    return this.admin.listSettings();
  }

  @Patch('settings/:key')
  @ApiDoc('Update setting', 'Updates the value for the specified setting key.')
  @ApiParam({ name: 'key', type: String, description: 'Setting key.' })
  updateSetting(@Param('key') key: string, @Body() dto: UpdateSettingDto) {
    return this.admin.updateSetting(key, dto.value);
  }

  @Get('stats')
  @ApiDoc('Get platform statistics', 'Returns aggregate platform statistics for administrators.')
  stats() {
    return this.admin.stats();
  }

  @HttpCode(200)
  @Post('tasks/run')
  @ApiDoc('Run scheduled tasks', 'Runs the application scheduled-task routines immediately.')
  runTasks() {
    return this.tasks.runAll();
  }
}