'use client'

import { Input } from '@/components/ui/input'
import { TAG_MAX } from '@/lib/notes/query'

// A plain input with browser suggestions, so any new tag can be typed as well as picked.
export function TagInput({ id, value, onChange, options }: { id: string; value: string; onChange: (value: string) => void; options: string[] }) {
    const listId = `${id}-options`
    return (
        <>
            <Input id={id} list={listId} value={value} onChange={(e) => onChange(e.target.value)} maxLength={TAG_MAX} placeholder="Tag (optional)" autoComplete="off" />
            <datalist id={listId}>
                {options.map((tag) => (
                    <option key={tag} value={tag} />
                ))}
            </datalist>
        </>
    )
}
