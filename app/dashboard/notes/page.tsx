import { NoteComposer } from '@/components/notes/note-composer'
import { NotesFilters } from '@/components/notes/notes-filters'
import { NotesList } from '@/components/notes/notes-list'
import { Card, CardContent } from '@/components/ui/card'
import { NOTES_LIMIT, parseNotesQuery, SUGGESTED_TAGS } from '@/lib/notes/query'
import { requirePageUser } from '@/lib/supabase/server'
import type { Note } from '@/lib/types/notes'

export default async function NotesPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
    const [params, { supabase, user }] = await Promise.all([searchParams, requirePageUser()])
    const query = parseNotesQuery(params)

    let notesQuery = supabase.from('notes').select('*').eq('user_id', user.id)
    notesQuery = query.view === 'deleted'
        ? notesQuery.not('deleted_at', 'is', null).order('deleted_at', { ascending: false })
        : notesQuery.is('deleted_at', null).order('pinned', { ascending: false }).order('created_at', { ascending: false })
    if (query.tag) notesQuery = notesQuery.eq('tag', query.tag)
    // Search text is sanitized in parseNotesQuery, so it cannot change the filter structure.
    if (query.q) notesQuery = notesQuery.or(`title.ilike.%${query.q}%,body.ilike.%${query.q}%`)

    const [notesResult, tagsResult] = await Promise.all([
        notesQuery.limit(NOTES_LIMIT),
        supabase.from('notes').select('tag').eq('user_id', user.id).is('deleted_at', null).not('tag', 'is', null).limit(2000),
    ])
    if (notesResult.error) throw new Error('Could not load your notes')

    const notes = (notesResult.data ?? []) as Note[]
    const usedTags = [...new Set((tagsResult.data ?? []).map((row) => row.tag as string))].sort()
    const filterTags = query.tag && !usedTags.includes(query.tag) ? [...usedTags, query.tag] : usedTags
    const tagOptions = [...new Set([...usedTags, ...SUGGESTED_TAGS])]
    const filtered = Boolean(query.q || query.tag)

    return (
        <div className="mx-auto max-w-3xl space-y-6">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">Notes</h1>
                <p className="mt-1 text-sm text-muted-foreground">Resume bullets, achievements, reminders, anything you don&apos;t want to forget.</p>
            </div>

            {query.view === 'active' && <NoteComposer tagOptions={tagOptions} />}

            <NotesFilters query={query} tags={filterTags} />

            {notes.length === 0 ? (
                <Card>
                    <CardContent className="py-10 text-center text-sm text-muted-foreground">
                        {filtered ? 'No notes match these filters.' : query.view === 'deleted' ? 'No deleted notes.' : 'No notes yet. Add your first one above.'}
                    </CardContent>
                </Card>
            ) : (
                <NotesList notes={notes} tagOptions={tagOptions} />
            )}

            {notes.length === NOTES_LIMIT && (
                <p className="text-center text-xs text-muted-foreground">Showing the first {NOTES_LIMIT} notes. Search or filter by tag to narrow it down.</p>
            )}
        </div>
    )
}
