'use client'

import { useState, useEffect, useRef } from 'react'
import { fuzzyLocation } from '@/lib/identity'

export interface LocationState {
  lat: number | null
  lng: number | null
  error: string | null
  loading: boolean
}

export function useLocation(fuzzy = false) {
  const [state, setState] = useState<LocationState>({
    lat: null,
    lng: null,
    error: null,
    loading: true,
  })
  const watchRef = useRef<number | null>(null)

  useEffect(() => {
    if (!navigator.geolocation) {
      setState({ lat: null, lng: null, error: 'Geolocation not supported', loading: false })
      return
    }

    const options: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000,
    }

    const onSuccess = (pos: GeolocationPosition) => {
      let { latitude: lat, longitude: lng } = pos.coords
      if (fuzzy) {
        const f = fuzzyLocation(lat, lng)
        lat = f.lat
        lng = f.lng
      }
      setState({ lat, lng, error: null, loading: false })
    }

    const onError = (err: GeolocationPositionError) => {
      setState(prev => ({ ...prev, error: err.message, loading: false }))
    }

    // Single position to start fast
    navigator.geolocation.getCurrentPosition(onSuccess, onError, options)

    // Then watch for updates
    watchRef.current = navigator.geolocation.watchPosition(onSuccess, onError, options)

    return () => {
      if (watchRef.current !== null) {
        navigator.geolocation.clearWatch(watchRef.current)
      }
    }
  }, [fuzzy])

  return state
}
