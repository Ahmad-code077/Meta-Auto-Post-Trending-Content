'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { sanitizeSearch } from '@/lib/applications/list'
import { buildNotesHref, type NotesQuery } from '@/lib/notes/query'
import { cn } from '@/lib/utils'

const SEARCH_DEBOUNCE_MS = 300

export function NotesFilters({ query, tags }: { query: NotesQuery; tags: string[] }) {
    const router = useRouter()
    const [search, setSearch] = useState(query.q)

    useEffect(() => {
        const cleaned = sanitizeSearch(search)
        if (cleaned === query.q) return
        const timer = setTimeout(() => {
            router.replace(buildNotesHref(query, { q: cleaned }), { scroll: false })
        }, SEARCH_DEBOUNCE_MS)
        return () => clearTimeout(timer)
        // The query is read from the URL; the effect only needs to re-run when the typed value changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search])

    const go = (changes: Partial<NotesQuery>) => router.push(buildNotesHref(query, changes), { scroll: false })
    const chip = (active: boolean) =>
        cn('h-8 rounded-full px-3 text-xs', active ? '' : 'text-muted-foreground')

    return (
        <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes" aria-label="Search notes" className="pl-9" />
                </div>
                <div className="inline-flex rounded-md border p-0.5" role="group" aria-label="Which notes to show">
                    {(['active', 'deleted'] as const).map((view) => (
                        <Button
                            key={view}
                            size="sm"
                            variant={query.view === view ? 'secondary' : 'ghost'}
                            aria-pressed={query.view === view}
                            onClick={() => go({ view })}
                            className="h-8 flex-1 capitalize"
                        >
                            {view === 'active' ? 'Notes' : 'Deleted'}
                        </Button>
                    ))}
                </div>
            </div>
            {tags.length > 0 && (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by tag">
                    <Button size="sm" variant={query.tag ? 'outline' : 'secondary'} aria-pressed={!query.tag} className={chip(!query.tag)} onClick={() => go({ tag: null })}>
                        All
                    </Button>
                    {tags.map((tag) => (
                        <Button key={tag} size="sm" variant={query.tag === tag ? 'secondary' : 'outline'} aria-pressed={query.tag === tag} className={chip(query.tag === tag)} onClick={() => go({ tag: query.tag === tag ? null : tag })}>
                            #{tag}
                        </Button>
                    ))}
                </div>
            )}
        </div>
    )
}
