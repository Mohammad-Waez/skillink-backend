import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { ApiParam } from '@nestjs/swagger';
import { CategoriesService } from './categories.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { Role } from '../generated/prisma/client.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiDoc('List public categories', 'Returns categories available for users.')
  list() {
    return this.categories.listPublic();
  }

  @Roles(Role.ADMIN)
  @Get('all')
  @ApiDoc('List all categories', 'Returns all categories, including hidden categories.')
  listAll() {
    return this.categories.listAll();
  }

  @Roles(Role.ADMIN)
  @Post()
  @ApiDoc('Create category', 'Creates a category.', { status: 201 })
  create(@Body() dto: CreateCategoryDto) {
    return this.categories.create(dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  @ApiDoc('Update category', 'Updates the supplied category fields.')
  @ApiParam({ name: 'id', type: Number, description: 'Category ID.' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCategoryDto) {
    return this.categories.update(id, dto);
  }
}