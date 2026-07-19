import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { FileText, Plus, Upload } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  // Fetch owned documents
  const { data: ownedDocuments } = await supabase
    .from('documents')
    .select('*')
    .eq('owner_id', user.id)
    .order('updated_at', { ascending: false })

  // Fetch shared documents
  const { data: sharedDocuments } = await supabase
    .from('documents')
    .select(`
      *,
      profiles!documents_owner_id_fkey (name, email)
    `)
    .neq('owner_id', user.id) // Get docs shared with me where I'm not owner
    .order('updated_at', { ascending: false })

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <div className="flex items-center gap-2">
          {/* We will add client components for these buttons next */}
          <Link href="/dashboard/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Document
            </Button>
          </Link>
          <Link href="/dashboard/upload">
            <Button variant="outline">
              <Upload className="mr-2 h-4 w-4" />
              Upload
            </Button>
          </Link>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">My Documents</h2>
        {ownedDocuments && ownedDocuments.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ownedDocuments.map((doc) => (
              <Link href={`/dashboard/${doc.id}`} key={doc.id}>
                <Card className="hover:border-zinc-400 transition-colors cursor-pointer h-full">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FileText className="h-4 w-4 text-zinc-500" />
                      <span className="truncate">{doc.title || 'Untitled Document'}</span>
                    </CardTitle>
                    <CardDescription>
                      Updated {formatDistanceToNow(new Date(doc.updated_at), { addSuffix: true })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-zinc-500">Owned by You</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center p-8 border border-dashed rounded-lg bg-zinc-50 dark:bg-zinc-900">
            <p className="text-zinc-500">You don't have any documents yet.</p>
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Shared With Me</h2>
        {sharedDocuments && sharedDocuments.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sharedDocuments.map((doc) => (
              <Link href={`/dashboard/${doc.id}`} key={doc.id}>
                <Card className="hover:border-zinc-400 transition-colors cursor-pointer h-full">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FileText className="h-4 w-4 text-blue-500" />
                      <span className="truncate">{doc.title || 'Untitled Document'}</span>
                    </CardTitle>
                    <CardDescription>
                      Updated {formatDistanceToNow(new Date(doc.updated_at), { addSuffix: true })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-zinc-500 truncate">
                      Shared by {doc.profiles?.name || doc.profiles?.email || 'Someone'}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center p-8 border border-dashed rounded-lg bg-zinc-50 dark:bg-zinc-900">
            <p className="text-zinc-500">No documents have been shared with you.</p>
          </div>
        )}
      </div>
    </div>
  )
}
