'use client'

import { useState, useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { updateNote } from '@/app/actions/notes'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { BODY_MAX, TITLE_MAX } from '@/lib/notes/query'
import type { Note } from '@/lib/types/notes'
import { TagInput } from './tag-input'

// Full-screen below sm, matching the idea editor, so longer notes are comfortable to edit on a phone.
export function NoteEditDialog({ note, tagOptions, onOpenChange }: { note: Note | null; tagOptions: string[]; onOpenChange: (open: boolean) => void }) {
    return (
        <Dialog open={note !== null} onOpenChange={onOpenChange}>
            <DialogContent className="flex h-screen w-screen max-w-none flex-col rounded-none sm:h-auto sm:max-h-[85vh] sm:w-full sm:max-w-lg sm:rounded-lg">
                <DialogHeader>
                    <DialogTitle>Edit note</DialogTitle>
                </DialogHeader>
                {note && <NoteEditForm key={note.id} note={note} tagOptions={tagOptions} onOpenChange={onOpenChange} />}
            </DialogContent>
        </Dialog>
    )
}

function NoteEditForm({ note, tagOptions, onOpenChange }: { note: Note; tagOptions: string[]; onOpenChange: (open: boolean) => void }) {
    const { toast } = useToast()
    const [title, setTitle] = useState(note.title ?? '')
    const [body, setBody] = useState(note.body)
    const [tag, setTag] = useState(note.tag ?? '')
    const [isSaving, startSaving] = useTransition()

    const save = () => {
        if (!body.trim()) {
            toast({ title: 'Write something in the note', variant: 'destructive' })
            return
        }
        startSaving(async () => {
            const result = await updateNote(note.id, { title, body, tag })
            if (result.success) onOpenChange(false)
            else toast({ title: 'Could not save', description: result.message, variant: 'destructive' })
        })
    }

    return (
        <>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto">
                <div className="space-y-2">
                    <Label htmlFor="note-title">Title</Label>
                    <Input id="note-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={TITLE_MAX} placeholder="Optional" />
                </div>
                <div className="flex flex-1 flex-col gap-2">
                    <Label htmlFor="note-body">Note</Label>
                    <Textarea id="note-body" value={body} onChange={(e) => setBody(e.target.value)} rows={10} maxLength={BODY_MAX} className="flex-1 resize-none leading-relaxed" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="note-tag">Tag</Label>
                    <TagInput id="note-tag" value={tag} onChange={setTag} options={tagOptions} />
                </div>
            </div>
            <DialogFooter className="flex-row justify-end gap-2 border-t pt-4">
                <Button variant="ghost" onClick={() => onOpenChange(false)}>
                    Cancel
                </Button>
                <Button onClick={save} disabled={isSaving}>
                    {isSaving && <Loader2 className="animate-spin" />}
                    Save
                </Button>
            </DialogFooter>
        </>
    )
}
