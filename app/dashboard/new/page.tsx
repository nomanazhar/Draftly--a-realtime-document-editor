import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function NewDocumentPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Ensure user has a profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .single()

  if (!profile) {
    // Create profile if it doesn't exist
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name || null,
      })

    if (profileError) {
      console.error('Failed to create profile:', profileError)
      redirect('/dashboard')
    }
  }

  // Create a new blank document
  const { data: doc, error } = await supabase
    .from('documents')
    .insert({
      owner_id: user.id,
      title: 'Untitled Document',
      content_json: { type: 'doc', content: [{ type: 'paragraph' }] },
    })
    .select('id')
    .single()

  if (error || !doc) {
    // If creation fails, return to dashboard
    console.error('Failed to create document:', error)
    redirect('/dashboard')
  }

  // Redirect to the new document's editor
  redirect(`/dashboard/${doc.id}`)
}
