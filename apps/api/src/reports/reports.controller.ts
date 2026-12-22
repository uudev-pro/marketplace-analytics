import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorDto } from '../common/api-error.dto.js';
import { PeriodQueryDto, StockQueryDto } from './dto/query.dto.js';
import {
  MarketplaceReportDto,
  ProductReportDto,
  StockReportDto,
  SummaryDto,
} from './dto/report.dto.js';
import { ReportsService } from './reports.service.js';

@ApiTags('Отчёты')
@ApiBadRequestResponse({ type: ApiErrorDto })
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Показатели, расходы по видам, остатки и предупреждения' })
  @ApiOkResponse({ type: SummaryDto })
  summary(@Query() period: PeriodQueryDto): Promise<SummaryDto> {
    return this.reports.summary(period);
  }

  @Get('by-product')
  @ApiOperation({ summary: 'Прибыль по товарам, самые прибыльные сверху' })
  @ApiOkResponse({ type: [ProductReportDto] })
  byProduct(@Query() period: PeriodQueryDto): Promise<ProductReportDto[]> {
    return this.reports.byProduct(period);
  }

  @Get('by-marketplace')
  @ApiOperation({ summary: 'Сравнение площадок' })
  @ApiOkResponse({ type: [MarketplaceReportDto] })
  byMarketplace(@Query() period: PeriodQueryDto): Promise<MarketplaceReportDto[]> {
    return this.reports.byMarketplace(period);
  }

  @Get('stock')
  @ApiOperation({ summary: 'Остатки по товарам и партиям на дату' })
  @ApiOkResponse({ type: StockReportDto })
  stock(@Query() { at }: StockQueryDto): Promise<StockReportDto> {
    return this.reports.stock(at);
  }
}
