'use client'

import { useState } from 'react'
import { ACTIVITY_TYPES } from '@/lib/supabase'
import { generateAnonymousName } from '@/lib/identity'

interface Props {
  onComplete: (data: { name: string; interests: string[]; visibility: 'visible' | 'approximate' | 'invisible' }) => void
}

type Step = 'welcome' | 'location' | 'interests' | 'identity'

export default function OnboardingFlow({ onComplete }: Props) {
  const [step, setStep] = useState<Step>('welcome')
  const [interests, setInterests] = useState<string[]>([])
  const [visibility, setVisibility] = useState<'visible' | 'approximate' | 'invisible'>('visible')
  const [name] = useState(generateAnonymousName())
  const [locationGranted, setLocationGranted] = useState(false)

  function toggleInterest(type: string) {
    setInterests(prev =>
      prev.includes(type) ? prev.filter(i => i !== type) : [...prev, type]
    )
  }

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocationGranted(true)
      setStep('interests')
      return
    }
    navigator.geolocation.getCurrentPosition(
      () => { setLocationGranted(true); setStep('interests') },
      () => { setLocationGranted(false); setStep('interests') }
    )
  }

  function finish() {
    onComplete({ name, interests, visibility })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass w-full max-w-md rounded-t-3xl p-6 pb-8 animate-slide-up">

        {step === 'welcome' && (
          <div className="text-center space-y-6">
            <div className="text-5xl">🌐</div>
            <div>
              <h1 className="text-2xl font-bold text-white">Welcome to Pulse</h1>
              <p className="mt-2 text-sm text-white/60 leading-relaxed">
                Discover what&apos;s happening around you in real time. Join activity clusters,
                chat with nearby people, and find spontaneous meetups.
              </p>
            </div>
            <div className="space-y-2 text-left bg-white/5 rounded-2xl p-4">
              {[
                ['🔒', 'Your exact location is never shown'],
                ['👻', 'Ephemeral identity — no permanent profile'],
                ['⚡', 'Signals expire in 30–90 minutes'],
              ].map(([icon, text]) => (
                <div key={text} className="flex items-center gap-3 text-sm text-white/70">
                  <span>{icon}</span><span>{text}</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => setStep('location')}
              className="w-full py-3.5 rounded-2xl bg-indigo-500 text-white font-semibold text-base hover:bg-indigo-400 transition-colors"
            >
              Get Started
            </button>
          </div>
        )}

        {step === 'location' && (
          <div className="text-center space-y-6">
            <div className="text-5xl">📍</div>
            <div>
              <h2 className="text-xl font-bold text-white">Allow Location Access</h2>
              <p className="mt-2 text-sm text-white/60 leading-relaxed">
                Pulse needs your location to show nearby activity. Your exact position is
                never stored — we use a 100–200m fuzzy radius.
              </p>
            </div>
            <button
              onClick={requestLocation}
              className="w-full py-3.5 rounded-2xl bg-indigo-500 text-white font-semibold hover:bg-indigo-400 transition-colors"
            >
              Allow Location
            </button>
            <button
              onClick={() => setStep('interests')}
              className="w-full py-3 text-sm text-white/40 hover:text-white/60 transition-colors"
            >
              Skip for now
            </button>
          </div>
        )}

        {step === 'interests' && (
          <div className="space-y-5">
            <div className="text-center">
              <h2 className="text-xl font-bold text-white">What are you into?</h2>
              <p className="mt-1 text-sm text-white/50">Select activities you enjoy (optional)</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ACTIVITY_TYPES.map(a => (
                <button
                  key={a.type}
                  onClick={() => toggleInterest(a.type)}
                  className={`py-2.5 px-2 rounded-xl text-center transition-all text-sm ${
                    interests.includes(a.type)
                      ? 'bg-indigo-500/30 border border-indigo-400/60 text-white'
                      : 'bg-white/5 border border-white/10 text-white/60 hover:bg-white/10'
                  }`}
                >
                  <div className="text-xl">{a.emoji}</div>
                  <div className="text-xs mt-0.5 truncate">{a.label}</div>
                </button>
              ))}
            </div>
            <button
              onClick={() => setStep('identity')}
              className="w-full py-3.5 rounded-2xl bg-indigo-500 text-white font-semibold hover:bg-indigo-400 transition-colors"
            >
              Continue
            </button>
          </div>
        )}

        {step === 'identity' && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-xl font-bold text-white">Your Pulse Identity</h2>
              <p className="mt-1 text-sm text-white/50">A temporary name for this session</p>
            </div>
            <div className="bg-white/5 rounded-2xl p-4 text-center">
              <div className="text-2xl font-bold text-white">{name}</div>
              <div className="text-xs text-white/40 mt-1">Resets each time you open Pulse</div>
            </div>
            <div className="space-y-2">
              <div className="text-sm text-white/50 font-medium">Visibility</div>
              {[
                { value: 'visible' as const, label: 'Visible', desc: 'Show on the radar' },
                { value: 'approximate' as const, label: 'Approximate', desc: 'Fuzzy location only' },
                { value: 'invisible' as const, label: 'Invisible', desc: 'Browse only, no signal' },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setVisibility(opt.value)}
                  className={`w-full p-3 rounded-xl text-left flex items-center gap-3 transition-all ${
                    visibility === opt.value
                      ? 'bg-indigo-500/20 border border-indigo-400/50'
                      : 'bg-white/5 border border-transparent hover:bg-white/8'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    visibility === opt.value ? 'border-indigo-400' : 'border-white/30'
                  }`}>
                    {visibility === opt.value && <div className="w-2 h-2 rounded-full bg-indigo-400" />}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">{opt.label}</div>
                    <div className="text-xs text-white/40">{opt.desc}</div>
                  </div>
                </button>
              ))}
            </div>
            <button
              onClick={finish}
              className="w-full py-3.5 rounded-2xl bg-indigo-500 text-white font-semibold hover:bg-indigo-400 transition-colors"
            >
              Enter Pulse
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
