import {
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
import { CompaniesService } from './companies.service.js';
import { ListCompaniesDto } from './dto/list-companies.dto.js';
import { Role } from '../generated/prisma/client.js';

@Roles(Role.ADMIN)
@Controller('admin/companies')
export class AdminCompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Get()
  @ApiDoc('List companies', 'Filters companies by approval status and supports pagination.', { paginated: true })
  list(@Query() q: ListCompaniesDto) {
    return this.companies.listAll(q);
  }

  @HttpCode(200)
  @Post(':id/approve')
  @ApiDoc('Approve company', 'Approves the specified company registration.')
  @ApiParam({ name: 'id', type: Number, description: 'Company ID.' })
  approve(@Param('id', ParseIntPipe) id: number) {
    return this.companies.approve(id);
  }

  @HttpCode(200)
  @Post(':id/reject')
  @ApiDoc('Reject company', 'Rejects the specified company registration.')
  @ApiParam({ name: 'id', type: Number, description: 'Company ID.' })
  reject(@Param('id', ParseIntPipe) id: number) {
    return this.companies.reject(id);
  }
}