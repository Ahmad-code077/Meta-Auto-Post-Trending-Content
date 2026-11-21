import Link from 'next/link'
import { format } from 'date-fns'
import { Users } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { splitOverlap, type RecruiterOverlapJob } from '@/lib/jobs/recruiter-overlap'
import { STATUS_CONFIG } from './job-meta'

interface RecruiterOverlapNoticeProps {
    email: string
    jobs: RecruiterOverlapJob[]
}

export function RecruiterOverlapNotice({ email, jobs }: RecruiterOverlapNoticeProps) {
    if (jobs.length === 0) return null
    const { applied } = splitOverlap(jobs)

    return (
        <Alert>
            <Users aria-hidden="true" />
            <AlertTitle>
                {applied.length > 0 ? `You've already applied to ${email}` : `Other applications use ${email}`}
            </AlertTitle>
            <AlertDescription>
                <RecruiterOverlapList jobs={jobs} />
            </AlertDescription>
        </Alert>
    )
}

export function RecruiterOverlapList({ jobs }: { jobs: RecruiterOverlapJob[] }) {
    return (
        <ul className="mt-1 w-full space-y-1.5">
            {jobs.map((job) => (
                <li key={job.id} className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/dashboard/job-posts/${job.id}`} className="min-w-0 truncate underline underline-offset-4">
                        {job.title || 'Untitled role'}{job.company ? ` at ${job.company}` : ''}
                    </Link>
                    {job.sent_at ? (
                        <span className="text-xs text-muted-foreground">Applied {format(new Date(job.sent_at), 'PPP')}</span>
                    ) : (
                        <Badge variant={STATUS_CONFIG[job.status].variant}>{STATUS_CONFIG[job.status].label}</Badge>
                    )}
                </li>
            ))}
        </ul>
    )
}
