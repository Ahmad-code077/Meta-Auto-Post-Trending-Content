'use client'

import { useState, useTransition } from 'react'
import { format } from 'date-fns'
import { ArchiveRestore, Pencil, Pin, PinOff, Trash2 } from 'lucide-react'
import { restoreNote, setNotePinned, softDeleteNote } from '@/app/actions/notes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ToastAction } from '@/components/ui/toast'
import { useToast } from '@/hooks/use-toast'
import type { Note } from '@/lib/types/notes'
import { cn } from '@/lib/utils'

const CLAMP_CHARS = 280
const CLAMP_LINES = 6

export function NoteCard({ note, onEdit }: { note: Note; onEdit: (note: Note) => void }) {
    const { toast } = useToast()
    const [expanded, setExpanded] = useState(false)
    const [isPending, startTransition] = useTransition()
    const deleted = note.deleted_at !== null
    const long = note.body.length > CLAMP_CHARS || note.body.split('\n').length > CLAMP_LINES

    const run = (action: () => Promise<{ success: boolean; message?: string }>, done?: () => void) =>
        startTransition(async () => {
            const result = await action()
            if (result.success) done?.()
            else toast({ title: 'Something went wrong', description: result.message, variant: 'destructive' })
        })

    const remove = () =>
        run(() => softDeleteNote(note.id), () =>
            toast({
                title: 'Note deleted',
                description: 'You can find it under Deleted.',
                action: (
                    <ToastAction altText="Undo delete" onClick={() => run(() => restoreNote(note.id))}>
                        Undo
                    </ToastAction>
                ),
            })
        )

    return (
        <Card className={cn('transition-opacity', isPending && 'opacity-60', note.pinned && !deleted && 'border-primary/40')}>
            <CardContent className="space-y-3 p-4">
                <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                        {note.title && <h3 className="break-words font-medium leading-snug text-foreground">{note.title}</h3>}
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            {note.pinned && !deleted && (
                                <span className="inline-flex items-center gap-1 text-primary">
                                    <Pin className="h-3 w-3" aria-hidden="true" />
                                    Pinned
                                </span>
                            )}
                            {note.tag && <Badge variant="secondary">#{note.tag}</Badge>}
                            <span>
                                {deleted ? `Deleted ${format(new Date(note.deleted_at!), 'MMM d, yyyy')}` : format(new Date(note.created_at), 'MMM d, yyyy')}
                            </span>
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center">
                        {deleted ? (
                            <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => restoreNote(note.id), () => toast({ title: 'Note restored' }))}>
                                <ArchiveRestore />
                                Restore
                            </Button>
                        ) : (
                            <>
                                <Button size="icon" variant="ghost" className="h-9 w-9" disabled={isPending} aria-label={note.pinned ? 'Unpin note' : 'Pin note'} onClick={() => run(() => setNotePinned(note.id, !note.pinned))}>
                                    {note.pinned ? <PinOff /> : <Pin />}
                                </Button>
                                <Button size="icon" variant="ghost" className="h-9 w-9" disabled={isPending} aria-label="Edit note" onClick={() => onEdit(note)}>
                                    <Pencil />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-9 w-9 text-destructive hover:text-destructive" disabled={isPending} aria-label="Delete note" onClick={remove}>
                                    <Trash2 />
                                </Button>
                            </>
                        )}
                    </div>
                </div>
                <p className={cn('whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground', long && !expanded && 'line-clamp-6')}>{note.body}</p>
                {long && (
                    <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setExpanded((v) => !v)}>
                        {expanded ? 'Show less' : 'Show more'}
                    </button>
                )}
            </CardContent>
        </Card>
    )
}
