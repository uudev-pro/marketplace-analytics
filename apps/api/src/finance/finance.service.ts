import { Injectable } from '@nestjs/common';
import { toSafeNumber } from '../common/money.js';
import type { ExpenseType } from '../generated/prisma/client.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';

/** Kopecks per expense type for the whole sale. */
export type SaleExpenses = Record<ExpenseType, number>;

export interface ExpenseLine {
  type: ExpenseType;
  amount: number;
}

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  async replaceSaleExpenses(tx: Tx, saleId: number, expenses: SaleExpenses): Promise<void> {
    await tx.saleExpense.deleteMany({ where: { saleId } });
    await tx.saleExpense.createMany({
      data: (Object.keys(expenses) as ExpenseType[])
        .filter((type) => expenses[type] !== 0)
        .map((type) => ({ saleId, type, amount: BigInt(expenses[type]) })),
    });
  }

  async expensesOfSale(saleId: number): Promise<ExpenseLine[]> {
    const expenses = await this.prisma.saleExpense.findMany({
      where: { saleId },
      orderBy: { amount: 'desc' },
    });
    return expenses.map(({ type, amount }) => ({ type, amount: toSafeNumber(amount) }));
  }
}
