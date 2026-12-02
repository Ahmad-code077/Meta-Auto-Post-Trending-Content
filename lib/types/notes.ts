export interface Note {
    id: string
    user_id: string
    title: string | null
    body: string
    tag: string | null
    pinned: boolean
    deleted_at: string | null
    created_at: string
    updated_at: string
}
