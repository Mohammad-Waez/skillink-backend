import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class TimeseriesQueryDto {
  @IsOptional()
  @IsInt()
  @Min(7)
  @Max(90)
  days: number = 30;
}