'use client'

import { useEffect, useRef, useCallback } from 'react'
import mapboxgl from 'mapbox-gl'
import { ActivityCluster } from '@/lib/supabase'

interface Props {
  mapboxToken: string
  clusters: ActivityCluster[]
  userLat?: number
  userLng?: number
  onClusterClick: (cluster: ActivityCluster) => void
}

export default function RadarMap({ mapboxToken, clusters, userLat, userLng, onClusterClick }: Props) {
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map())
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null)
  const initializedRef = useRef(false)

  // Init map
  useEffect(() => {
    if (!containerRef.current || initializedRef.current) return
    initializedRef.current = true

    mapboxgl.accessToken = mapboxToken

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: userLng && userLat ? [userLng, userLat] : [0, 20],
      zoom: userLat ? 15 : 2,
      pitchWithRotate: false,
      attributionControl: true,
    })

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      initializedRef.current = false
    }
  }, [mapboxToken]) // eslint-disable-line react-hooks/exhaustive-deps

  // Update user location marker
  useEffect(() => {
    if (!mapRef.current || !userLat || !userLng) return

    if (userMarkerRef.current) {
      userMarkerRef.current.setLngLat([userLng, userLat])
    } else {
      const el = document.createElement('div')
      el.className = 'relative flex items-center justify-center'
      el.innerHTML = `
        <div style="position:relative;width:24px;height:24px">
          <div style="position:absolute;inset:0;border-radius:50%;background:rgba(99,102,241,0.25);animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite"></div>
          <div style="position:absolute;inset:4px;border-radius:50%;background:#6366f1;border:2px solid white;box-shadow:0 0 12px rgba(99,102,241,0.6)"></div>
        </div>
      `
      userMarkerRef.current = new mapboxgl.Marker({ element: el, anchor: 'center' })
        .setLngLat([userLng, userLat])
        .addTo(mapRef.current)

      // Fly to user on first location
      mapRef.current.flyTo({ center: [userLng, userLat], zoom: 15, duration: 1500 })
    }
  }, [userLat, userLng])

  // Update cluster markers
  useEffect(() => {
    if (!mapRef.current) return

    const currentIds = new Set(clusters.map(c => c.id))

    // Remove stale markers
    markersRef.current.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        marker.remove()
        markersRef.current.delete(id)
      }
    })

    // Add / update markers
    clusters.forEach(cluster => {
      if (markersRef.current.has(cluster.id)) {
        const existing = markersRef.current.get(cluster.id)!
        existing.setLngLat([cluster.lng, cluster.lat])
        // Update count in label
        const el = existing.getElement()
        const countEl = el.querySelector('[data-count]')
        if (countEl) countEl.textContent = String(cluster.participant_count)
        return
      }

      const el = createClusterEl(cluster)
      el.addEventListener('click', () => onClusterClick(cluster))

      const marker = new mapboxgl.Marker({ element: el, anchor: 'center' })
        .setLngLat([cluster.lng, cluster.lat])
        .addTo(mapRef.current!)

      markersRef.current.set(cluster.id, marker)
    })
  }, [clusters, onClusterClick])

  return <div ref={containerRef} className="w-full h-full" />
}

function createClusterEl(cluster: ActivityCluster): HTMLElement {
  const el = document.createElement('div')
  el.className = 'cluster-marker'
  el.style.cssText = `
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
  `

  const size = Math.min(48 + cluster.participant_count * 4, 72)

  el.innerHTML = `
    <div style="
      position: relative;
      width: ${size}px;
      height: ${size}px;
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="
        position: absolute;
        inset: 0;
        border-radius: 50%;
        background: rgba(99,102,241,0.15);
        animation: ping 2s cubic-bezier(0,0,0.2,1) infinite;
      "></div>
      <div style="
        position: absolute;
        inset: 6px;
        border-radius: 50%;
        background: rgba(99,102,241,0.12);
        animation: ping 2s cubic-bezier(0,0,0.2,1) infinite;
        animation-delay: 0.4s;
      "></div>
      <div style="
        position: relative;
        width: ${size - 16}px;
        height: ${size - 16}px;
        border-radius: 50%;
        background: rgba(15,15,25,0.92);
        border: 1.5px solid rgba(99,102,241,0.5);
        box-shadow: 0 0 16px rgba(99,102,241,0.35);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1px;
      ">
        <span style="font-size:${size > 56 ? 20 : 16}px;line-height:1">${cluster.activity_emoji}</span>
        <span data-count style="
          font-size: 10px;
          font-weight: 700;
          color: rgba(255,255,255,0.8);
          line-height: 1;
        ">${cluster.participant_count}</span>
      </div>
    </div>
  `

  return el
}
