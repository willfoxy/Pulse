'use client'

import dynamic from 'next/dynamic'
import { useState, useCallback } from 'react'
import { ActivityCluster, ActivityType, Room } from '@/lib/supabase'
import { useLocation } from '@/hooks/useLocation'
import { usePresence, getOrCreateRoom } from '@/hooks/usePresence'
import { useUser } from '@/hooks/useUser'
import { getStoredUserName } from '@/lib/identity'
import OnboardingFlow from '@/components/OnboardingFlow'
import ActivitySignalPicker from '@/components/ActivitySignalPicker'
import ClusterPopup from '@/components/ClusterPopup'
import ChatRoom from '@/components/ChatRoom'

// Mapbox must be client-only (uses browser APIs)
const RadarMap = dynamic(() => import('@/components/RadarMap'), { ssr: false })
const RadarHUD = dynamic(() => import('@/components/RadarHUD'), { ssr: false })

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || ''

export default function Home() {
  const { user, loading: userLoading, createUser } = useUser()
  const { lat, lng } = useLocation()
  const { clusters, mySignal, broadcastSignal, stopSignal } = usePresence(
    user?.id ?? null,
    lat,
    lng,
  )

  const [showSignalPicker, setShowSignalPicker] = useState(false)
  const [selectedCluster, setSelectedCluster] = useState<ActivityCluster | null>(null)
  const [activeRoom, setActiveRoom] = useState<Room | null>(null)
  const [loadingRoom, setLoadingRoom] = useState(false)

  const userName = user?.anonymous_name ?? getStoredUserName() ?? 'Anonymous'

  async function handleOnboardingComplete(data: {
    name: string
    interests: string[]
    visibility: 'visible' | 'approximate' | 'invisible'
  }) {
    await createUser(data.name, data.interests, data.visibility)
  }

  async function handleSignalSelect(activity: ActivityType, durationMinutes: number) {
    setShowSignalPicker(false)
    if (!user) return
    await broadcastSignal(activity.type, activity.emoji, durationMinutes)
  }

  const handleClusterClick = useCallback((cluster: ActivityCluster) => {
    setSelectedCluster(cluster)
  }, [])

  async function handleJoinRoom(cluster: ActivityCluster) {
    if (!user || loadingRoom) return
    setLoadingRoom(true)
    setSelectedCluster(null)

    try {
      const roomId = await getOrCreateRoom(cluster, user.id)
      if (roomId) {
        setActiveRoom({
          id: roomId,
          cluster_id: cluster.id,
          activity_type: cluster.activity_type,
          activity_emoji: cluster.activity_emoji,
          lat: cluster.lat,
          lng: cluster.lng,
          participant_count: cluster.participant_count,
          created_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + 60 * 60_000).toISOString(),
        })
      }
    } finally {
      setLoadingRoom(false)
    }
  }

  if (userLoading) {
    return (
      <div className="fixed inset-0 bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="text-4xl animate-pulse">🌐</div>
          <div className="text-white/40 text-sm">Loading Pulse…</div>
        </div>
      </div>
    )
  }

  return (
    <main className="fixed inset-0 bg-[#0a0a0f] overflow-hidden">
      {/* Map layer */}
      {MAPBOX_TOKEN ? (
        <RadarMap
          mapboxToken={MAPBOX_TOKEN}
          clusters={clusters}
          userLat={lat ?? undefined}
          userLng={lng ?? undefined}
          onClusterClick={handleClusterClick}
        />
      ) : (
        <MockMap clusters={clusters} onClusterClick={handleClusterClick} userLat={lat} userLng={lng} />
      )}

      {/* HUD overlay */}
      {user && (
        <RadarHUD
          clusters={clusters}
          userLat={lat ?? undefined}
          userLng={lng ?? undefined}
          currentActivity={mySignal ? {
            emoji: mySignal.emoji,
            type: mySignal.type,
            expiresAt: mySignal.expiresAt,
          } : null}
          userName={userName}
          onSignalClick={() => setShowSignalPicker(true)}
          onStopSignal={stopSignal}
          onOpenCluster={handleClusterClick}
        />
      )}

      {/* Loading room indicator */}
      {loadingRoom && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/40">
          <div className="glass px-5 py-4 rounded-2xl text-white/70 text-sm">Joining room…</div>
        </div>
      )}

      {/* Onboarding */}
      {!user && !userLoading && (
        <OnboardingFlow onComplete={handleOnboardingComplete} />
      )}

      {/* Activity signal picker */}
      {showSignalPicker && (
        <ActivitySignalPicker
          onSelect={handleSignalSelect}
          onClose={() => setShowSignalPicker(false)}
          currentActivity={mySignal?.type}
        />
      )}

      {/* Cluster popup */}
      {selectedCluster && !activeRoom && (
        <ClusterPopup
          cluster={selectedCluster}
          userLat={lat ?? undefined}
          userLng={lng ?? undefined}
          onJoinRoom={handleJoinRoom}
          onClose={() => setSelectedCluster(null)}
        />
      )}

      {/* Chat room */}
      {activeRoom && user && (
        <ChatRoom
          room={activeRoom}
          userId={user.id}
          userName={userName}
          onClose={() => setActiveRoom(null)}
        />
      )}
    </main>
  )
}

// Fallback mock map when no Mapbox token is configured
function MockMap({
  clusters,
  onClusterClick,
  userLat,
  userLng,
}: {
  clusters: ActivityCluster[]
  onClusterClick: (c: ActivityCluster) => void
  userLat: number | null
  userLng: number | null
}) {
  return (
    <div className="w-full h-full relative bg-[#0d0d18] flex items-center justify-center overflow-hidden">
      {/* Grid pattern */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: 'radial-gradient(circle at center, rgba(99,102,241,0.3) 0%, transparent 70%), linear-gradient(rgba(99,102,241,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.08) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 40px 40px, 40px 40px',
        }}
      />

      {/* User dot */}
      {userLat && (
        <div className="absolute" style={{ left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}>
          <div className="relative w-6 h-6">
            <div className="absolute inset-0 rounded-full bg-indigo-500/25 animate-ping" />
            <div className="absolute inset-1.5 rounded-full bg-indigo-500 border-2 border-white shadow-lg shadow-indigo-500/50" />
          </div>
        </div>
      )}

      {/* Cluster markers (demo positions) */}
      {clusters.map((c, i) => {
        const angle = (i / Math.max(clusters.length, 1)) * 2 * Math.PI
        const r = 80 + (i % 3) * 40
        const x = 50 + (r * Math.cos(angle)) / 4
        const y = 50 + (r * Math.sin(angle)) / 4
        return (
          <button
            key={c.id}
            onClick={() => onClusterClick(c)}
            className="absolute cluster-marker"
            style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
          >
            <div className="relative w-12 h-12">
              <div className="absolute inset-0 rounded-full bg-indigo-500/15 animate-ping" />
              <div className="absolute inset-2 rounded-full bg-[#0f0f19]/90 border border-indigo-400/40 shadow-lg shadow-indigo-500/20 flex flex-col items-center justify-center gap-0.5">
                <span className="text-base leading-none">{c.activity_emoji}</span>
                <span className="text-[9px] font-bold text-white/70">{c.participant_count}</span>
              </div>
            </div>
          </button>
        )
      })}

      {/* No Mapbox notice */}
      <div className="absolute bottom-24 left-0 right-0 flex justify-center pointer-events-none">
        <div className="glass px-3 py-1.5 rounded-full text-xs text-white/30">
          Add NEXT_PUBLIC_MAPBOX_TOKEN for live maps
        </div>
      </div>
    </div>
  )
}
