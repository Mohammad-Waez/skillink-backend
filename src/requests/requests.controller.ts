import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { ApiParam } from '@nestjs/swagger';
import { CreateRequestDto } from './dto/create-request.dto.js';
import { ListRequestsDto } from './dto/list-requests.dto.js';
import { MakeOfferDto } from './dto/make-offer.dto.js';
import { RequestsService } from './requests.service.js';
import { Role } from '../generated/prisma/client.js';

@Roles(Role.USER)
@Controller('requests')
export class RequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Post()
  @ApiDoc('Create request', 'Creates a request for an active offered skill.', { status: 201 })
  create(@CurrentUser('id') userId: number, @Body() dto: CreateRequestDto) {
    return this.requests.create(userId, dto);
  }

  @Get('sent')
  @ApiDoc('List sent requests', 'Lists requests created by the current user, optionally filtered by status; supports pagination.', { paginated: true })
  sent(@CurrentUser('id') userId: number, @Query() q: ListRequestsDto) {
    return this.requests.listSent(userId, q);
  }

  @Get('received')
  @ApiDoc('List received requests', 'Lists requests received by the current user, optionally filtered by status; supports pagination.', { paginated: true })
  received(@CurrentUser('id') userId: number, @Query() q: ListRequestsDto) {
    return this.requests.listReceived(userId, q);
  }

  @Get(':id')
  @ApiDoc('Get request', 'Returns a request visible to the current user.')
  @ApiParam({ name: 'id', type: Number, description: 'Request ID.' })
  findOne(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.requests.findOne(userId, id);
  }

  // المقدم
  @HttpCode(200)
  @Post(':id/offer')
  @ApiDoc('Make an offer', 'Creates a service or lesson offer for a received request.')
  @ApiParam({ name: 'id', type: Number, description: 'Request ID.' })
  offer(
    @CurrentUser('id') userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: MakeOfferDto,
  ) {
    return this.requests.offer(userId, id, dto);
  }

  @HttpCode(200)
  @Post(':id/reject')
  @ApiDoc('Reject request', 'Rejects a received request.')
  @ApiParam({ name: 'id', type: Number, description: 'Request ID.' })
  reject(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.requests.rejectRequest(userId, id);
  }

  // الطالب
  @HttpCode(200)
  @Post(':id/cancel')
  @ApiDoc('Cancel request', 'Cancels a request created by the current user before it is accepted.')
  @ApiParam({ name: 'id', type: Number, description: 'Request ID.' })
  cancel(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.requests.cancel(userId, id);
  }

  @HttpCode(200)
  @Post(':id/decline-offer')
  @ApiDoc('Decline offer', 'Declines an offer received for the request.')
  @ApiParam({ name: 'id', type: Number, description: 'Request ID.' })
  declineOffer(
    @CurrentUser('id') userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.requests.declineOffer(userId, id);
  }
}