import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { toSafeNumber } from '../common/money.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const REPORTS = [
  'summary',
  'expenses-by-type',
  'by-product',
  'by-marketplace',
  'stock-lots',
  'failed-syncs',
  'sales',
  'sales-totals',
] as const;

type ReportName = (typeof REPORTS)[number];
type SqlParam = string | number | null;

export type RunReport = <Row extends object>(
  name: ReportName,
  ...params: SqlParam[]
) => Promise<Row[]>;

const SQL = Object.fromEntries(
  REPORTS.map((name) => [name, readFileSync(new URL(`./sql/${name}.sql`, import.meta.url), 'utf8')]),
) as Record<ReportName, string>;

function bigintsToNumbers<Row extends object>(row: object): Row {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]: [string, unknown]) => [
      key,
      typeof value === 'bigint' ? toSafeNumber(value) : value,
    ]),
  ) as Row;
}

@Injectable()
export class SqlRunner {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Runs several reports against one database snapshot, so a sale added in between cannot make
   * the numbers on a page disagree.
   */
  snapshot<T>(work: (run: RunReport) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(
      (tx) =>
        work(async (name, ...params) => {
          // "Unsafe" refers to the SQL text, which is a constant file. Values are always bound.
          const rows = await tx.$queryRawUnsafe<object[]>(SQL[name], ...params);
          return rows.map((row) => bigintsToNumbers(row));
        }),
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead, maxWait: 10_000 },
    );
  }
}
