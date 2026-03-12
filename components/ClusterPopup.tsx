'use client'

import { ActivityCluster } from '@/lib/supabase'
import { distanceMeters } from '@/lib/identity'

interface Props {
  cluster: ActivityCluster & { distance?: number }
  userLat?: number
  userLng?: number
  onJoinRoom: (cluster: ActivityCluster) => void
  onClose: () => void
}

export default function ClusterPopup({ cluster, userLat, userLng, onJoinRoom, onClose }: Props) {
  const distance = userLat && userLng
    ? Math.round(distanceMeters(userLat, userLng, cluster.lat, cluster.lng))
    : null

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center" onClick={onClose}>
      <div
        className="glass w-full max-w-md rounded-t-3xl p-5 pb-8 animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="text-4xl">{cluster.activity_emoji}</div>
            <div>
              <h2 className="text-xl font-bold text-white capitalize">{cluster.activity_type}</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-sm text-white/60">
                  {cluster.participant_count} {cluster.participant_count === 1 ? 'person' : 'people'}
                </span>
                {distance !== null && (
                  <>
                    <span className="text-white/20">·</span>
                    <span className="text-sm text-white/60">{distance < 1000 ? `${distance}m away` : `${(distance / 1000).toFixed(1)}km`}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-white/30 hover:text-white/60 text-2xl leading-none">&times;</button>
        </div>

        {/* Activity pulse visual */}
        <div className="relative flex items-center justify-center h-20 mb-4">
          <div className="absolute w-16 h-16 rounded-full bg-indigo-500/10 animate-ping" />
          <div className="absolute w-12 h-12 rounded-full bg-indigo-500/15 animate-ping [animation-delay:0.3s]" />
          <div className="w-8 h-8 rounded-full bg-indigo-500/30 border border-indigo-400/50 flex items-center justify-center text-base">
            {cluster.activity_emoji}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-white/30 mb-5">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          <span>Active now</span>
        </div>

        <button
          onClick={() => onJoinRoom(cluster)}
          className="w-full py-3.5 rounded-2xl bg-indigo-500 text-white font-semibold hover:bg-indigo-400 transition-colors"
        >
          Join Room
        </button>
      </div>
    </div>
  )
}
