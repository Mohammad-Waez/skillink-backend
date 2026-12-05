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
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { ApiParam } from '@nestjs/swagger';
import { DisputesService } from './disputes.service.js';
import { DecideDisputeDto } from './dto/decide-dispute.dto.js';
import { ListDisputesDto } from './dto/list-disputes.dto.js';
import { Role } from '../generated/prisma/client.js';

@Roles(Role.ADMIN)
@Controller('admin/disputes')
export class AdminDisputesController {
  constructor(private readonly disputes: DisputesService) {}

  @Get()
  @ApiDoc('List disputes', 'Filters disputes by status and supports pagination.', { paginated: true })
  list(@Query() q: ListDisputesDto) {
    return this.disputes.listAll(q);
  }

  @HttpCode(200)
  @Post(':id/decide')
  @ApiDoc('Decide dispute', 'Records the administrator decision and, for SPLIT, the provider share of the hours.')
  @ApiParam({ name: 'id', type: Number, description: 'Dispute ID.' })
  decide(@Param('id', ParseIntPipe) id: number, @Body() dto: DecideDisputeDto) {
    return this.disputes.decide(id, dto);
  }
}