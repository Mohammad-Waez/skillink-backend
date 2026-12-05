import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiParam } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import { avatarMulterOptions } from './avatar.upload.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @ApiDoc('Get my profile', 'Returns the current user profile, active skills, badges, and available-hours information.')
  getMe(@CurrentUser('id') userId: number) {
    return this.users.getMe(userId);
  }

  @Patch('me')
  @ApiDoc('Update my profile', 'Updates the supplied profile fields and returns the updated profile.')
  updateMe(@CurrentUser('id') userId: number, @Body() dto: UpdateProfileDto) {
    return this.users.updateMe(userId, dto);
  }

  @Post('me/avatar')
  @UseInterceptors(FileInterceptor('avatar', avatarMulterOptions))
  @ApiDoc('Upload my avatar', 'Uploads an image using multipart/form-data in the required avatar field.', { status: 201 })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', required: ['avatar'], properties: { avatar: { type: 'string', format: 'binary' } } } })
  uploadAvatar(
    @CurrentUser('id') userId: number,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('Field "avatar" is required');
    return this.users.setAvatar(userId, file.filename);
  }

  @Get(':id')
  @ApiDoc('Get public user profile', 'Returns an active user profile, skills, badges, and rating summary.')
  @ApiParam({ name: 'id', type: Number, description: 'User ID.' })
  getPublic(@Param('id', ParseIntPipe) id: number) {
    return this.users.getPublicProfile(id);
  }
}