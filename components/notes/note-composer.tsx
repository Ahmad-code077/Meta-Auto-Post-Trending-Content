'use client'

import { useState, useTransition } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { createNote } from '@/app/actions/notes'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { BODY_MAX, TITLE_MAX } from '@/lib/notes/query'
import { TagInput } from './tag-input'

export function NoteComposer({ tagOptions }: { tagOptions: string[] }) {
    const { toast } = useToast()
    const [title, setTitle] = useState('')
    const [body, setBody] = useState('')
    const [tag, setTag] = useState('')
    const [isSaving, startSaving] = useTransition()

    const save = () => {
        if (!body.trim()) {
            toast({ title: 'Write something in the note', variant: 'destructive' })
            return
        }
        startSaving(async () => {
            const result = await createNote({ title, body, tag })
            if (result.success) {
                setTitle('')
                setBody('')
                setTag('')
                toast({ title: 'Note saved' })
            } else {
                toast({ title: 'Could not save', description: result.message, variant: 'destructive' })
            }
        })
    }

    return (
        <Card>
            <CardContent className="space-y-3 pt-6">
                <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={TITLE_MAX} placeholder="Title (optional)" aria-label="Note title" />
                <Textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save()
                    }}
                    maxLength={BODY_MAX}
                    rows={4}
                    placeholder="Resume bullet, achievement, reminder, anything..."
                    aria-label="Note"
                    className="leading-relaxed"
                />
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="sm:w-56">
                        <TagInput id="new-note-tag" value={tag} onChange={setTag} options={tagOptions} />
                    </div>
                    <Button onClick={save} disabled={isSaving} className="sm:ml-auto">
                        {isSaving ? <Loader2 className="animate-spin" /> : <Plus />}
                        Add note
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}
