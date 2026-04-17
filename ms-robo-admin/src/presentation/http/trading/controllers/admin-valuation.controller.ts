import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiProperty,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';
import { Permissions } from '@shared/constants/permissions';
import { MonthEndValuationService } from '@core/application/trading/services/month-end-valuation.service';
import { IsInt, Min, Max, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

class TriggerMonthEndSnapshotDto {
  @ApiProperty({
    description: 'Year for the snapshot (e.g., 2025)',
    example: 2025,
  })
  @IsInt()
  @Min(2020)
  @Max(2100)
  @Type(() => Number)
  year: number;

  @ApiProperty({
    description: 'Month for the snapshot (1-12)',
    example: 1,
  })
  @IsInt()
  @Min(1)
  @Max(12)
  @Type(() => Number)
  month: number;

  @ApiProperty({
    description:
      'Day for the snapshot. If omitted, the last business day ' +
      'of the given month is used automatically.',
    required: false,
    example: 31,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(31)
  @Type(() => Number)
  day?: number;
}

class MonthEndSnapshotResponseDto {
  @ApiProperty({ description: 'Informational message about the result' })
  message: string;

  @ApiProperty({ description: 'Snapshot date used (YYYY-MM-DD)' })
  snapshotDate: string;
}

@ApiTags('Admin Valuation')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), PermissionGuard)
@Controller({
  path: 'admin/valuation',
  version: '1',
})
export class AdminValuationController {
  constructor(
    private readonly monthEndValuationService: MonthEndValuationService,
  ) {}

  @Post('month-end-snapshot')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(Permissions.HOLDINGS_MANAGE)
  @ApiOperation({
    summary: 'Manually trigger month-end valuation snapshot',
    description:
      'Creates a month-end snapshot of holdings and cash balances ' +
      'for all active accounts. If day is omitted, the last business ' +
      'day of the given month is calculated automatically.',
  })
  @ApiResponse({
    status: 200,
    description: 'Snapshot completed',
    type: MonthEndSnapshotResponseDto,
  })
  async triggerMonthEndSnapshot(
    @Body() dto: TriggerMonthEndSnapshotDto,
  ): Promise<MonthEndSnapshotResponseDto> {
    let snapshotDate: Date;

    if (dto.day) {
      snapshotDate = new Date(dto.year, dto.month - 1, dto.day);
    } else {
      // Resolve last business day via the service
      snapshotDate =
        await this.monthEndValuationService.getLastBusinessDayOfMonth(
          dto.year,
          dto.month - 1,
        );
    }

    await this.monthEndValuationService.createMonthEndSnapshot(snapshotDate);

    const dateStr = snapshotDate.toISOString().split('T')[0];

    return {
      message: `Month-end snapshot completed for ${dateStr}.`,
      snapshotDate: dateStr,
    };
  }
}
