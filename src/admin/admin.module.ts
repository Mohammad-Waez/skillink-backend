import { Module } from '@nestjs/common';
import { TasksModule } from '../tasks/tasks.module.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';
import { AnalyticsController } from './analytics/analytics.controller.js';
import { AnalyticsService } from './analytics/analytics.service.js';

@Module({
  imports: [TasksModule],
  controllers: [AdminController, AnalyticsController],
  providers: [AdminService, AnalyticsService],
})
export class AdminModule {}