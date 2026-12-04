import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { AnalyticsService } from './analytics.service.js';
import { TimeseriesQueryDto } from './dto/timeseries-query.dto.js';

@Roles('ADMIN')
@Controller('admin/analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('overview')
  overview() {
    return this.analytics.overview();
  }

  @Get('timeseries')
  timeseries(@Query() q: TimeseriesQueryDto) {
    return this.analytics.timeseries(q.days);
  }

  @Get('categories')
  categories() {
    return this.analytics.categories();
  }

  @Get('distributions')
  distributions() {
    return this.analytics.distributions();
  }
}