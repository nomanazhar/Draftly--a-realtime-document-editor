'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Placeholder } from '@tiptap/extension-placeholder'
import { useCallback, useEffect, useState } from 'react'
import { useDebounce } from '@/hooks/use-debounce'
import { EditorToolbar } from './editor-toolbar'

interface DocumentEditorProps {
  documentId: string
  initialTitle: string
  initialContent: any
  canEdit: boolean
  onSave: (title: string, content: any) => Promise<{ error?: string }>
}

export function DocumentEditor({ documentId, initialTitle, initialContent, canEdit, onSave }: DocumentEditorProps) {
  const [title, setTitle] = useState(initialTitle)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved')
  const [content, setContent] = useState(initialContent)

  const debouncedTitle = useDebounce(title, 800)
  const debouncedContent = useDebounce(content, 800)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Start typing here...',
      }),
    ],
    content: initialContent,
    editable: canEdit,
    onUpdate: ({ editor }) => {
      setContent(editor.getJSON())
      setSaveStatus('saving')
    },
  })

  // Autosave effect
  useEffect(() => {
    // Skip initial render or when unchanged
    if (debouncedTitle === initialTitle && JSON.stringify(debouncedContent) === JSON.stringify(initialContent)) {
      return
    }

    if (!canEdit) return

    const save = async () => {
      setSaveStatus('saving')
      const result = await onSave(debouncedTitle, debouncedContent)
      if (result.error) {
        setSaveStatus('error')
      } else {
        setSaveStatus('saved')
      }
    }

    save()
  }, [debouncedTitle, debouncedContent, canEdit]) // Don't include onSave to avoid loops if not memoized

  if (!editor) {
    return null
  }

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)] max-w-4xl mx-auto bg-white dark:bg-zinc-950 border rounded-lg shadow-sm">
      <div className="flex items-center justify-between p-4 border-b">
        <input
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value)
            setSaveStatus('saving')
          }}
          disabled={!canEdit}
          className="text-2xl font-bold bg-transparent border-none focus:outline-none focus:ring-0 w-full"
          placeholder="Document Title"
        />
        <div className="flex items-center gap-4 text-sm text-zinc-500 min-w-max">
          {saveStatus === 'saving' && <span className="animate-pulse">Saving...</span>}
          {saveStatus === 'saved' && <span>Saved</span>}
          {saveStatus === 'error' && <span className="text-red-500">Error saving</span>}
        </div>
      </div>
      
      {canEdit && <EditorToolbar editor={editor} />}
      
      <div className="flex-1 overflow-y-auto p-8 prose prose-zinc dark:prose-invert max-w-none [&_.ProseMirror]:min-h-full [&_.ProseMirror]:caret-blue-500 [&_.ProseMirror]:outline-none [&_::selection]:bg-blue-500/30 [&_::-moz-selection]:bg-blue-500/30">
        <EditorContent editor={editor} className="cursor-pointer" />
      </div>
    </div>
  )
}
