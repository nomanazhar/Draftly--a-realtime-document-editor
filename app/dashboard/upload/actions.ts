'use server'

import { createClient } from '@/lib/supabase/server'

export async function createDocumentFromText(title: string, text: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Unauthorized' }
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
      return { error: `Failed to create profile: ${profileError.message}` }
    }
  }

  // Simple parser: split by paragraphs
  const paragraphs = text.split('\n\n').filter(p => p.trim() !== '')
  
  const contentArray = paragraphs.length > 0 
    ? paragraphs.map(p => ({
        type: 'paragraph',
        content: [{ type: 'text', text: p.trim() }]
      }))
    : [{ type: 'paragraph' }] // Fallback empty paragraph

  const contentJson = {
    type: 'doc',
    content: contentArray
  }

  const { data, error } = await supabase
    .from('documents')
    .insert({
      owner_id: user.id,
      title: title || 'Imported Document',
      content_json: contentJson,
    })
    .select('id')
    .single()

  if (error) {
    return { error: error.message }
  }

  return { id: data.id }
}
