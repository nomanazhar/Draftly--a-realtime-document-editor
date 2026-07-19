import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { ShareForm } from './share-form'
import { removeShare } from './actions'

async function handleRemoveShare(documentId: string, shareId: string) {
  'use server'
  await removeShare(documentId, shareId)
}

interface PageProps {
  params: Promise<{ documentId: string }>
}

export default async function SharePage({ params }: PageProps) {
  const { documentId } = await params
  
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch document
  const { data: document, error } = await supabase
    .from('documents')
    .select('id, title, owner_id')
    .eq('id', documentId)
    .single()

  if (error || !document || document.owner_id !== user.id) {
    redirect('/dashboard') // Only owner can share
  }

  // Fetch existing shares
  const { data: shares } = await supabase
    .from('document_shares')
    .select(`
      id,
      profiles!document_shares_shared_with_user_id_fkey (name, email)
    `)
    .eq('document_id', documentId)

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <Link href={`/dashboard/${documentId}`}>
        <Button variant="ghost" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Document
        </Button>
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Share "{document.title || 'Untitled Document'}"</CardTitle>
          <CardDescription>Grant other users access to edit this document.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <ShareForm documentId={documentId} />

          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-zinc-500 uppercase tracking-wider">Current Access</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-900 rounded-lg">
                <div>
                  <p className="font-medium">You</p>
                  <p className="text-sm text-zinc-500">Owner</p>
                </div>
              </div>

              {shares?.map((share) => (
                <div key={share.id} className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-900 rounded-lg border">
                  <div>
                    <p className="font-medium">{share.profiles?.[0]?.name || 'User'}</p>
                    <p className="text-sm text-zinc-500">{share.profiles?.[0]?.email}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-zinc-500">Editor</span>
                    <form action={handleRemoveShare.bind(null, documentId, share.id)}>
                      <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </form>
                  </div>
                </div>
              ))}
              
              {shares?.length === 0 && (
                <p className="text-sm text-zinc-500 italic">Not shared with anyone yet.</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
