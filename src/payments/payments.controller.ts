import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { BuyHoursDto } from './dto/buy-hours.dto.js';
import { ListPaymentsDto } from './dto/list-payments.dto.js';
import { PaymentsService } from './payments.service.js';
import { Role } from '../generated/prisma/client.js';

const PAY_LIMIT = { default: { limit: 10, ttl: 60_000 } };

@Roles(Role.USER)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get('prices')
  @ApiDoc('Get prices', 'Returns current premium subscription and hour prices.')
  prices() {
    return this.payments.prices();
  }

  @Throttle(PAY_LIMIT)
  @HttpCode(200)
  @Post('premium')
  @ApiDoc('Buy premium', 'Purchases or extends the premium subscription.')
  premium(@CurrentUser('id') userId: number) {
    return this.payments.buyPremium(userId);
  }

  @Throttle(PAY_LIMIT)
  @HttpCode(200)
  @Post('hours')
  @ApiDoc('Buy hours', 'Purchases whole hours and returns the payment and updated hour balance.')
  hours(@CurrentUser('id') userId: number, @Body() dto: BuyHoursDto) {
    return this.payments.buyHours(userId, dto);
  }

  @Get('me')
  @ApiDoc('List my payments', 'Lists the current user payments, optionally filtered by payment type; supports pagination.', { paginated: true })
  mine(@CurrentUser('id') userId: number, @Query() q: ListPaymentsDto) {
    return this.payments.listMine(userId, q);
  }
}