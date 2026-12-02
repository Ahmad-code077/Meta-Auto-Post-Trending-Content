import { sanitizeSearch } from '@/lib/applications/list'

export const NOTES_PATH = '/dashboard/notes'
export const NOTES_LIMIT = 500
export const TITLE_MAX = 200
export const BODY_MAX = 20000
export const TAG_MAX = 40
export const SUGGESTED_TAGS = ['resume', 'achievement', 'reminder']

export type NotesView = 'active' | 'deleted'

export interface NotesQuery {
    q: string
    tag: string | null
    view: NotesView
}

export interface NoteInput {
    title: string | null
    body: string
    tag: string | null
}

type RawParams = Record<string, string | string[] | undefined>

export function normalizeTag(value: string | null | undefined): string | null {
    const tag = (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, TAG_MAX).trim()
    return tag || null
}

export function parseNotesQuery(params: RawParams): NotesQuery {
    const first = (key: string): string | undefined => {
        const value = params[key]
        return Array.isArray(value) ? value[0] : value
    }
    return {
        q: sanitizeSearch(first('q') ?? ''),
        tag: normalizeTag(first('tag')),
        view: first('view') === 'deleted' ? 'deleted' : 'active',
    }
}

export function buildNotesHref(query: NotesQuery, changes: Partial<NotesQuery> = {}): string {
    const next = { ...query, ...changes }
    const params = new URLSearchParams()
    if (next.q) params.set('q', next.q)
    if (next.tag) params.set('tag', next.tag)
    if (next.view === 'deleted') params.set('view', 'deleted')
    const search = params.toString()
    return search ? `${NOTES_PATH}?${search}` : NOTES_PATH
}

export function validateNoteInput(input: { title?: string | null; body?: string; tag?: string | null }):
    | { ok: true; value: NoteInput }
    | { ok: false; message: string } {
    const body = (input.body ?? '').trim()
    if (!body) return { ok: false, message: 'Write something in the note' }
    if (body.length > BODY_MAX) return { ok: false, message: `Notes can be up to ${BODY_MAX} characters` }

    const title = (input.title ?? '').trim()
    if (title.length > TITLE_MAX) return { ok: false, message: `Titles can be up to ${TITLE_MAX} characters` }

    return { ok: true, value: { title: title || null, body, tag: normalizeTag(input.tag) } }
}
