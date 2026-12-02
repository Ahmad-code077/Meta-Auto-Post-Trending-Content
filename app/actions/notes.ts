'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/supabase/server';
import { NOTES_PATH, validateNoteInput } from '@/lib/notes/query';
import type { ActionResult } from '@/lib/types/actions';
import type { Note } from '@/lib/types/notes';

type NoteFields = { title?: string | null; body: string; tag?: string | null };

function failure(error: unknown, fallback: string): { success: false; message: string } {
    console.error(fallback, error);
    return { success: false, message: fallback };
}

async function patchNote(id: string, patch: Partial<Note>, fallback: string): Promise<ActionResult<null>> {
    try {
        const { supabase, user } = await requireUser();
        const { data, error } = await supabase
            .from('notes')
            .update({ ...patch, updated_at: new Date().toISOString() })
            .eq('id', id)
            .eq('user_id', user.id)
            .select('id');
        if (error) throw error;
        if (!data?.length) return { success: false, message: 'That note no longer exists' };

        revalidatePath(NOTES_PATH);
        return { success: true, data: null };
    } catch (error) {
        return failure(error, fallback);
    }
}

export async function createNote(input: NoteFields): Promise<ActionResult<Note>> {
    try {
        const checked = validateNoteInput(input);
        if (!checked.ok) return { success: false, message: checked.message };

        const { supabase, user } = await requireUser();
        const { data, error } = await supabase
            .from('notes')
            .insert({ user_id: user.id, ...checked.value })
            .select('*')
            .single();
        if (error) throw error;

        revalidatePath(NOTES_PATH);
        return { success: true, data: data as Note };
    } catch (error) {
        return failure(error, 'Could not save that note');
    }
}

export async function updateNote(id: string, input: NoteFields): Promise<ActionResult<null>> {
    const checked = validateNoteInput(input);
    if (!checked.ok) return { success: false, message: checked.message };
    return patchNote(id, checked.value, 'Could not save that note');
}

export async function setNotePinned(id: string, pinned: boolean): Promise<ActionResult<null>> {
    return patchNote(id, { pinned }, pinned ? 'Could not pin that note' : 'Could not unpin that note');
}

// Notes are never removed from the table; the RLS policies have no delete rule.
export async function softDeleteNote(id: string): Promise<ActionResult<null>> {
    return patchNote(id, { deleted_at: new Date().toISOString() }, 'Could not delete that note');
}

export async function restoreNote(id: string): Promise<ActionResult<null>> {
    return patchNote(id, { deleted_at: null }, 'Could not restore that note');
}
