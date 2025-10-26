// app/admin/[slug]/AdminPanel.tsx
'use client'

import { ChevronUp, ChevronDown } from "lucide-react"
import React, { useState, useEffect, useCallback } from 'react'
import Cropper from 'react-easy-crop'
import { getCroppedImg } from './cropUtils'
import { v4 as uuidv4 } from 'uuid'
import { supabase } from '../../../lib/supabaseClient'

type Reply = {
  id: number
  slug: string
  message: { text: string; image_url?: string | null }
  created_at: string
}

const UI_CONFIG = {
  initialVisible: 6,
  loadStep: 6,
}

export default function AdminPanel({ slug }: { slug: string }) {
  // 🔹 সব useState এখানে থাকবে (component এর ভেতরে)
  const [replies, setReplies] = useState<Reply[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // Crop
  const [cropOpen, setCropOpen] = useState(false)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [aspect] = useState(16 / 9)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null)

  // Edit
  const [editing, setEditing] = useState<Reply | null>(null)
  const [status, setStatus] = useState('')

  // Filters & pagination
  const [dateFilter, setDateFilter] = useState<'latest' | 'today' | 'yesterday' | 'custom' | 'range'>('latest')
  const [customDate, setCustomDate] = useState('')
  const [rangeStart, setRangeStart] = useState('')
  const [rangeEnd, setRangeEnd] = useState('')
  const [visibleCount, setVisibleCount] = useState(UI_CONFIG.initialVisible)
  const [expanded, setExpanded] = useState<{ [id: number]: boolean }>({})

  // 🔹 fetchReplies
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
    else setReplies((data as Reply[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchReplies()
  }, [slug, dateFilter, customDate, rangeStart, rangeEnd])

  // File select
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setSelectedFile(f)
    setPreviewUrl(URL.createObjectURL(f))
    setCropOpen(true)
  }

  const onCropComplete = useCallback((_: any, croppedPixels: any) => {
    setCroppedAreaPixels(croppedPixels)
  }, [])

  // Upload cropped image
  const uploadCroppedFile = async (file: File, cropPixels: any) => {
    const croppedBlob = await getCroppedImg(URL.createObjectURL(file), cropPixels)
    if (!croppedBlob) throw new Error('Failed to crop image')

    const fileName = `${uuidv4()}-${file.name}`
    const { error: uploadError } = await supabase.storage
      .from('reply-images')
      .upload(fileName, croppedBlob as Blob, { upsert: true })

    if (uploadError) {
      console.error('Upload error', uploadError)
      throw uploadError
    }

    const { data } = supabase.storage.from('reply-images').getPublicUrl(fileName)
    return data.publicUrl
  }

  // Save new / update
  const handleSave = async () => {
    setStatus('Saving...')
    try {
      let imageUrl = editing?.message.image_url || null
      if (selectedFile && croppedAreaPixels) {
        imageUrl = await uploadCroppedFile(selectedFile, croppedAreaPixels)
      }

      if (editing) {
        const { error } = await supabase
          .from('replies')
          .update({ message: { text: message, image_url: imageUrl } })
          .eq('id', editing.id)
        if (error) throw error
        setStatus('Updated successfully')
      } else {
        const { error } = await supabase
          .from('replies')
          .insert([{ slug, message: { text: message, image_url: imageUrl } }])
        if (error) throw error
        setStatus('Added successfully')
      }

      setMessage('')
      setSelectedFile(null)
      setPreviewUrl(null)
      setCropOpen(false)
      setZoom(1)
      setCrop({ x: 0, y: 0 })
      setEditing(null)
      await fetchReplies()
    } catch (err) {
      console.error('Save error', err)
      setStatus('Error saving — check console')
    }
  }

  const startEdit = (r: Reply) => {
    setEditing(r)
    setMessage(r.message.text || '')
    setPreviewUrl(r.message.image_url || null)
    setSelectedFile(null)
    setCropOpen(false)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this reply?')) return
    const { error } = await supabase.from('replies').delete().eq('id', id)
    if (error) console.error('Delete error', error)
    else {
      setReplies((prev) => prev.filter((x) => x.id !== id))
      setStatus('Deleted')
    }
  }

  const cancelCrop = () => {
    setSelectedFile(null)
    setPreviewUrl(null)
    setCropOpen(false)
  }

  // ⬇️ এখান থেকে return block শুরু হবে
   return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto bg-gray-950 min-h-screen text-cyan-300 font-mono">
     

      {/* Upload Form */}
      <div className="bg-gray-900/80 border border-pink-600 rounded-xl p-4 mb-8">
        <textarea
          placeholder="Reply text"
          className="w-full bg-gray-950 text-cyan-300 border border-cyan-500 p-2 rounded mb-2 
                     focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm sm:text-base"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />

        <input
          type="file"
          accept="image/*"
          onChange={onFileChange}
          className="text-xs sm:text-sm text-pink-400 
                     file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 
                     file:bg-pink-600 file:text-white hover:file:bg-cyan-500"
        />

        {previewUrl && !cropOpen && (
          <div className="mt-3">
            <img
              src={previewUrl}
              alt="preview"
              className="w-full max-h-64 object-cover rounded border border-cyan-500"
            />
          </div>
        )}

        {/* Cropper */}
        {cropOpen && previewUrl && (
          <div className="mt-3 bg-gray-900 p-3 rounded border border-cyan-500">
            <div className="relative w-full h-48 sm:h-64 bg-black">
              <Cropper
                image={previewUrl}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            <div className="flex flex-col xs:flex-row gap-2 items-start xs:items-center mt-2">
              <label className="flex items-center gap-2 text-cyan-400 text-xs sm:text-sm">
                Zoom
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                />
              </label>
              <div className="flex gap-2">
                <button
                  className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-500 text-xs sm:text-sm"
                  onClick={() => setCropOpen(false)}
                >
                  Done
                </button>
                <button
                  className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-500 text-xs sm:text-sm"
                  onClick={cancelCrop}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-col xs:flex-row gap-2">
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-pink-600 text-white rounded hover:bg-cyan-500 transition text-sm"
          >
            {editing ? 'Update Reply' : 'Add Reply'}
          </button>
          {editing && (
            <button
              onClick={() => {
                setEditing(null)
                setMessage('')
                setPreviewUrl(null)
              }}
              className="px-3 py-2 bg-gray-800 text-cyan-300 rounded hover:bg-gray-700 text-sm"
            >
              Cancel Edit
            </button>
          )}
        </div>
        {status && <p className="mt-2 text-xs sm:text-sm text-cyan-400">{status}</p>}
      </div>

      {/* Date Filter */}
      <div className="flex flex-wrap gap-2 mb-6 items-center">
        <select
          className="bg-gray-900 border border-pink-500 text-cyan-300 rounded px-2 py-1 text-sm"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value as any)}
        >
          <option value="latest">Latest</option>
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="custom">Custom</option>
          <option value="range">Range</option>
        </select>
        {dateFilter === 'custom' && (
          <input
            type="date"
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
            className="bg-gray-900 border border-cyan-500 text-cyan-300 rounded px-2 py-1 text-sm"
          />
        )}
        {dateFilter === 'range' && (
          <>
            <input
              type="date"
              value={rangeStart}
              onChange={(e) => setRangeStart(e.target.value)}
              className="bg-gray-900 border border-cyan-500 text-cyan-300 rounded px-2 py-1 text-sm"
            />
            <input
              type="date"
              value={rangeEnd}
              onChange={(e) => setRangeEnd(e.target.value)}
              className="bg-gray-900 border border-cyan-500 text-cyan-300 rounded px-2 py-1 text-sm"
            />
          </>
        )}
      </div>

      {/* Uploaded list */}
      <div className="bg-gray-900/80 border border-cyan-500 rounded-xl p-3 sm:p-4 
                      shadow-[0_0_10px_#00ffff,0_0_15px_#ff00ff]">
        <h3 className="font-semibold mb-3 text-pink-400 tracking-wider text-sm sm:text-base">
          Uploaded Replies
        </h3>

        <div className="grid grid-cols-1 xs:grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {loading ? (
            <p className="text-cyan-400 animate-pulse">Loading...</p>
          ) : replies.length ? (
            replies.slice(0, visibleCount).map((r) => (
              <div
                key={r.id}
                className="p-3 border border-pink-600 rounded-lg bg-gray-950/80 
                           hover:shadow-[0_0_8px_#ff00ff,0_0_12px_#00ffff] transition"
              >
                {/* Image */}
                {r.message.image_url && (
                  <div className="w-full rounded overflow-hidden border border-cyan-500">
                    <img
                      src={r.message.image_url}
                      alt="reply"
                      className="w-full h-24 sm:h-28 md:h-32 lg:h-36 xl:h-40 object-cover"
                    />
                  </div>
                )}

                {/* Date/Time + Expand */}
                <div className="flex justify-between items-center mt-2">
                  <div className="text-[11px] sm:text-xs text-gray-400">
                    {new Date(r.created_at).toLocaleString()}
                  </div>
                  <button
                    onClick={() =>
                      setExpanded((prev) => ({ ...prev, [r.id]: !prev[r.id] }))
                    }
                    className="text-xs text-cyan-300 hover:text-pink-400 flex items-center"
                  >
                    {expanded[r.id] ? (
                      <>Collapse <ChevronUp className="ml-1 w-3 h-3" /></>
                    ) : (
                      <>Expand <ChevronDown className="ml-1 w-3 h-3" /></>
                    )}
                  </button>
                </div>

                {/* Expanded Section */}
                {expanded[r.id] && (
                  <div className="mt-3 space-y-2">
                    {r.message.text && (
                      <p className="text-xs sm:text-sm text-cyan-300 break-words">
                        {r.message.text}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <button
                        onClick={() => startEdit(r)}
                        className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-500 transition text-xs sm:text-sm"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(r.id)}
                        className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-500 transition text-xs sm:text-sm"
                      >
                        Delete
                      </button>
                      <button
                        className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-500 transition text-xs sm:text-sm"
                      >
                        Update                       </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-400">No replies yet</p>
          )}
        </div>

        {/* Load More */}
        {visibleCount < replies.length && (
          <div className="text-center mt-6">
            <button
              onClick={() => setVisibleCount(prev => prev + UI_CONFIG.loadStep)}
              className="px-4 py-2 bg-cyan-700 text-white rounded hover:bg-pink-600 transition text-sm sm:text-base"
            >
              Load More
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
