import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export default function JobReviewLoading() {
    return (
        <div className="mx-auto max-w-5xl space-y-6" aria-busy="true" aria-label="Loading application">
            <Skeleton className="h-8 w-32" />
            <Card>
                <CardHeader className="space-y-2">
                    <Skeleton className="h-7 w-72 max-w-full" />
                    <Skeleton className="h-4 w-48" />
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-3">
                    {Array.from({ length: 6 }, (_, i) => (
                        <Skeleton key={i} className="h-10 w-full" />
                    ))}
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-40" />
                </CardHeader>
                <CardContent className="space-y-3">
                    <Skeleton className="h-9 w-full" />
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        </div>
    )
}
