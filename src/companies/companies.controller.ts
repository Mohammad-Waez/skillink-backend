import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { ApiParam } from '@nestjs/swagger';
import { CompaniesService } from './companies.service.js';
import { AddEmployeeDto } from './dto/add-employee.dto.js';
import { Role } from '../generated/prisma/client.js';

@Roles(Role.COMPANY)
@Controller('companies/me')
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Get()
  @ApiDoc('Get my company', 'Returns company details for the authenticated company owner.')
  getMine(@CurrentUser('id') ownerId: number) {
    return this.companies.getMine(ownerId);
  }

  @HttpCode(200)
  @Post('package/pay')
  @ApiDoc('Pay company package', 'Records payment for the company package.')
  pay(@CurrentUser('id') ownerId: number) {
    return this.companies.payPackage(ownerId);
  }

  @Post('employees')
  @ApiDoc('Add company employee', 'Adds an existing user by email to the company.', { status: 201 })
  addEmployee(@CurrentUser('id') ownerId: number, @Body() dto: AddEmployeeDto) {
    return this.companies.addEmployee(ownerId, dto.email);
  }

  @Delete('employees/:userId')
  @ApiDoc('Remove company employee', 'Removes the specified user from the company.')
  @ApiParam({ name: 'userId', type: Number, description: 'Employee user ID.' })
  removeEmployee(
    @CurrentUser('id') ownerId: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.companies.removeEmployee(ownerId, userId);
  }
}