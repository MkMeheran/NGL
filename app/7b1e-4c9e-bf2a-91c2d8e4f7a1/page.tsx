'use client'

import React, { useState } from 'react'
import { Shield, LogIn } from 'lucide-react'
import { useRouter } from 'next/navigation'




export default function AdminPage() {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async () => {
    setLoading(true)
    // 👉 এখানে future এ Google OAuth / NextAuth login হবে
    // এখন শুধু dummy redirect
    setTimeout(() => {
      setLoading(false)
      router.push('/admin/dashboard') // dedicated admin page
    }, 1000)
  }

  return (
    <div className="p-6 sm:p-8 max-w-3xl mx-auto bg-gray-950 min-h-screen text-cyan-300 font-mono flex flex-col items-center justify-center">
      {/* Header */}
      <h1 className="flex items-center text-3xl sm:text-4xl font-extrabold text-pink-500 tracking-wider mb-10">
        <Shield className="mr-2 text-cyan-400 w-8 h-8" />
        Admin Login
      </h1>

      {/* Login Button */}
      <button
        onClick={handleLogin}
        disabled={loading}
        className="flex items-center gap-2 px-6 py-3 bg-pink-600 text-white rounded-lg 
                   hover:bg-cyan-500 transition text-lg font-semibold disabled:opacity-50"
      >
        <LogIn className="w-5 h-5" />
        {loading ? 'Logging in...' : 'Login with Google'}
      </button>
    </div>
  )
}