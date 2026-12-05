import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { ApiParam } from '@nestjs/swagger';
import { CreateRatingDto } from './dto/create-rating.dto.js';
import { ListRatingsDto } from './dto/list-ratings.dto.js';
import { RatingsService } from './ratings.service.js';
import { Role } from '../generated/prisma/client.js';

@Roles(Role.USER)
@Controller('ratings')
export class RatingsController {
  constructor(private readonly ratings: RatingsService) {}

  @Post()
  @ApiDoc('Create rating', 'Rates an agreement participant with 1–5 stars and an optional comment.', { status: 201 })
  create(@CurrentUser('id') userId: number, @Body() dto: CreateRatingDto) {
    return this.ratings.create(userId, dto);
  }

  @Get('agreement/:agreementId')
  @ApiDoc('Get agreement rating', 'Returns the rating associated with an agreement.')
  @ApiParam({ name: 'agreementId', type: Number, description: 'Agreement ID.' })
  forAgreement(
    @CurrentUser('id') userId: number,
    @Param('agreementId', ParseIntPipe) agreementId: number,
  ) {
    return this.ratings.forAgreement(userId, agreementId);
  }

  @Get('user/:userId')
  @ApiDoc('List user ratings', 'Lists ratings for a user with pagination.')
  @ApiParam({ name: 'userId', type: Number, description: 'Rated user ID.' })
  forUser(
    @Param('userId', ParseIntPipe) userId: number,
    @Query() q: ListRatingsDto,
  ) {
    return this.ratings.listForUser(userId, q);
  }
}