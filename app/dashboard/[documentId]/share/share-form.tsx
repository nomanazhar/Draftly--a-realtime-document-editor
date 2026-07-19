'use client'

import { useState } from 'react'
import { shareDocument } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function ShareForm({ documentId }: { documentId: string }) {
  const [isSharing, setIsSharing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSharing(true)
    setError(null)
    
    const formData = new FormData(event.currentTarget)
    const email = formData.get('email') as string
    
    const result = await shareDocument(documentId, email)
      
    if (result.error) {
      setError(result.error)
    } else {
      // Clear input on success
      (event.target as HTMLFormElement).reset()
    }
    
    setIsSharing(false)
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col sm:flex-row items-end gap-4">
      <div className="space-y-2 flex-1 w-full">
        <Label htmlFor="email">User Email</Label>
        <Input 
          id="email" 
          name="email" 
          type="email" 
          placeholder="colleague@example.com" 
          required 
          disabled={isSharing}
        />
      </div>
      <Button type="submit" disabled={isSharing} className="w-full sm:w-auto">
        {isSharing ? 'Sharing...' : 'Share Document'}
      </Button>
      {error && <p className="text-sm text-red-500 font-medium absolute mt-16">{error}</p>}
    </form>
  )
}
