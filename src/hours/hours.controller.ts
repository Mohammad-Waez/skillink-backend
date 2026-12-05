import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { HoursService } from './hours.service.js';
import { Role } from '../generated/prisma/client.js';

@Roles(Role.USER)
@Controller('hours')
export class HoursController {
  constructor(private readonly hours: HoursService) {}

  @Get('me')
  @ApiDoc('Get my hours balance', 'Returns total, reserved, and available hours.')
  summary(@CurrentUser('id') userId: number) {
    return this.hours.summary(userId);
  }

  @Get('transactions')
  @ApiDoc('List hour transactions', 'Lists the current user hour transactions; supports pagination.', { paginated: true })
  transactions(@CurrentUser('id') userId: number, @Query() q: PaginationDto) {
    return this.hours.transactions(userId, q.page, q.limit);
  }
}