// app/7b1e-4c9e-bf2a-91c2d8e4f7a1/[slug]/page.tsx

import AdminPanel from './AdminPanel'
import admins from '../../data/admins.json'

// 🔹 async function বানাও
export default async function AdminSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  // 🔹 params resolve করতে হবে
  const { slug } = await params

  const admin = admins.find((a) => a.slug === slug)

  if (!admin) {
    return (
      <div className="p-6 text-red-400 font-mono">
        <h1>Unauthorized</h1>
        <p>No admin found for slug: {slug}</p>
      </div>
    )
  }

  return (
    <div className="p-6 sm:p-8 max-w-6xl mx-auto bg-gray-950 min-h-screen text-cyan-300 font-mono">
      <h1 className="text-2xl sm:text-3xl text-center font-bold text-pink-500 mb-6">
        Admin Panel — {admin.name}
      </h1>
      <AdminPanel slug={admin.slug} />
    </div>
  )
}