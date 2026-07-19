'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, X } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createDocumentFromText } from './actions'

export default function UploadPage() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      const extension = selectedFile.name.split('.').pop()?.toLowerCase()

      if (extension !== 'txt' && extension !== 'md') {
        setError('Only .txt and .md files are supported')
        setFile(null)
        return
      }

      // Limit to 5MB
      if (selectedFile.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB')
        setFile(null)
        return
      }

      setError(null)
      setFile(selectedFile)
    }
  }

  const handleClearFile = () => {
    setFile(null)
    setError(null)
  }

  const handleUpload = async () => {
    if (!file) return

    setIsUploading(true)
    setError(null)

    try {
      const text = await file.text()
      const title = file.name.replace(/\.[^/.]+$/, '') // Remove extension for title
      
      const result = await createDocumentFromText(title, text)
      
      if (result.error) {
        setError(result.error)
      } else if (result.id) {
        router.push(`/dashboard/${result.id}`)
      }
    } catch (err) {
      setError('Failed to read file')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto mt-12">
      <Link href="/dashboard">
        <Button variant="ghost" size="sm" className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>Import Document</CardTitle>
          <CardDescription>Upload a .txt or .md file to create a new document.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="file">Select File</Label>
            <div className="flex gap-2">
              <Input
                id="file"
                type="file"
                accept=".txt,.md"
                onChange={handleFileChange}
                disabled={isUploading}
                className="flex-1"
              />
              {file && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleClearFile}
                  disabled={isUploading}
                  title="Clear file"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            {file && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Selected: {file.name}
              </p>
            )}
          </div>
          {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
          <Button
            className="w-full"
            onClick={handleUpload}
            disabled={!file || isUploading}
          >
            {isUploading ? 'Importing...' : 'Import'}
          </Button>
          <Button
            className="w-full"
            variant="ghost"
            onClick={() => router.push('/dashboard')}
            disabled={isUploading}
          >
            Cancel
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
