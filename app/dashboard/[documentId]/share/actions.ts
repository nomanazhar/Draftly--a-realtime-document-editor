'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function shareDocument(documentId: string, email: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Unauthorized' }
  }

  // Find the target user by email in profiles
  // Note: We need the profile table to have email to look them up
  const { data: targetProfile, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email)
    .single()

  if (profileError || !targetProfile) {
    return { error: 'User not found with that email.' }
  }

  if (targetProfile.id === user.id) {
    return { error: 'You cannot share a document with yourself.' }
  }

  // Create share record
  const { error: shareError } = await supabase
    .from('document_shares')
    .insert({
      document_id: documentId,
      shared_with_user_id: targetProfile.id,
    })

  if (shareError) {
    if (shareError.code === '23505') { // Unique constraint violation
      return { error: 'Document is already shared with this user.' }
    }
    return { error: shareError.message }
  }

  revalidatePath(`/dashboard/${documentId}/share`)
  return { success: true }
}

export async function removeShare(documentId: string, shareId: string) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('document_shares')
    .delete()
    .eq('id', shareId)
    .eq('document_id', documentId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/dashboard/${documentId}/share`)
  return { success: true }
}
