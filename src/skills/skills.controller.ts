import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { ApiParam } from '@nestjs/swagger';
import { CreateSkillDto } from './dto/create-skill.dto.js';
import { UpdateSkillDto } from './dto/update-skill.dto.js';
import { SkillsService } from './skills.service.js';
import { Role } from '../generated/prisma/client.js';

@Roles(Role.USER)
@Controller('skills')
export class SkillsController {
  constructor(private readonly skills: SkillsService) {}

  @Get('me')
  @ApiDoc('List my skills', 'Returns the current user skills.')
  listMine(@CurrentUser('id') userId: number) {
    return this.skills.listMine(userId);
  }

  @Post()
  @ApiDoc('Create skill', 'Adds an offered or wanted skill to the current user profile.', { status: 201 })
  create(@CurrentUser('id') userId: number, @Body() dto: CreateSkillDto) {
    return this.skills.create(userId, dto);
  }

  @Patch(':id')
  @ApiDoc('Update skill', 'Updates the category or description for a skill owned by the current user.')
  @ApiParam({ name: 'id', type: Number, description: 'Skill ID.' })
  update(
    @CurrentUser('id') userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSkillDto,
  ) {
    return this.skills.update(userId, id, dto);
  }

  @Delete(':id')
  @ApiDoc('Delete skill', 'Removes a skill owned by the current user.')
  @ApiParam({ name: 'id', type: Number, description: 'Skill ID.' })
  remove(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.skills.remove(userId, id);
  }
}