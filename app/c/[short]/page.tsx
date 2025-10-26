import { redirect } from 'next/navigation'
import clients from '../../data/clients.json'

export default async function ClientRedirect({ params }: { params: Promise<{ short: string }> }) {
  const { short } = await params   // ✅ unwrap Promise

  console.log("👉 short =", short)

  const client = clients.find(c => c.short === short)

  if (!client) {
    return <div className="p-6 text-red-400">Invalid short link: {short}</div>
  }

  redirect(`/client/${client.slug}`)
}