export type DashboardSummaryDto = {
  periodFrom: string | number
  periodTo: string | number
  totalBalanceAtPeriodTo: number
  incomeInPeriod: number
  expenseInPeriod: number
  netInPeriod: number
}

export type TransactionDto = {
  id: number
  occurredAt: string | number
  type: 'INCOME' | 'EXPENSE' | string
  amount: number
  memo: string | null
  accountName: string
  categoryName: string | null
}

export type AccountDto = {
  id: number
  name: string
  type: string
  initialBalance: number
  balance: number
}

export type CategoryDto = {
  id: number
  name: string
  type: string
  color: string | null
  icon: string | null
}

export type CreateAccountRequest = {
  userId: number
  name: string
  type: string // 'BANK' | 'CARD' | 'CASH' (free-form for now)
  initialBalance: number
}

export type CreateCategoryRequest = {
  userId: number
  name: string
  type: 'INCOME' | 'EXPENSE'
  color?: string | null
  icon?: string | null
}

export type CreateTransactionRequest = {
  userId: number
  accountId: number
  categoryId?: number | null
  type: 'INCOME' | 'EXPENSE'
  amount: number
  memo?: string | null
  occurredAt: string // ISO string
}

