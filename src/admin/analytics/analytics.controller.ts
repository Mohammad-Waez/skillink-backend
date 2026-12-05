import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiDoc } from '../../common/swagger/api-docs.js';
import { AnalyticsService } from './analytics.service.js';
import { TimeseriesQueryDto } from './dto/timeseries-query.dto.js';
import { Role } from '../../generated/prisma/client.js';

@Roles(Role.ADMIN)
@Controller('admin/analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('overview')
  @ApiDoc('Get analytics overview', 'Returns the top-level platform analytics summary.')
  overview() {
    return this.analytics.overview();
  }

  @Get('timeseries')
  @ApiDoc('Get analytics time series', 'Returns daily analytics for the requested period; days must be between 7 and 90.')
  timeseries(@Query() q: TimeseriesQueryDto) {
    return this.analytics.timeseries(q.days);
  }

  @Get('categories')
  @ApiDoc('Get category analytics', 'Returns analytics grouped by category.')
  categories() {
    return this.analytics.categories();
  }

  @Get('distributions')
  @ApiDoc('Get analytics distributions', 'Returns platform analytics distributions.')
  distributions() {
    return this.analytics.distributions();
  }
}