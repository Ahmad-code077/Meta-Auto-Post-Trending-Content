'use client'

import { useState } from 'react'
import type { Note } from '@/lib/types/notes'
import { NoteCard } from './note-card'
import { NoteEditDialog } from './note-edit-dialog'

export function NotesList({ notes, tagOptions }: { notes: Note[]; tagOptions: string[] }) {
    const [editing, setEditing] = useState<Note | null>(null)

    return (
        <>
            <div className="space-y-3">
                {notes.map((note) => (
                    <NoteCard key={note.id} note={note} onEdit={setEditing} />
                ))}
            </div>
            <NoteEditDialog note={editing} tagOptions={tagOptions} onOpenChange={(open) => !open && setEditing(null)} />
        </>
    )
}
