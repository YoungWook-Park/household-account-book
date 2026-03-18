import { useEffect, useMemo, useState } from 'react'
import { moneybookApi } from '../lib/moneybookApi'
import { formatCurrencyKRW, formatDateTime } from '../lib/format'
import type { DashboardSummaryDto, TransactionDto } from '../types/moneybook'
import { useUserId } from '../state/userIdContext'

type SummaryCardProps = {
  label: string
  value: string
  hint: string
}

function SummaryCard({ label, value, hint }: SummaryCardProps) {
  return (
    <div className="card">
      <div className="card-label">{label}</div>
      <div className="card-value">{value}</div>
      <div className="card-hint">{hint}</div>
    </div>
  )
}

export default function DashboardPage() {
  const { userId } = useUserId()

  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [summary, setSummary] = useState<DashboardSummaryDto | null>(null)
  const [recent, setRecent] = useState<TransactionDto[]>([])

  const signedAmount = (t: TransactionDto) => {
    return t.type === 'INCOME' ? t.amount : -t.amount
  }

  const typeLabel = (t: TransactionDto) => {
    return t.type === 'INCOME' ? '수입' : '지출'
  }

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      if (userId <= 0) return

      setLoading(true)
      setError(null)

      try {
        const s = await moneybookApi.getDashboardSummary({ userId })
        const r = await moneybookApi.getRecentTransactions({
          userId,
          take: 5,
          skip: 0,
        })

        if (cancelled) return
        setSummary(s)
        setRecent(r)
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message : '알 수 없는 오류가 발생했습니다.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [userId])

  const cards = useMemo(() => {
    if (!summary) return []
    return [
      {
        label: '총 잔액',
        value: formatCurrencyKRW(summary.totalBalanceAtPeriodTo),
        hint: '기간 말 기준',
      },
      {
        label: '이번 달 수입',
        value: formatCurrencyKRW(summary.incomeInPeriod),
        hint: '수입 합계',
      },
      {
        label: '이번 달 지출',
        value: formatCurrencyKRW(-summary.expenseInPeriod),
        hint: '지출 합계',
      },
      {
        label: '순수익',
        value: formatCurrencyKRW(summary.netInPeriod),
        hint: '수입 - 지출',
      },
    ] as SummaryCardProps[]
  }, [summary])

  return (
    <section className="page">
      <div className="page-header">
        <h2>대시보드</h2>
        <p className="page-subtitle">요약 통계와 최근 거래를 한눈에 확인하세요.</p>
      </div>

      {loading && <p>로딩중...</p>}
      {error && <p style={{ color: 'var(--accent)' }}>{error}</p>}

      {!loading && !error && summary && (
        <div className="grid-4">
          {cards.map((c) => (
            <SummaryCard key={c.label} label={c.label} value={c.value} hint={c.hint} />
          ))}
        </div>
      )}

      <div className="section">
        <div className="section-header">
          <h3>최근 거래</h3>
          <div className="section-actions">
            <button className="btn btn-secondary" type="button">
              더 보기
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>일자</th>
                <th>구분</th>
                <th>카테고리</th>
                <th>메모</th>
                <th style={{ textAlign: 'right' }}>금액</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={5}>데이터가 아직 없어요.</td>
                </tr>
              ) : (
                recent.map((t) => (
                  <tr key={t.id}>
                    <td>{formatDateTime(t.occurredAt)}</td>
                    <td>{typeLabel(t)}</td>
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

