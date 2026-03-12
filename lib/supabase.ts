import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type VisibilityMode = 'visible' | 'approximate' | 'invisible'

export type ActivityType = {
  type: string
  emoji: string
  label: string
}

export const ACTIVITY_TYPES: ActivityType[] = [
  { type: 'drinks', emoji: '🍻', label: 'Drinks' },
  { type: 'coffee', emoji: '☕', label: 'Working / Coffee' },
  { type: 'tennis', emoji: '🎾', label: 'Tennis' },
  { type: 'running', emoji: '🏃', label: 'Running' },
  { type: 'music', emoji: '🎵', label: 'Live Music' },
  { type: 'food', emoji: '🍕', label: 'Food' },
  { type: 'boardgames', emoji: '🎲', label: 'Board Games' },
  { type: 'cycling', emoji: '🚴', label: 'Cycling' },
  { type: 'yoga', emoji: '🧘', label: 'Yoga' },
  { type: 'studying', emoji: '📚', label: 'Studying' },
  { type: 'shopping', emoji: '🛍️', label: 'Shopping' },
  { type: 'exploring', emoji: '🗺️', label: 'Exploring' },
]

export interface User {
  id: string
  anonymous_name: string
  visibility_mode: VisibilityMode
  interests: string[]
  created_at: string
}

export interface Presence {
  id: string
  user_id: string
  lat: number
  lng: number
  activity_type: string
  activity_emoji: string
  expires_at: string
  created_at: string
}

export interface ActivityCluster {
  id: string
  activity_type: string
  activity_emoji: string
  lat: number
  lng: number
  participant_count: number
  created_at: string
  updated_at: string
}

export interface Room {
  id: string
  cluster_id: string
  activity_type: string
  activity_emoji: string
  lat: number
  lng: number
  participant_count: number
  created_at: string
  expires_at: string
}

export interface Message {
  id: string
  room_id: string
  user_id: string
  anonymous_name: string
  content: string
  created_at: string
}

export interface PulseEvent {
  id: string
  creator_id: string
  activity_type: string
  activity_emoji: string
  title: string
  lat: number
  lng: number
  start_time: string
  max_participants: number
  current_participants: number
  expires_at: string
  created_at: string
}
