import { Module } from '@nestjs/common';
import { PendingController } from './pending.controller.js';
import { PendingService } from './pending.service.js';

@Module({
  controllers: [PendingController],
  providers: [PendingService],
})
export class PendingModule {}