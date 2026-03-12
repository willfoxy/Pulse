'use client'

import { ActivityCluster } from '@/lib/supabase'
import { distanceMeters } from '@/lib/identity'

interface Props {
  clusters: ActivityCluster[]
  userLat?: number
  userLng?: number
  currentActivity?: { emoji: string; type: string; expiresAt: string } | null
  userName: string
  onSignalClick: () => void
  onStopSignal: () => void
  onOpenCluster: (cluster: ActivityCluster) => void
}

export default function RadarHUD({
  clusters,
  userLat,
  userLng,
  currentActivity,
  userName,
  onSignalClick,
  onStopSignal,
  onOpenCluster,
}: Props) {
  // Sort clusters by distance
  const sorted = [...clusters]
    .map(c => ({
      ...c,
      distance: userLat && userLng ? distanceMeters(userLat, userLng, c.lat, c.lng) : Infinity,
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 5)

  return (
    <>
      {/* Top bar - identity + signal status */}
      <div className="absolute top-4 left-4 right-4 flex items-center gap-2 z-10 pointer-events-none">
        <div className="glass px-3 py-2 rounded-2xl flex items-center gap-2 text-sm pointer-events-auto">
          <div className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
          <span className="text-white/70 font-medium">{userName}</span>
        </div>
        {currentActivity && (
          <div className="glass px-3 py-2 rounded-2xl flex items-center gap-2 text-sm pointer-events-auto animate-fade-in">
            <span>{currentActivity.emoji}</span>
            <span className="text-white/70 capitalize">{currentActivity.type}</span>
            <button
              onClick={onStopSignal}
              className="text-white/30 hover:text-red-400 transition-colors ml-1 text-base leading-none"
              title="Stop broadcasting"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Nearby activity feed - left side */}
      {sorted.length > 0 && (
        <div className="absolute left-4 top-20 z-10 space-y-2 max-w-[180px] pointer-events-none">
          {sorted.map(c => (
            <button
              key={c.id}
              onClick={() => onOpenCluster(c)}
              className="glass-light px-3 py-2 rounded-xl flex items-center gap-2 text-xs pointer-events-auto hover:bg-white/15 transition-colors w-full text-left animate-fade-in"
            >
              <span className="text-base shrink-0">{c.activity_emoji}</span>
              <div className="min-w-0">
                <div className="text-white/80 font-medium capitalize truncate">{c.activity_type}</div>
                <div className="text-white/40">
                  {c.participant_count}p
                  {c.distance !== Infinity && ` · ${c.distance < 1000 ? `${Math.round(c.distance)}m` : `${(c.distance / 1000).toFixed(1)}km`}`}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Bottom controls */}
      <div className="absolute bottom-6 left-0 right-0 flex justify-center z-10 px-4">
        <button
          onClick={onSignalClick}
          className={`flex items-center gap-2.5 px-6 py-3.5 rounded-full font-semibold text-sm transition-all shadow-lg ${
            currentActivity
              ? 'bg-indigo-500/20 border border-indigo-400/40 text-white hover:bg-indigo-500/30 animate-glow'
              : 'bg-indigo-500 text-white hover:bg-indigo-400 shadow-indigo-500/30'
          }`}
        >
          {currentActivity ? (
            <>
              <span>{currentActivity.emoji}</span>
              <span>Change Signal</span>
            </>
          ) : (
            <>
              <span className="text-lg">⚡</span>
              <span>Broadcast Signal</span>
            </>
          )}
        </button>
      </div>

      {/* Radar label when no clusters */}
      {clusters.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="text-center space-y-2 opacity-40">
            <div className="text-4xl">📡</div>
            <p className="text-sm text-white/60">No activity nearby yet</p>
            <p className="text-xs text-white/40">Broadcast a signal to get started</p>
          </div>
        </div>
      )}
    </>
  )
}
