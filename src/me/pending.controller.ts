import { Controller, Get } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator.js';
import { PendingService } from './pending.service.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { Role } from '../generated/prisma/client.js';

@Roles(Role.USER)
@Controller('me')
export class PendingController {
  constructor(private readonly pending: PendingService) {}

  @Get('pending')
  @ApiDoc('Get pending actions', 'Returns pending actions for the current user.')
  pendingActions(@CurrentUser('id') userId: number) {
    return this.pending.forUser(userId);
  }
}