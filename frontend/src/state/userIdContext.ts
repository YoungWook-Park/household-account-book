import { createContext, useContext } from 'react'

type UserContextValue = {
  userId: number
  setUserId: (id: number) => void
}

export const UserContext = createContext<UserContextValue | null>(null)

export function useUserId() {
  const ctx = useContext(UserContext)
  if (!ctx) throw new Error('useUserId must be used within UserProvider')
  return ctx
}

