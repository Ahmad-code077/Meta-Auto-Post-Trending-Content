// Server-side data access for the applications list. Each request runs a fixed number of queries, whatever
// the page size. Every query is scoped to the user, and rows that are not the user's are dropped in code as well.

import type { SupabaseClient } from '@supabase/supabase-js';
import { buildApplicationCard, type ApplicationCard, type DashboardEmail } from '@/lib/dashboard/command-center';
import {
    compareNextFollowUp,
    PAGE_SIZE,
    pageWindow,
    STATUS_DEFINITIONS,
    type ListQuery,
    type StatusFilter,
    type SortKey,
} from '@/lib/applications/list';
import { jobIdsWithFollowUp, type FollowUpFilter } from '@/lib/timeline/filters';
import type { Job } from '@/lib/types/jobs';

// Limit for id-only lookups. Beyond this, the follow-up and sort results are truncated and the list says so.
const LIGHT_LIMIT = 1000;
const OPTION_LIMIT = 5000;
// Every jobs column except the cached analysis JSON, which the list and its details dialog never read.
const LIST_COLUMNS = 'id, user_id, raw_post, title, company, recruiter_name, recruiter_email, location, work_type, experience, skills, timings, thread_id, status, sent_at, follow_up_date, follow_up_count, analysis_version, analysis_hash, analyzed_at, replied_at, reply_message_id, reply_match, reply_classification, last_inbound_message_id, dismissed_at, deleted_at, created_at';
const EMAIL_COLUMNS = 'id, job_id, user_id, kind, follow_up_number, status, due_at, sent_at, attempts, error_code, created_at';
// The page's emails come back embedded in the same request instead of a second round trip.
const LIST_SELECT = `${LIST_COLUMNS}, application_emails(${EMAIL_COLUMNS})`;

const FOLLOW_UP_FILTER: Record<'scheduled' | 'failed' | 'cancelled', FollowUpFilter> = {
    scheduled: 'upcoming',
    failed: 'failed',
    cancelled: 'cancelled',
};

export interface ListRow {
    job: Job;
    card: ApplicationCard;
}

export interface FilterOptions {
    companies: string[];
    locations: string[];
    workTypes: string[];
}

export interface ApplicationsPage {
    rows: ListRow[];
    total: number;
    page: number;
    totalPages: number;
    pageSize: number;
    truncated: boolean;
    options: FilterOptions;
}

export async function loadApplicationsPage(
    supabase: SupabaseClient,
    userId: string,
    query: ListQuery
): Promise<ApplicationsPage> {
    const [options, listed] = await Promise.all([
        loadFilterOptions(supabase, userId),
        loadListing(supabase, userId, query),
    ]);
    if (!listed) {
        return emptyPage(query.page, options);
    }

    const { listing, emailsByJob } = listed;
    const jobs = listing.jobs.filter((job) => job.user_id === userId);
    const rows: ListRow[] = jobs.map((job) => ({
        job,
        card: buildApplicationCard(job, emailsByJob.get(job.id) ?? []),
    }));

    return {
        rows,
        total: listing.total,
        page: listing.page,
        totalPages: listing.totalPages,
        pageSize: PAGE_SIZE,
        truncated: listing.truncated,
        options,
    };
}

// Null when a follow-up filter matches no jobs, so the page is empty without querying the jobs table.
async function loadListing(supabase: SupabaseClient, userId: string, query: ListQuery) {
    const followUpJobIds = await followUpJobIdsFor(supabase, userId, query.status);
    if (followUpJobIds && followUpJobIds.size === 0) return null;

    const listing = query.sort === 'next_follow_up'
        ? await pageBySoonestFollowUp(supabase, userId, query, followUpJobIds)
        : await pageByColumn(supabase, userId, query, followUpJobIds);

    const emailsByJob = splitEmbeddedEmails(listing.jobs, userId);
    return { listing, emailsByJob };
}

// The filter, search and scope, applied to the jobs table. The same definitions are used for every sort.
function jobsQuery(
    supabase: SupabaseClient,
    userId: string,
    query: ListQuery,
    followUpJobIds: ReadonlySet<string> | null,
    columns: string,
    withCount = false
) {
    let q = supabase
        .from('jobs')
        .select(columns, withCount ? { count: 'exact' } : undefined)
        .eq('user_id', userId)
        .is('deleted_at', null);

    if (query.q) {
        // Search text is sanitized in lib/applications/list.ts, so it cannot change the filter structure.
        const pattern = `%${query.q}%`;
        q = q.or(`company.ilike.${pattern},title.ilike.${pattern},recruiter_name.ilike.${pattern},recruiter_email.ilike.${pattern}`);
    }

    const definition = STATUS_DEFINITIONS[query.status];
    if (definition.jobStatuses) q = q.in('status', definition.jobStatuses);
    if (definition.sent) q = q.not('sent_at', 'is', null);
    if (followUpJobIds) q = q.in('id', [...followUpJobIds]);

    if (query.company) q = q.eq('company', query.company);
    if (query.location) q = q.eq('location', query.location);
    if (query.work_type) q = q.eq('work_type', query.work_type);

    return q;
}

function ordered(q: ReturnType<typeof jobsQuery>, sort: SortKey) {
    switch (sort) {
        case 'oldest':
            return q.order('created_at', { ascending: true }).order('id', { ascending: true });
        case 'sent':
            return q.order('sent_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false }).order('id', { ascending: true });
        case 'replied':
            return q.order('replied_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false }).order('id', { ascending: true });
        default:
            return q.order('created_at', { ascending: false }).order('id', { ascending: true });
    }
}

async function pageByColumn(
    supabase: SupabaseClient,
    userId: string,
    query: ListQuery,
    followUpJobIds: ReadonlySet<string> | null
) {
    const fetchPage = (page: number) => {
        const from = (page - 1) * PAGE_SIZE;
        return ordered(jobsQuery(supabase, userId, query, followUpJobIds, LIST_SELECT, true), query.sort).range(from, from + PAGE_SIZE - 1);
    };

    const first = await fetchPage(query.page);
    if (first.error) throw new Error(`Could not load applications: ${first.error.message}`);

    const total = first.count ?? 0;
    const window = pageWindow(query.page, total);

    // A page past the end shows the last page, so a stale bookmark still lands on results.
    const result = window.page === query.page ? first : await fetchPage(window.page);
    if (result.error) throw new Error(`Could not load applications: ${result.error.message}`);

    return {
        jobs: (result.data ?? []) as unknown as Job[],
        total,
        page: window.page,
        totalPages: window.totalPages,
        truncated: false,
    };
}

// "Next follow-up" needs the due date of each application, which lives in another table. So the matching
// applications are listed by id, sorted in code with a fixed tie-break, and only the requested page is loaded in full.
async function pageBySoonestFollowUp(
    supabase: SupabaseClient,
    userId: string,
    query: ListQuery,
    followUpJobIds: ReadonlySet<string> | null
) {
    const [{ data: candidateRows, error }, { data: scheduled, error: scheduleError }] = await Promise.all([
        jobsQuery(supabase, userId, query, followUpJobIds, 'id, created_at, user_id').limit(LIGHT_LIMIT),
        supabase
            .from('application_emails')
            .select('job_id, due_at')
            .eq('user_id', userId)
            .eq('kind', 'follow_up')
            .eq('status', 'scheduled')
            .not('due_at', 'is', null)
            .limit(LIGHT_LIMIT),
    ]);
    if (error) throw new Error(`Could not load applications: ${error.message}`);
    const candidates = (candidateRows ?? []) as unknown as { id: string; created_at: string; user_id: string }[];

    if (scheduleError) throw new Error(`Could not load follow-ups: ${scheduleError.message}`);

    const nextDue = new Map<string, string>();
    for (const row of scheduled ?? []) {
        const current = nextDue.get(row.job_id);
        if (!current || Date.parse(row.due_at) < Date.parse(current)) nextDue.set(row.job_id, row.due_at);
    }

    const sorted = candidates
        .filter((c) => c.user_id === userId)
        .map((c) => ({ id: c.id, createdAt: c.created_at, nextDueAt: nextDue.get(c.id) ?? null }))
        .sort(compareNextFollowUp);

    const total = sorted.length;
    const window = pageWindow(query.page, total);
    const pageIds = sorted.slice(window.from, window.to + 1).map((s) => s.id);

    if (pageIds.length === 0) {
        return { jobs: [] as Job[], total, page: window.page, totalPages: window.totalPages, truncated: total >= LIGHT_LIMIT };
    }

    const { data: fullRows, error: fullError } = await jobsQuery(supabase, userId, query, followUpJobIds, LIST_SELECT).in('id', pageIds);
    if (fullError) throw new Error(`Could not load applications: ${fullError.message}`);
    const loaded = (fullRows ?? []) as unknown as Job[];

    // Keep the order computed above, not the order the database returned.
    const byId = new Map(loaded.map((j) => [j.id, j]));
    return {
        jobs: pageIds.map((id) => byId.get(id)).filter((j): j is Job => Boolean(j)),
        total,
        page: window.page,
        totalPages: window.totalPages,
        truncated: total >= LIGHT_LIMIT,
    };
}

// Job ids that have a follow-up in the state the filter needs. Null when the filter is not about follow-ups.
async function followUpJobIdsFor(supabase: SupabaseClient, userId: string, status: StatusFilter): Promise<Set<string> | null> {
    const state = STATUS_DEFINITIONS[status].followUpState;
    if (!state) return null;

    const { data, error } = await supabase
        .from('application_emails')
        .select('job_id, user_id, kind, status')
        .eq('user_id', userId)
        .eq('kind', 'follow_up')
        .eq('status', state)
        .limit(LIGHT_LIMIT);
    if (error) throw new Error(`Could not load follow-ups: ${error.message}`);

    return new Set(jobIdsWithFollowUp(data ?? [], userId, FOLLOW_UP_FILTER[state]));
}

// Moves the embedded emails off each job row into a map, keeping only the user's own rows.
function splitEmbeddedEmails(jobs: Job[], userId: string): Map<string, DashboardEmail[]> {
    const byJob = new Map<string, DashboardEmail[]>();
    for (const job of jobs as (Job & { application_emails?: DashboardEmail[] })[]) {
        byJob.set(job.id, (job.application_emails ?? []).filter((row) => row.user_id === userId));
        delete job.application_emails;
    }
    return byJob;
}

async function loadFilterOptions(supabase: SupabaseClient, userId: string): Promise<FilterOptions> {
    const { data, error } = await supabase
        .from('jobs')
        .select('company, location, work_type')
        .eq('user_id', userId)
        .is('deleted_at', null)
        .limit(OPTION_LIMIT);
    if (error) throw new Error(`Could not load filter options: ${error.message}`);

    const distinct = (key: 'company' | 'location' | 'work_type') =>
        [...new Set((data ?? []).map((row: Record<string, string | null>) => row[key]).filter((v): v is string => Boolean(v)))].sort();

    return {
        companies: distinct('company'),
        locations: distinct('location'),
        workTypes: distinct('work_type'),
    };
}

function emptyPage(page: number, options: FilterOptions): ApplicationsPage {
    const window = pageWindow(page, 0);
    return { rows: [], total: 0, page: window.page, totalPages: window.totalPages, pageSize: PAGE_SIZE, truncated: false, options };
}