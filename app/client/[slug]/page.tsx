'use client'

import React, { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { supabase } from '../../../lib/supabaseClient'
import admins from '../../data/admins.json'
import { Orbitron } from "next/font/google"
import { 
  Sun, Calendar, Clock, MessageSquare, 
  Search, Copy, ChevronDown, ChevronUp, Tag 
} from "lucide-react"

const orbitron = Orbitron({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-orbitron" })

// 🔧 UI CONFIG JSON (এখানে সব define থাকবে)
const UI_CONFIG = {
  expandLineLimit: 120,   // কত character এর পর "Read More" আসবে
  initialVisibleReplies: 5, // প্রথমে কয়টা reply দেখাবে
  loadMoreStep: 5          // প্রতি বার Load More এ কয়টা করে বাড়বে
}

type Reply = {
  id: number
  slug: string
  message: { text: string; image_url?: string | null }
  created_at: string
  tags?: string[]
}

export default function ClientPage() {
  const pathname = usePathname()
  const slug = pathname?.split('/').pop() || ''

  const [adminExists, setAdminExists] = useState(true)
  const [replies, setReplies] = useState<Reply[]>([])
  const [loading, setLoading] = useState(false)

  // filters
  const [dateFilter, setDateFilter] = useState<'latest' | 'today' | 'yesterday' | 'custom' | 'range'>('latest')
  const [customDate, setCustomDate] = useState<string>('')
  const [rangeStart, setRangeStart] = useState<string>('')
  const [rangeEnd, setRangeEnd] = useState<string>('')

  // search
  const [searchTerm, setSearchTerm] = useState('')

  // pagination
  const [visibleCount, setVisibleCount] = useState(UI_CONFIG.initialVisibleReplies)

  // expand/collapse
  const [expanded, setExpanded] = useState<{ [key: number]: boolean }>({})

  useEffect(() => {
    const admin = admins.find((a) => a.slug === slug)
    if (!admin) {
      setAdminExists(false)
      return
    }

    const fetchReplies = async () => {
      setLoading(true)
      let query = supabase
        .from('replies')
        .select('*')
        .eq('slug', slug)
        .order('created_at', { ascending: false })

      const now = new Date()
      if (dateFilter === 'today') {
        const start = new Date(now); start.setHours(0,0,0,0)
        const end = new Date(now); end.setHours(23,59,59,999)
        query = query.gte('created_at', start.toISOString()).lte('created_at', end.toISOString())
      } else if (dateFilter === 'yesterday') {
        const start = new Date(now); start.setDate(start.getDate()-1); start.setHours(0,0,0,0)
        const end = new Date(now); end.setDate(end.getDate()-1); end.setHours(23,59,59,999)
        query = query.gte('created_at', start.toISOString()).lte('created_at', end.toISOString())
      } else if (dateFilter === 'custom' && customDate) {
        const start = new Date(customDate); start.setHours(0,0,0,0)
        const end = new Date(customDate); end.setHours(23,59,59,999)
        query = query.gte('created_at', start.toISOString()).lte('created_at', end.toISOString())
      } else if (dateFilter === 'range' && rangeStart && rangeEnd) {
        const start = new Date(rangeStart); start.setHours(0,0,0,0)
        const end = new Date(rangeEnd); end.setHours(23,59,59,999)
        query = query.gte('created_at', start.toISOString()).lte('created_at', end.toISOString())
      }

      const { data, error } = await query
      if (error) console.error(error)
      else setReplies(data as Reply[] || [])
      setLoading(false)
    }

    fetchReplies()
  }, [slug, dateFilter, customDate, rangeStart, rangeEnd])

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).replace(',', ' at')
  }

  const filteredReplies = replies.filter(r =>
    r.message.text?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (!adminExists) {
    return (
      <div className="p-6 max-w-4xl mx-auto text-center">
        <h1 className="text-3xl font-bold text-pink-500 font-mono tracking-wider drop-shadow-lg">
          Client Dashboard —
        </h1>
        <p className="text-gray-500 mt-4">No admin specified in URL.</p>
      </div>
    )
  }

 return (
  <div className={`p-6 max-w-6xl mx-auto bg-[#030712] min-h-screen ${orbitron.variable}`}>
    {/* Header */}
    <div className="relative mb-12 flex justify-between items-center">
      <h1 className="flex items-center text-3xl md:text-4xl font-extrabold text-pink-500 tracking-wider">
        <Sun className="mr-2 text-cyan-400 w-8 h-8" />NGL Replies
        <span className="ml-3 text-sm bg-cyan-700 text-white px-2 py-0.5 rounded-full">
          {filteredReplies.length}
        </span>
      </h1>
    </div>

    {/* Date Filter */}
    <div className="flex justify-end relative top-[-5rem] right-[0rem] mb-5 space-x-2">
      <Calendar className="text-cyan-400 w-5 h-5" />
      <select
        className="bg-gray-800 text-cyan-300 border border-pink-500 rounded px-2 py-1 text-lg"
        value={dateFilter}
        onChange={(e) => setDateFilter(e.target.value as any)}
      >
        <option value="latest">Latest</option>
        <option value="today">Today</option>
        <option value="yesterday">Yesterday</option>
        <option value="custom">Select Date</option>
        <option value="range">Date Range</option>
      </select>
      {dateFilter === 'custom' && (
        <input
          type="date"
          className="bg-gray-900 text-cyan-300 border border-pink-500 rounded px-2 py-1 text-sm"
          value={customDate}
          onChange={(e) => setCustomDate(e.target.value)}
        />
      )}
      {dateFilter === 'range' && (
        <>
          <input
            type="date"
            className="bg-gray-900 text-cyan-300 border border-pink-500 rounded px-2 py-1 text-sm"
            value={rangeStart}
            onChange={(e) => setRangeStart(e.target.value)}
          />
          <input
            type="date"
            className="bg-gray-900 text-cyan-300 border border-pink-500 rounded px-2 py-1 text-sm"
            value={rangeEnd}
            onChange={(e) => setRangeEnd(e.target.value)}
          />
        </>
      )}
    </div>

    {/* Loading */}
    {loading && (
      <p className="text-center text-cyan-400 animate-pulse font-bold text-lg">
        Loading replies...
      </p>
    )}

    {/* Replies */}
    {!loading && filteredReplies.length ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {filteredReplies.slice(0, visibleCount).map((r) => (
          <div
            key={r.id}
            className="flex flex-col bg-gray-800/70 border border-pink-600 rounded-xl 
                       transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] 
                       hover:shadow-[0_0_8px_#ff00ff,0_0_12px_#00ffff]"
          >
            {/* Image */}
            {r.message.image_url && (
              <div className="w-full h-40 sm:h-44 md:h-48 overflow-hidden rounded-xl border-b border-cyan-500">
                <img
                  src={r.message.image_url}
                  alt="Reply Image"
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
                  onClick={() => navigator.clipboard.writeText(r.message.text)}
                  className="flex items-center text-cyan-400 hover:text-pink-400"
                >
                  <Copy className="w-4 h-4 mr-1" /> Copy
                </button>
              )}
            </div>
          </div>
        ))}

        {/* Load More */}
        {visibleCount < filteredReplies.length && (
          <div className="col-span-full text-center mt-6">
            <button
              onClick={() => setVisibleCount(prev => prev + UI_CONFIG.loadMoreStep)}
              className="px-4 py-2 bg-cyan-700 text-white rounded hover:bg-pink-600 transition"
            >
              Load More
            </button>
          </div>
        )}
      </div>
    ) : (
      !loading && (
        <p className="text-center text-cyan-500 text-lg animate-pulse font-mono">
          No replies yet.
        </p>
      )
    )}
  </div>
)}