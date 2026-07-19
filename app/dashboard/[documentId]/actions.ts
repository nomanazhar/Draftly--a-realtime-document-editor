'use server'

import { createClient } from '@/lib/supabase/server'

export async function updateDocument(documentId: string, title: string, contentJson: any) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Unauthorized' }
  }

  const { error } = await supabase
    .from('documents')
    .update({
      title,
      content_json: contentJson,
    })
    .eq('id', documentId)

  if (error) {
    console.error('Error updating document:', error)
    return { error: error.message }
  }

  return { success: true }
}
