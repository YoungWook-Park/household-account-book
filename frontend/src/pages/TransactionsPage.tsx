import { useEffect, useState } from 'react'
import { moneybookApi } from '../lib/moneybookApi'
import { formatCurrencyKRW, formatDateTime } from '../lib/format'
import { useUserId } from '../state/userIdContext'
import type { AccountDto, CategoryDto, TransactionDto } from '../types/moneybook'

type UiTxType = '' | 'income' | 'expense'

function mapTypeToApi(type: UiTxType): 'INCOME' | 'EXPENSE' | '' {
  if (type === 'income') return 'INCOME'
  if (type === 'expense') return 'EXPENSE'
  return ''
}

function signedAmount(t: TransactionDto) {
  return t.type === 'INCOME' ? t.amount : -t.amount
}

function typeLabel(t: TransactionDto) {
  return t.type === 'INCOME' ? '수입' : '지출'
}

export default function TransactionsPage() {
  const { userId } = useUserId()

  const [q, setQ] = useState<string>('')
  const [txType, setTxType] = useState<UiTxType>('')
  const [from, setFrom] = useState<string>('') // YYYY-MM-DD
  const [to, setTo] = useState<string>('') // YYYY-MM-DD

  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<TransactionDto[]>([])

  const [accounts, setAccounts] = useState<AccountDto[]>([])
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [metaLoading, setMetaLoading] = useState<boolean>(false)

  const [createOpen, setCreateOpen] = useState<boolean>(true)
  const [creating, setCreating] = useState<boolean>(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [createType, setCreateType] = useState<UiTxType>('income')
  const [createAccountId, setCreateAccountId] = useState<number>(0)
  const [createCategoryId, setCreateCategoryId] = useState<number | ''>('')
  const [createAmount, setCreateAmount] = useState<number>(0)
  const [createMemo, setCreateMemo] = useState<string>('')
  const [createOccurredAt, setCreateOccurredAt] = useState<string>(() => {
    const d = new Date()
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return `${yyyy}-${mm}-${dd}`
  })

  const fetchTransactions = async (overrides?: Partial<{ q: string; txType: UiTxType; from: string; to: string }>) => {
    if (userId <= 0) return

    const nextQ = overrides?.q ?? q
    const nextTxType = overrides?.txType ?? txType
    const nextFrom = overrides?.from ?? from
    const nextTo = overrides?.to ?? to

    setLoading(true)
    setError(null)

    try {
      const data = await moneybookApi.getTransactions({
        userId,
        type: mapTypeToApi(nextTxType),
        q: nextQ.trim() ? nextQ : undefined,
        from: nextFrom ? nextFrom : undefined,
        to: nextTo ? nextTo : undefined,
        take: 200,
        skip: 0,
      })
      setItems(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : '알 수 없는 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchTransactions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  useEffect(() => {
    let cancelled = false

    const loadMeta = async () => {
      if (userId <= 0) return
      setMetaLoading(true)
      try {
        const [acc, cats] = await Promise.all([
          moneybookApi.getAccounts({ userId }),
          moneybookApi.getCategories({ userId }),
        ])
        if (cancelled) return
        setAccounts(acc)
        setCategories(cats)

        if (acc.length > 0) setCreateAccountId((prev) => (prev > 0 ? prev : acc[0].id))
      } catch (e) {
        // 메타 로딩 실패는 거래 조회에는 치명적이지 않아서 console 로만 남김
        // (여기서는 별도 에러 영역을 두지 않음)
        console.error(e)
      } finally {
        if (!cancelled) setMetaLoading(false)
      }
    }

    void loadMeta()
    return () => {
      cancelled = true
    }
  }, [userId])

  const categoriesForCreateType = categories.filter((c) => {
    if (createType === 'income') return c.type === 'INCOME'
    if (createType === 'expense') return c.type === 'EXPENSE'
    return true
  })

  const submitCreate = async () => {
    if (userId <= 0) return

    setCreating(true)
    setCreateError(null)

    try {
      if (createAccountId <= 0) throw new Error('계정을 선택하세요.')
      if (createAmount <= 0) throw new Error('금액은 0보다 커야 합니다.')
      if (!createOccurredAt) throw new Error('거래 일자를 선택하세요.')

      const type = createType === 'income' ? 'INCOME' : 'EXPENSE'

      await moneybookApi.createTransaction({
        userId,
        accountId: createAccountId,
        categoryId: createCategoryId === '' ? null : createCategoryId,
        type,
        amount: createAmount,
        memo: createMemo.trim() ? createMemo.trim() : null,
        occurredAt: `${createOccurredAt}T00:00:00`,
      })

      setCreateAmount(0)
      setCreateMemo('')
      setCreateCategoryId('')
      setCreateType('income')

      await fetchTransactions()
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : '거래 생성에 실패했습니다.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <section className="page">
      <div className="page-header">
        <h2>거래</h2>
        <p className="page-subtitle">필터링/검색이 들어갈 거래 목록 영역입니다.</p>
      </div>

      <div className="toolbar">
        <label className="field">
          <span className="field-label">검색</span>
          <input
            className="input"
            placeholder="메모/카테고리로 검색"
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">카테고리 유형</span>
          <select
            className="input"
            value={txType}
            onChange={(e) => setTxType(e.target.value as UiTxType)}
          >
            <option value="">전체</option>
            <option value="income">수입</option>
            <option value="expense">지출</option>
          </select>
        </label>

        <label className="field">
          <span className="field-label">기간</span>
          <div className="date-range">
            <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <span className="date-sep">~</span>
            <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </label>

        <div className="toolbar-actions">
          <button className="btn" type="button" onClick={() => void fetchTransactions()}>
            검색
          </button>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => {
              setQ('')
              setTxType('')
              setFrom('')
              setTo('')
              void fetchTransactions({ q: '', txType: '', from: '', to: '' })
            }}
          >
            초기화
          </button>
        </div>
      </div>

      {loading && <p>로딩중...</p>}
      {error && <p style={{ color: 'var(--accent)' }}>{error}</p>}

      <div className="section">
        <div className="section-header">
          <h3>거래 목록</h3>
          <div className="section-actions">
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => setCreateOpen((v) => !v)}
            >
              새 거래 추가
            </button>
          </div>
        </div>

        {createOpen && (
          <div className="table-wrap">
            <div className="toolbar">
              <label className="field" style={{ minWidth: 160 }}>
                <span className="field-label">구분</span>
                <select
                  className="input"
                  value={createType}
                  onChange={(e) => setCreateType(e.target.value as UiTxType)}
                >
                  <option value="income">수입</option>
                  <option value="expense">지출</option>
                </select>
              </label>

              <label className="field" style={{ minWidth: 260 }}>
                <span className="field-label">계정</span>
                <select
                  className="input"
                  value={createAccountId}
                  onChange={(e) => setCreateAccountId(Number(e.target.value))}
                  disabled={metaLoading || accounts.length === 0}
                >
                  {accounts.length === 0 ? <option value={0}>계정이 없어요</option> : null}
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field" style={{ minWidth: 240 }}>
                <span className="field-label">카테고리</span>
                <select
                  className="input"
                  value={createCategoryId}
                  onChange={(e) => {
                    const v = e.target.value
                    setCreateCategoryId(v === '' ? '' : Number(v))
                  }}
                >
                  <option value="">미분류</option>
                  {categoriesForCreateType.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field" style={{ minWidth: 220 }}>
                <span className="field-label">금액</span>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  value={Number.isFinite(createAmount) ? createAmount : 0}
                  onChange={(e) => setCreateAmount(Number(e.target.value))}
                  placeholder="0.00"
                />
              </label>

              <label className="field" style={{ minWidth: 240 }}>
                <span className="field-label">거래일</span>
                <input className="input" type="date" value={createOccurredAt} onChange={(e) => setCreateOccurredAt(e.target.value)} />
              </label>

              <label className="field" style={{ minWidth: 280 }}>
                <span className="field-label">메모(옵션)</span>
                <input
                  className="input"
                  placeholder="예: 점심"
                  type="text"
                  value={createMemo}
                  onChange={(e) => setCreateMemo(e.target.value)}
                />
              </label>
            </div>

            {createError && <p style={{ color: 'var(--accent)', padding: '0 16px 12px', marginTop: 0 }}>{createError}</p>}
            <div style={{ padding: '0 16px 16px' }}>
              <button className="btn" type="button" disabled={creating} onClick={() => void submitCreate()}>
                저장
              </button>
            </div>
          </div>
        )}

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>일자</th>
                <th>구분</th>
                <th>계정</th>
                <th>카테고리</th>
                <th>메모</th>
                <th style={{ textAlign: 'right' }}>금액</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6}>데이터가 아직 없어요.</td>
                </tr>
              ) : (
                items.map((t) => (
                  <tr key={t.id}>
                    <td>{formatDateTime(t.occurredAt)}</td>
                    <td>{typeLabel(t)}</td>
                    <td>{t.accountName}</td>
                    <td>{t.categoryName ?? '미분류'}</td>
                    <td>{t.memo ?? '—'}</td>
                    <td style={{ textAlign: 'right' }}>{formatCurrencyKRW(signedAmount(t))}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

