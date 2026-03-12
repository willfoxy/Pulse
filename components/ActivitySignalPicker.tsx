'use client'

import { useState } from 'react'
import { ACTIVITY_TYPES, ActivityType } from '@/lib/supabase'

interface Props {
  onSelect: (activity: ActivityType, durationMinutes: number) => void
  onClose: () => void
  currentActivity?: string
}

const DURATIONS = [
  { label: '30 min', value: 30 },
  { label: '1 hour', value: 60 },
  { label: '90 min', value: 90 },
]

export default function ActivitySignalPicker({ onSelect, onClose, currentActivity }: Props) {
  const [selected, setSelected] = useState<ActivityType | null>(null)
  const [duration, setDuration] = useState(60)

  function broadcast() {
    if (!selected) return
    onSelect(selected, duration)
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center" onClick={onClose}>
      <div
        className="glass w-full max-w-md rounded-t-3xl p-5 pb-8 animate-slide-up space-y-5"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Broadcast a Signal</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white/70 text-2xl leading-none">&times;</button>
        </div>

        <div>
          <div className="text-xs text-white/40 font-medium mb-2 uppercase tracking-wider">What are you doing?</div>
          <div className="grid grid-cols-4 gap-2">
            {ACTIVITY_TYPES.map(a => (
              <button
                key={a.type}
                onClick={() => setSelected(a)}
                className={`p-2.5 rounded-xl text-center transition-all ${
                  selected?.type === a.type
                    ? 'bg-indigo-500/30 border border-indigo-400/60 scale-105'
                    : 'bg-white/5 border border-white/8 hover:bg-white/10'
                }`}
              >
                <div className="text-2xl">{a.emoji}</div>
                <div className="text-xs text-white/60 mt-0.5 truncate">{a.label}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-white/40 font-medium mb-2 uppercase tracking-wider">How long?</div>
          <div className="flex gap-2">
            {DURATIONS.map(d => (
              <button
                key={d.value}
                onClick={() => setDuration(d.value)}
                className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                  duration === d.value
                    ? 'bg-indigo-500/30 border border-indigo-400/60 text-white'
                    : 'bg-white/5 border border-white/8 text-white/50 hover:bg-white/10'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {selected && (
          <div className="bg-white/5 rounded-xl p-3 text-sm text-white/60">
            <span className="text-white/80">Broadcasting:</span>{' '}
            <span>{selected.emoji} {selected.label}</span>{' '}
            <span className="text-white/40">for {DURATIONS.find(d => d.value === duration)?.label}</span>
          </div>
        )}

        <button
          onClick={broadcast}
          disabled={!selected}
          className={`w-full py-3.5 rounded-2xl font-semibold text-base transition-all ${
            selected
              ? 'bg-indigo-500 text-white hover:bg-indigo-400'
              : 'bg-white/10 text-white/30 cursor-not-allowed'
          }`}
        >
          {currentActivity ? 'Update Signal' : 'Go Live'}
        </button>
      </div>
    </div>
  )
}
