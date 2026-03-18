import { useEffect, useState } from 'react'
import { moneybookApi } from '../lib/moneybookApi'
import { useUserId } from '../state/userIdContext'
import type { CategoryDto } from '../types/moneybook'

type CategoryKind = 'income' | 'expense'

export default function CategoriesPage() {
  const { userId } = useUserId()
  const [kind, setKind] = useState<CategoryKind>('income')
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<CategoryDto[]>([])

  const [creating, setCreating] = useState<boolean>(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [createName, setCreateName] = useState<string>('')
  const [createColor, setCreateColor] = useState<string>('#FF9900')
  const [createIcon, setCreateIcon] = useState<string>('food')

  const fetchCategories = async (targetKind: CategoryKind) => {
    if (userId <= 0) return

    setLoading(true)
    setError(null)

    try {
      const type = targetKind === 'income' ? 'INCOME' : 'EXPENSE'
      const data = await moneybookApi.getCategories({ userId, type })
      setItems(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : '알 수 없는 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      if (userId <= 0) return

      setLoading(true)
      setError(null)

      try {
        const type = kind === 'income' ? 'INCOME' : 'EXPENSE'
        const data = await moneybookApi.getCategories({ userId, type })
        if (cancelled) return
        setItems(data)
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
  }, [kind, userId])

  const submitCreate = async () => {
    if (userId <= 0) return
    if (createName.trim().length === 0) {
      setCreateError('카테고리명을 입력하세요.')
      return
    }

    setCreating(true)
    setCreateError(null)

    try {
      const type = kind === 'income' ? 'INCOME' : 'EXPENSE'

      await moneybookApi.createCategory({
        userId,
        name: createName.trim(),
        type,
        color: createColor.trim() ? createColor.trim() : null,
        icon: createIcon.trim() ? createIcon.trim() : null,
      })

      setCreateName('')
      setCreateColor('#FF9900')
      setCreateIcon('food')

      await fetchCategories(kind)
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : '카테고리 생성에 실패했습니다.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <section className="page">
      <div className="page-header">
        <h2>카테고리</h2>
        <p className="page-subtitle">수입/지출 카테고리를 관리합니다.</p>
      </div>

      <div className="tabs" role="tablist" aria-label="카테고리 유형">
        <button
          type="button"
          className={kind === 'income' ? 'tab tab--active' : 'tab'}
          onClick={() => setKind('income')}
        >
          수입
        </button>
        <button
          type="button"
          className={kind === 'expense' ? 'tab tab--active' : 'tab'}
          onClick={() => setKind('expense')}
        >
          지출
        </button>
      </div>

      <div className="section">
        <div className="section-header">
          <h3>{kind === 'income' ? '수입 카테고리' : '지출 카테고리'}</h3>
          <div className="section-actions">
            <button className="btn btn-secondary" type="button" disabled={creating} onClick={() => void submitCreate()}>
              카테고리 추가
            </button>
          </div>
        </div>

        {loading && <p style={{ padding: '0 16px 12px' }}>로딩중...</p>}
        {error && <p style={{ color: 'var(--accent)', padding: '0 16px 12px' }}>{error}</p>}

        <div className="table-wrap" style={{ paddingTop: 0 }}>
          <div className="toolbar">
            <label className="field" style={{ minWidth: 280 }}>
              <span className="field-label">카테고리명</span>
              <input className="input" placeholder="예: 식비" type="text" value={createName} onChange={(e) => setCreateName(e.target.value)} />
            </label>

            <label className="field" style={{ minWidth: 200 }}>
              <span className="field-label">색(옵션)</span>
              <input className="input" placeholder="#FF9900" type="text" value={createColor} onChange={(e) => setCreateColor(e.target.value)} />
            </label>

            <label className="field" style={{ minWidth: 200 }}>
              <span className="field-label">아이콘(옵션)</span>
              <input className="input" placeholder="food" type="text" value={createIcon} onChange={(e) => setCreateIcon(e.target.value)} />
            </label>
          </div>

          {createError && (
            <p style={{ color: 'var(--accent)', padding: '0 16px 12px', marginTop: 0 }}>{createError}</p>
          )}
          {creating && <p style={{ padding: '0 16px 12px', marginTop: 0 }}>처리중...</p>}
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>이름</th>
                <th>아이콘</th>
                <th>색</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={3}>데이터가 아직 없어요.</td>
                </tr>
              ) : (
                items.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.icon ?? '—'}</td>
                    <td>{c.color ?? '—'}</td>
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

