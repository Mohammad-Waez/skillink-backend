import { Controller, Get } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator.js';
import { PendingService } from './pending.service.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@Roles('USER')
@Controller('me')
export class PendingController {
  constructor(private readonly pending: PendingService) {}

  @Get('pending')
  pendingActions(@CurrentUser('id') userId: number) {
    return this.pending.forUser(userId);
  }
}