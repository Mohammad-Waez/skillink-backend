import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { OfferType, SessionType } from '../../generated/prisma/client.js';

export class MakeOfferDto {
  // الافتراضي SERVICE حتى لا ينكسر أي عميل قديم
  @IsOptional()
  @IsEnum(OfferType)
  type: OfferType = 'SERVICE';

  @IsInt()
  @Min(1)
  @Max(100)
  hours: number;

  @ValidateIf((o: MakeOfferDto) => o.type === 'SERVICE')
  @IsInt()
  @Min(1)
  @Max(90)
  deliveryDays?: number;

  @ValidateIf((o: MakeOfferDto) => o.type === 'LESSON')
  @IsDateString()
  lessonAt?: string;

  @IsEnum(SessionType)
  sessionType: SessionType;
}