'use client'

import { useState, useEffect } from 'react'
import { supabase, User, VisibilityMode } from '@/lib/supabase'
import { generateAnonymousName, getStoredUserId, storeUserId, getStoredUserName, storeUserName } from '@/lib/identity'

export function useUser() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const existingId = getStoredUserId()
    const existingName = getStoredUserName()

    if (existingId) {
      // Try to load existing user
      supabase.from('users').select('*').eq('id', existingId).single().then(({ data, error }) => {
        if (data && !error) {
          setUser(data as User)
        } else {
          // User gone from DB, clear local
          storeUserId('')
          storeUserName('')
        }
        setLoading(false)
      })
    } else {
      setLoading(false)
    }
  }, [])

  async function createUser(
    name: string,
    interests: string[],
    visibility: VisibilityMode,
  ): Promise<User> {
    const { data, error } = await supabase.from('users').insert({
      anonymous_name: name,
      visibility_mode: visibility,
      interests,
    }).select().single()

    if (error || !data) throw new Error(error?.message || 'Failed to create user')

    const u = data as User
    storeUserId(u.id)
    storeUserName(u.anonymous_name)
    setUser(u)
    return u
  }

  return { user, loading, createUser }
}
