import type { ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { UserContext } from './userIdContext'
import { moneybookApi } from '../lib/moneybookApi'

const USER_ID_KEY = 'moneybook_userId'

const readInitialUserId = () => {
  if (typeof window === 'undefined') return 1
  const raw = window.localStorage.getItem(USER_ID_KEY)
  if (!raw) return 1
  const parsed = Number(raw)
  if (!Number.isFinite(parsed) || parsed <= 0) return 1
  return parsed
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [userId, setUserIdState] = useState<number>(readInitialUserId)
  const didEnsureRef = useRef(false)

  const setUserId = (id: number) => {
    const normalized = Number.isFinite(id) && id > 0 ? id : 1
    setUserIdState(normalized)
    window.localStorage.setItem(USER_ID_KEY, String(normalized))
  }

  useEffect(() => {
    if (didEnsureRef.current) return
    didEnsureRef.current = true

    const ensure = async () => {
      try {
        const res = await moneybookApi.ensureDevUser()
        setUserId(res.id)
      } catch {
        // 개발/네트워크 환경에서 실패할 수 있으니 무시하고 기존 userId를 사용합니다.
      }
    }

    void ensure()
  }, [])

  const value = useMemo(() => ({ userId, setUserId }), [userId])

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

