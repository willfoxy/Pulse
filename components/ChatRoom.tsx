'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { supabase, Room, Message } from '@/lib/supabase'
import { formatDistanceToNow } from 'date-fns'

interface Props {
  room: Room
  userId: string
  userName: string
  onClose: () => void
}

const EMOJI_REACTIONS = ['👍', '🔥', '😂', '❤️', '👀', '🎉']

export default function ChatRoom({ room, userId, userName, onClose }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [participantCount, setParticipantCount] = useState(room.participant_count)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  // Load existing messages
  useEffect(() => {
    supabase
      .from('messages')
      .select('*')
      .eq('room_id', room.id)
      .order('created_at', { ascending: true })
      .limit(100)
      .then(({ data }) => {
        if (data) setMessages(data as Message[])
        setTimeout(scrollToBottom, 100)
      })
  }, [room.id, scrollToBottom])

  // Subscribe to new messages
  useEffect(() => {
    const channel = supabase
      .channel(`room:${room.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `room_id=eq.${room.id}`,
      }, (payload) => {
        setMessages(prev => [...prev, payload.new as Message])
        setTimeout(scrollToBottom, 50)
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [room.id, scrollToBottom])

  async function sendMessage(content: string) {
    if (!content.trim() || sending) return
    setSending(true)
    const msg = content.trim()
    setInput('')

    await supabase.from('messages').insert({
      room_id: room.id,
      user_id: userId,
      anonymous_name: userName,
      content: msg,
    })
    setSending(false)
    inputRef.current?.focus()
  }

  async function sendReaction(emoji: string) {
    await sendMessage(emoji)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  const expiresIn = formatDistanceToNow(new Date(room.expires_at), { addSuffix: true })

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0a0a0f] animate-slide-up">
      {/* Header */}
      <div className="glass border-b border-white/8 px-4 pt-safe-top pb-3 flex items-center gap-3 shrink-0">
        <button
          onClick={onClose}
          className="text-white/50 hover:text-white/80 transition-colors p-1 -ml-1"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M19 12H5M5 12l7-7M5 12l7 7" />
          </svg>
        </button>
        <div className="text-2xl">{room.activity_emoji}</div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-white capitalize truncate">{room.activity_type}</div>
          <div className="text-xs text-white/40 flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span>{participantCount} in room</span>
            <span className="text-white/20">·</span>
            <span>expires {expiresIn}</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-center text-white/30 text-sm mt-8 space-y-2">
            <div className="text-3xl">{room.activity_emoji}</div>
            <p>Be the first to say something!</p>
          </div>
        )}
        {messages.map((msg, i) => {
          const isMe = msg.user_id === userId
          const prevMsg = messages[i - 1]
          const showName = !prevMsg || prevMsg.user_id !== msg.user_id

          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-fade-in`}>
              <div className={`max-w-[75%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                {showName && !isMe && (
                  <div className="text-xs text-white/30 mb-1 px-1">{msg.anonymous_name}</div>
                )}
                <div className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed break-words ${
                  isMe
                    ? 'bg-indigo-500 text-white rounded-br-sm'
                    : 'glass-light text-white/90 rounded-bl-sm'
                }`}>
                  {msg.content}
                </div>
                <div className="text-xs text-white/20 mt-0.5 px-1">
                  {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                </div>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* Emoji reactions */}
      <div className="px-4 py-2 flex gap-2 overflow-x-auto shrink-0">
        {EMOJI_REACTIONS.map(emoji => (
          <button
            key={emoji}
            onClick={() => sendReaction(emoji)}
            className="text-xl w-9 h-9 rounded-full bg-white/8 hover:bg-white/15 transition-colors shrink-0 flex items-center justify-center"
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="glass border-t border-white/8 px-4 py-3 pb-safe-bottom flex items-center gap-3 shrink-0">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Say something..."
          maxLength={500}
          className="flex-1 bg-white/8 border border-white/10 rounded-2xl px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-indigo-500/50 transition-colors"
        />
        <button
          onClick={() => sendMessage(input)}
          disabled={!input.trim() || sending}
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all ${
            input.trim()
              ? 'bg-indigo-500 hover:bg-indigo-400 text-white'
              : 'bg-white/8 text-white/20'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
          </svg>
        </button>
      </div>
    </div>
  )
}
