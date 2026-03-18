import { useEffect, useState } from 'react'
import { moneybookApi } from '../lib/moneybookApi'
import { formatCurrencyKRW } from '../lib/format'
import { useUserId } from '../state/userIdContext'
import type { AccountDto } from '../types/moneybook'

export default function AccountsPage() {
  const { userId } = useUserId()

  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<AccountDto[]>([])

  const [creating, setCreating] = useState<boolean>(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [createName, setCreateName] = useState<string>('')
  const [createType, setCreateType] = useState<string>('BANK')
  const [createInitialBalance, setCreateInitialBalance] = useState<number>(0)

  const fetchAccounts = async () => {
    if (userId <= 0) return

    setLoading(true)
    setError(null)

    try {
      const data = await moneybookApi.getAccounts({ userId })
      setItems(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : '알 수 없는 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchAccounts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  const submitCreate = async () => {
    if (userId <= 0) return
    if (createName.trim().length === 0) {
      setCreateError('계정명을 입력하세요.')
      return
    }

    setCreating(true)
    setCreateError(null)

    try {
      await moneybookApi.createAccount({
        userId,
        name: createName.trim(),
        type: createType,
        initialBalance: createInitialBalance,
      })

      setCreateName('')
      setCreateInitialBalance(0)
      setCreateType('BANK')

      await fetchAccounts()
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : '계정 생성에 실패했습니다.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <section className="page">
      <div className="page-header">
        <h2>계정</h2>
        <p className="page-subtitle">계좌/카드 등 자산과 부채 계정을 관리합니다.</p>
      </div>

      <div className="toolbar">
        <label className="field">
          <span className="field-label">검색</span>
          <input className="input" placeholder="계정명 검색" type="text" disabled />
        </label>

        <div className="toolbar-actions">
          <button className="btn" type="button" disabled={creating} onClick={() => void submitCreate()}>
            계정 추가
          </button>
        </div>
      </div>

      <div className="section" style={{ marginBottom: 16 }}>
        <div className="section-header">
          <h3>새 계정 추가</h3>
        </div>
        <div className="table-wrap">
          <div className="toolbar">
            <label className="field" style={{ minWidth: 280 }}>
              <span className="field-label">계정명</span>
              <input className="input" placeholder="예: 국민은행 주계좌" type="text" value={createName} onChange={(e) => setCreateName(e.target.value)} />
            </label>

            <label className="field" style={{ minWidth: 180 }}>
              <span className="field-label">유형</span>
              <select className="input" value={createType} onChange={(e) => setCreateType(e.target.value)}>
                <option value="BANK">BANK</option>
                <option value="CARD">CARD</option>
                <option value="CASH">CASH</option>
              </select>
            </label>

            <label className="field" style={{ minWidth: 220 }}>
              <span className="field-label">초기 잔액</span>
              <input
                className="input"
                placeholder="0"
                type="number"
                step="0.01"
                value={Number.isFinite(createInitialBalance) ? createInitialBalance : 0}
                onChange={(e) => setCreateInitialBalance(Number(e.target.value))}
              />
            </label>
          </div>

          {createError && <p style={{ color: 'var(--accent)', padding: '0 16px 12px', marginTop: 0 }}>{createError}</p>}
          {creating && <p style={{ padding: '0 16px 12px', marginTop: 0 }}>처리중...</p>}
        </div>
      </div>

      {loading && <p>로딩중...</p>}
      {error && <p style={{ color: 'var(--accent)' }}>{error}</p>}

      <div className="section">
        <div className="section-header">
          <h3>계정 목록</h3>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>이름</th>
                <th>유형</th>
                <th>통화</th>
                <th style={{ textAlign: 'right' }}>잔액</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={4}>데이터가 아직 없어요.</td>
                </tr>
              ) : (
                items.map((a) => (
                  <tr key={a.id}>
                    <td>{a.name}</td>
                    <td>{a.type}</td>
                    <td>KRW</td>
                    <td style={{ textAlign: 'right' }}>{formatCurrencyKRW(a.balance)}</td>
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

