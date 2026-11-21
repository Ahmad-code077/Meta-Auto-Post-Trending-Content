import type { SupabaseClient } from '@supabase/supabase-js';
import type { JobStatus } from '@/lib/types/jobs';

export interface RecruiterOverlapJob {
    id: string;
    title: string | null;
    company: string | null;
    status: JobStatus;
    sent_at: string | null;
}

// `_` is common in real addresses and would otherwise match any character under ILIKE.
export function escapeLikePattern(value: string): string {
    return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function splitOverlap(jobs: RecruiterOverlapJob[]): { applied: RecruiterOverlapJob[]; inProgress: RecruiterOverlapJob[] } {
    return {
        applied: jobs.filter((job) => job.sent_at !== null),
        inProgress: jobs.filter((job) => job.sent_at === null),
    };
}

// Other non-deleted jobs of this user with the same recruiter email, case-insensitive.
export async function findJobsWithSameRecruiterEmail(
    supabase: SupabaseClient,
    userId: string,
    email: string | null,
    excludeJobId: string
): Promise<RecruiterOverlapJob[]> {
    const trimmed = email?.trim();
    if (!trimmed) return [];

    const { data, error } = await supabase
        .from('jobs')
        .select('id, title, company, status, sent_at')
        .eq('user_id', userId)
        .neq('id', excludeJobId)
        .is('deleted_at', null)
        .ilike('recruiter_email', escapeLikePattern(trimmed))
        .order('sent_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .limit(20);

    if (error) throw new Error(`Could not check other applications: ${error.message}`);
    return (data ?? []) as RecruiterOverlapJob[];
}
