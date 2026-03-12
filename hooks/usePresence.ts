'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase, ActivityCluster, Presence } from '@/lib/supabase'
import { clusterPresence } from '@/lib/identity'

const CLUSTER_RADIUS_M = 150
const PRESENCE_REFRESH_MS = 30_000 // refresh nearby every 30s
const SIGNAL_TTL_MINUTES = 60

export function usePresence(
  userId: string | null,
  userLat: number | null,
  userLng: number | null,
) {
  const [clusters, setClusters] = useState<ActivityCluster[]>([])
  const [mySignal, setMySignal] = useState<{ type: string; emoji: string; expiresAt: string } | null>(null)
  const presenceIdRef = useRef<string | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Fetch nearby presence and compute clusters
  const fetchNearby = useCallback(async () => {
    if (!userLat || !userLng) return

    // Approximate bounding box (±0.02° ≈ 2km)
    const d = 0.02
    const { data } = await supabase
      .from('presence')
      .select('*')
      .gte('lat', userLat - d)
      .lte('lat', userLat + d)
      .gte('lng', userLng - d)
      .lte('lng', userLng + d)
      .gt('expires_at', new Date().toISOString())

    if (!data) return

    const raw = data as Presence[]
    const clientClusters = clusterPresence(raw, CLUSTER_RADIUS_M)

    const mapped: ActivityCluster[] = clientClusters.map((c, i) => ({
      id: `cluster-${c.activity_type}-${i}`,
      activity_type: c.activity_type,
      activity_emoji: c.activity_emoji,
      lat: c.lat,
      lng: c.lng,
      participant_count: c.count,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))

    setClusters(mapped)
  }, [userLat, userLng])

  // Publish or update presence signal
  const broadcastSignal = useCallback(async (
    activityType: string,
    activityEmoji: string,
    durationMinutes: number,
  ) => {
    if (!userId || !userLat || !userLng) return

    const expiresAt = new Date(Date.now() + durationMinutes * 60_000).toISOString()

    // Remove existing signal first
    if (presenceIdRef.current) {
      await supabase.from('presence').delete().eq('id', presenceIdRef.current)
    }

    const { data } = await supabase.from('presence').insert({
      user_id: userId,
      lat: userLat,
      lng: userLng,
      activity_type: activityType,
      activity_emoji: activityEmoji,
      expires_at: expiresAt,
    }).select().single()

    if (data) {
      presenceIdRef.current = (data as Presence).id
      setMySignal({ type: activityType, emoji: activityEmoji, expiresAt })
    }

    await fetchNearby()
  }, [userId, userLat, userLng, fetchNearby])

  // Stop signal
  const stopSignal = useCallback(async () => {
    if (presenceIdRef.current) {
      await supabase.from('presence').delete().eq('id', presenceIdRef.current)
      presenceIdRef.current = null
    }
    setMySignal(null)
    await fetchNearby()
  }, [fetchNearby])

  // Poll nearby presence
  useEffect(() => {
    fetchNearby()
    intervalRef.current = setInterval(fetchNearby, PRESENCE_REFRESH_MS)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [fetchNearby])

  // Realtime subscription on presence table
  useEffect(() => {
    if (!userLat || !userLng) return

    const channel = supabase
      .channel('presence-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'presence' }, () => {
        fetchNearby()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [userLat, userLng, fetchNearby])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (presenceIdRef.current) {
        supabase.from('presence').delete().eq('id', presenceIdRef.current)
      }
    }
  }, [])

  return { clusters, mySignal, broadcastSignal, stopSignal, fetchNearby }
}

export async function getOrCreateRoom(
  cluster: ActivityCluster,
  userId: string,
): Promise<string> {
  // Find an active room for this cluster (match by activity + proximity)
  const d = 0.002 // ~200m
  const { data: existing } = await supabase
    .from('rooms')
    .select('*')
    .eq('activity_type', cluster.activity_type)
    .gte('lat', cluster.lat - d)
    .lte('lat', cluster.lat + d)
    .gt('expires_at', new Date().toISOString())
    .order('participant_count', { ascending: false })
    .limit(1)

  if (existing && existing.length > 0) {
    // Increment participant count
    await supabase
      .from('rooms')
      .update({ participant_count: existing[0].participant_count + 1 })
      .eq('id', existing[0].id)
    return existing[0].id
  }

  // Create new room
  const expiresAt = new Date(Date.now() + SIGNAL_TTL_MINUTES * 60_000).toISOString()
  const { data } = await supabase.from('rooms').insert({
    cluster_id: cluster.id,
    activity_type: cluster.activity_type,
    activity_emoji: cluster.activity_emoji,
    lat: cluster.lat,
    lng: cluster.lng,
    participant_count: 1,
    expires_at: expiresAt,
  }).select().single()

  return data?.id
}
