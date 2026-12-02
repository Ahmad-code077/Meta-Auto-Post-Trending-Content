import { Briefcase, FileText, Lightbulb, LayoutDashboard, ListChecks, Plus, StickyNote, UserRound, type LucideIcon } from 'lucide-react'

// Single source of truth for the dashboard navigation.
// The sidebar and the header title both read from here.
// Meta and email products live in separate sections and never share a page.

export interface NavItem {
    label: string
    href: string
    icon: LucideIcon
}

export interface NavSection {
    title: string
    items: NavItem[]
}

export const NAV_SECTIONS: NavSection[] = [
    {
        title: 'Profile',
        items: [
            { label: 'Profile', href: '/dashboard/profile', icon: UserRound },
            { label: 'Notes', href: '/dashboard/notes', icon: StickyNote },
        ],
    },
    {
        title: 'Meta Automation',
        items: [
            { label: 'Posts', href: '/dashboard', icon: FileText },
        ],
    },
    {
        title: 'Job Applications',
        items: [
            { label: 'Command center', href: '/dashboard/applications', icon: LayoutDashboard },
            { label: 'Applications', href: '/dashboard/job-posts', icon: Briefcase },
            { label: 'New application', href: '/dashboard/job-posts/new', icon: Plus },
            { label: 'Gap skills', href: '/dashboard/gap-skills', icon: ListChecks },
        ],
    },
    {
        title: 'LinkedIn',
        items: [
            { label: 'Post ideas', href: '/dashboard/linkedin-ideas', icon: Lightbulb },
        ],
    },
]

export function findNavItem(pathname: string): { section: NavSection; item: NavItem } | undefined {
    for (const section of NAV_SECTIONS) {
        const item = section.items.find((candidate) => candidate.href === pathname)
        if (item) return { section, item }
    }
    return undefined
}
