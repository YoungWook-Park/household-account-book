import type {
  AccountDto,
  CreateAccountRequest,
  CreateCategoryRequest,
  CategoryDto,
  DashboardSummaryDto,
  CreateTransactionRequest,
  TransactionDto,
} from '../types/moneybook'

const moneybookApiGetJson = async <T,>(
  path: string,
  params?: Record<string, string | number | boolean | null | undefined>,
): Promise<T> => {
  const searchParams = new URLSearchParams()
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === null || value === undefined) continue
      if (typeof value === 'string' && value.trim() === '') continue
      searchParams.set(key, String(value))
    }
  }

  const query = searchParams.toString()
  const url = query ? `${path}?${query}` : path

  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API request failed (${res.status}): ${text || res.statusText}`)
  }

  return (await res.json()) as T
}

const moneybookApiPostJson = async <T,>(
  path: string,
  body: unknown,
): Promise<T> => {
  const res = await fetch(path, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API request failed (${res.status}): ${text || res.statusText}`)
  }

  return (await res.json()) as T
}

export const moneybookApi = {
  getDashboardSummary: (args: {
    userId: number
    from?: string
    to?: string
  }): Promise<DashboardSummaryDto> => {
    return moneybookApiGetJson<DashboardSummaryDto>('/api/dashboard/summary', {
      userId: args.userId,
      from: args.from,
      to: args.to,
    })
  },

  getRecentTransactions: (args: {
    userId: number
    take: number
    skip: number
  }): Promise<TransactionDto[]> => {
    return moneybookApiGetJson<TransactionDto[]>('/api/transactions', {
      userId: args.userId,
      take: args.take,
      skip: args.skip,
    })
  },

  getTransactions: (args: {
    userId: number
    type?: 'INCOME' | 'EXPENSE' | ''
    q?: string
    from?: string
    to?: string
    take?: number
    skip?: number
  }): Promise<TransactionDto[]> => {
    return moneybookApiGetJson<TransactionDto[]>('/api/transactions', {
      userId: args.userId,
      type: args.type,
      q: args.q,
      from: args.from,
      to: args.to,
      take: args.take ?? 200,
      skip: args.skip ?? 0,
    })
  },

  getAccounts: (args: { userId: number }): Promise<AccountDto[]> => {
    return moneybookApiGetJson<AccountDto[]>('/api/accounts', { userId: args.userId })
  },

  getCategories: (args: {
    userId: number
    type?: 'INCOME' | 'EXPENSE' | ''
  }): Promise<CategoryDto[]> => {
    return moneybookApiGetJson<CategoryDto[]>('/api/categories', {
      userId: args.userId,
      type: args.type,
    })
  },

  createAccount: (req: CreateAccountRequest) => {
    return moneybookApiPostJson<{ id: number }>('/api/accounts', req)
  },

  createCategory: (req: CreateCategoryRequest) => {
    return moneybookApiPostJson<{ id: number }>('/api/categories', req)
  },

  createTransaction: (req: CreateTransactionRequest) => {
    return moneybookApiPostJson<{ id: number }>('/api/transactions', req)
  },

  ensureDevUser: (args?: { email?: string; name?: string }): Promise<{ id: number }> => {
    const email = args?.email ?? 'dev@moneybook.local'
    const name = args?.name ?? 'Dev User'
    return moneybookApiGetJson<{ id: number }>('/api/dev/users/ensure', { email, name })
  },
}

