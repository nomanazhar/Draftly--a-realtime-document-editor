import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { DocumentEditor } from '@/components/editor/document-editor'
import { updateDocument } from './actions'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Share } from 'lucide-react'
import Link from 'next/link'

interface PageProps {
  params: Promise<{ documentId: string }>
}

export default async function DocumentPage({ params }: PageProps) {
  const { documentId } = await params
  
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch document
  const { data: document, error } = await supabase
    .from('documents')
    .select('*')
    .eq('id', documentId)
    .single()

  if (error || !document) {
    redirect('/dashboard') // Or to a 404
  }

  // Determine permissions
  const isOwner = document.owner_id === user.id
  
  // If not owner, check if shared
  let isSharedWithUser = false
  if (!isOwner) {
    const { data: share } = await supabase
      .from('document_shares')
      .select('id')
      .eq('document_id', documentId)
      .eq('shared_with_user_id', user.id)
      .single()
      
    if (share) {
      isSharedWithUser = true
    }
  }

  // Security check: Only owner or shared users can access
  if (!isOwner && !isSharedWithUser) {
    redirect('/dashboard')
  }

  // Both owner and shared users have edit access for MVP
  const canEdit = isOwner || isSharedWithUser

  const handleSave = async (title: string, content: any) => {
    'use server'
    return await updateDocument(documentId, title, content)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/dashboard">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
        </Link>
        {isOwner && (
          <Link href={`/dashboard/${documentId}/share`}>
            <Button variant="outline" size="sm">
              <Share className="mr-2 h-4 w-4" />
              Share
            </Button>
          </Link>
        )}
      </div>

      <DocumentEditor
        documentId={documentId}
        initialTitle={document.title}
        initialContent={document.content_json}
        canEdit={canEdit}
        onSave={handleSave}
      />
    </div>
  )
}
