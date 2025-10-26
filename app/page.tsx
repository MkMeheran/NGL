'use client'

import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import admins from './data/admins.json'
import { Users, Clock, Copy } from 'lucide-react'

type Reply = {
  id: number
  slug: string
  message: { text: string; image_url?: string | null }
  created_at: string
}

type Admin = {
  name: string
  slug: string
}

export default function HomePage() {
  const [selectedAdmin, setSelectedAdmin] = useState<Admin>(admins[0])
  const [replies, setReplies] = useState<Reply[]>([])
  const [loading, setLoading] = useState(false)

  const fetchReplies = async (slug: string) => {
    setLoading(true)
    const { data, error } = await supabase
      .from('replies')
      .select('*')
      .eq('slug', slug)
      .order('created_at', { ascending: false })

    if (error) console.error(error)
    else setReplies((data as Reply[]) || [])

    setLoading(false)
  }

  useEffect(() => {
    fetchReplies(selectedAdmin.slug)
  }, [selectedAdmin])

  const formatDate = (d: string) =>
    new Date(d).toLocaleString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  return (
    <div className="p-6 sm:p-8 max-w-6xl mx-auto bg-gray-950 min-h-screen text-cyan-300 font-mono">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="flex items-center text-2xl sm:text-3xl md:text-4xl font-extrabold text-pink-500 tracking-wider">
          <Users className="mr-2 text-cyan-400 w-7 h-7 sm:w-8 sm:h-8" />
          Client View
        </h1>
        <span className="text-xs sm:text-sm text-gray-400">
          Total Admins: {admins.length}
        </span>
      </div>

      {/* Admin selector */}
      <div className="mb-10">
        <label
          htmlFor="admin-select"
          className="block mb-2 text-sm sm:text-base font-semibold text-cyan-400"
        >
          Select Admin
        </label>
        <select
          id="admin-select"
          value={selectedAdmin.slug}
          onChange={(e) => {
            const admin = admins.find((a) => a.slug === e.target.value)
            if (admin) setSelectedAdmin(admin)
          }}
          className="w-full sm:w-64 bg-gray-900 border border-pink-500 text-cyan-300 rounded px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-cyan-500"
        >
          {admins.map((a) => (
            <option key={a.slug} value={a.slug}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {/* Replies */}
      {loading ? (
        <p className="text-center text-cyan-400 animate-pulse font-bold text-lg">
          Loading replies...
        </p>
      ) : replies.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {replies.map((r) => (
            <div
              key={r.id}
              className="flex flex-col bg-gray-800/70 border border-pink-600 rounded-xl 
                         transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] 
                         hover:shadow-[0_0_8px_#ff00ff,0_0_12px_#00ffff]"
            >
              {/* Image */}
              {r.message.image_url && (
                <div className="w-full h-40 sm:h-44 md:h-48 overflow-hidden border-b border-cyan-500">
                  <img
                    src={r.message.image_url}
                    alt="reply"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Text Placeholder */}
              <div className="flex-1 p-3 h-28 sm:h-32 md:h-36 overflow-y-auto overflow-x-hidden 
                              text-xs sm:text-sm text-cyan-200 font-mono break-words">
                {r.message.text || 'No reply text available'}
              </div>

              {/* Utility Bar */}
              <div className="flex justify-between items-center px-3 py-2 border-t border-gray-700 text-xs sm:text-sm">
                <div className="flex items-center text-pink-400">
                  <Clock className="mr-1 w-4 h-4" /> {formatDate(r.created_at)}
                </div>
                {r.message.text && (
                  <button
                    onClick={() => handleCopy(r.message.text)}
                    className="flex items-center text-cyan-400 hover:text-pink-400"
                  >
                    <Copy className="w-4 h-4 mr-1" /> Copy
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-cyan-500 text-lg animate-pulse font-mono">
          No replies yet.
        </p>
      )}
    </div>
  )
}