import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { MatchQueryDto } from './dto/match-query.dto.js';
import { SearchQueryDto } from './dto/search-query.dto.js';
import { MatchingService } from './matching.service.js';
import { Role } from '../generated/prisma/client.js';

@Roles(Role.USER)
@Controller('matching')
export class MatchingController {
  constructor(private readonly matching: MatchingService) {}

  @Get('suggestions')
  @ApiDoc('Get match suggestions', 'Finds users offering skills in categories the current user wants, optionally filtered by session type; supports pagination.', { paginated: true })
  suggestions(@CurrentUser('id') userId: number, @Query() q: MatchQueryDto) {
    return this.matching.suggestions(userId, q);
  }

  @Get('search')
  @ApiDoc('Search skill providers', 'Searches offered skills by categoryId, Arabic-normalized text q, or both. At least one is required; supports session type and pagination.', { paginated: true })
  search(@CurrentUser('id') userId: number, @Query() q: SearchQueryDto) {
    return this.matching.search(userId, q);
  }
}