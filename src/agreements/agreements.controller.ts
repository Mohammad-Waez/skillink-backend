import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthUser } from '../common/types/auth-user.js';
import { AgreementsService } from './agreements.service.js';
import { deliveryMulterOptions } from './delivery.upload.js';
import { CreateAgreementDto } from './dto/create-agreement.dto.js';
import { DeliverDto } from './dto/deliver.dto.js';
import { ListAgreementsDto } from './dto/list-agreements.dto.js';

@Roles('USER')
@Controller('agreements')
export class AgreementsController {
  constructor(private readonly agreements: AgreementsService) {}

  // قبول العرض
  @Post()
  accept(@CurrentUser('id') userId: number, @Body() dto: CreateAgreementDto) {
    return this.agreements.accept(userId, dto.requestId);
  }

  @Get()
  list(@CurrentUser('id') userId: number, @Query() q: ListAgreementsDto) {
    return this.agreements.list(userId, q);
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.agreements.findOne(userId, id);
  }

  // الطالب أو المقدم أو الأدمن
  @Roles('USER', 'ADMIN')
  @Get(':id/delivery-file')
  deliveryFile(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.agreements.getDeliveryFile(user, id);
  }

  // خدمة: multipart فيه الحقل file (إلزامي) وnote (اختياري). درس: JSON فارغ أو بدون body
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post(':id/deliver')
  @UseInterceptors(FileInterceptor('file', deliveryMulterOptions))
  deliver(
    @CurrentUser('id') userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: DeliverDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.agreements.deliver(userId, id, dto, file);
  }

  @HttpCode(200)
  @Post(':id/confirm')
  confirm(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.agreements.confirm(userId, id);
  }

  @HttpCode(200)
  @Post(':id/cancel')
  cancel(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.agreements.cancel(userId, id);
  }
}