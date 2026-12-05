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
import { ApiBody, ApiConsumes, ApiParam } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthUser } from '../common/types/auth-user.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { AgreementsService } from './agreements.service.js';
import { deliveryMulterOptions } from './delivery.upload.js';
import { CreateAgreementDto } from './dto/create-agreement.dto.js';
import { DeliverDto } from './dto/deliver.dto.js';
import { ListAgreementsDto } from './dto/list-agreements.dto.js';
import { Role } from '../generated/prisma/client.js';

@Roles(Role.USER)
@Controller('agreements')
export class AgreementsController {
  constructor(private readonly agreements: AgreementsService) {}

  // قبول العرض
  @Post()
  @ApiDoc('Accept an offer', 'Accepts an offered request, reserves the required hours, and creates an agreement.', { status: 201 })
  accept(@CurrentUser('id') userId: number, @Body() dto: CreateAgreementDto) {
    return this.agreements.accept(userId, dto.requestId);
  }

  @Get()
  @ApiDoc('List my agreements', 'Returns agreements involving the current user, optionally filtered by status; supports pagination.', { paginated: true })
  list(@CurrentUser('id') userId: number, @Query() q: ListAgreementsDto) {
    return this.agreements.list(userId, q);
  }

  @Get(':id')
  @ApiDoc('Get agreement', 'Returns one agreement involving the current user.')
  @ApiParam({ name: 'id', type: Number, description: 'Agreement ID.' })
  findOne(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.agreements.findOne(userId, id);
  }

  // الطالب أو المقدم أو الأدمن
  @Roles('USER', 'ADMIN')
  @Get(':id/delivery-file')
  @ApiDoc('Download delivery file', 'Downloads the agreement delivery file as a binary attachment.', { fileResponse: true })
  @ApiParam({ name: 'id', type: Number, description: 'Agreement ID.' })
  deliveryFile(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.agreements.getDeliveryFile(user, id);
  }

  // خدمة: multipart فيه الحقل file (إلزامي) وnote (اختياري). درس: JSON فارغ أو بدون body
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post(':id/deliver')
  @UseInterceptors(FileInterceptor('file', deliveryMulterOptions))
  @ApiDoc('Submit delivery', 'For a service, uploads the required delivery file; for a lesson, mark it complete after its scheduled time. Optional note is sent as multipart form data.')
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary', description: 'Required for services; not accepted for lessons.' }, note: { type: 'string', maxLength: 1000 } } } })
  @ApiParam({ name: 'id', type: Number, description: 'Agreement ID.' })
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
  @ApiDoc('Confirm agreement delivery', 'Confirms receipt, completes the agreement, and settles the reserved hours.')
  @ApiParam({ name: 'id', type: Number, description: 'Agreement ID.' })
  confirm(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.agreements.confirm(userId, id);
  }

  @HttpCode(200)
  @Post(':id/cancel')
  @ApiDoc('Cancel agreement', 'Cancels an active agreement and settles the reserved hours according to the cancellation rules.')
  @ApiParam({ name: 'id', type: Number, description: 'Agreement ID.' })
  cancel(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.agreements.cancel(userId, id);
  }
}