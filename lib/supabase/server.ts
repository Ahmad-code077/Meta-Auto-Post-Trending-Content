import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

// Use in every server action that reads or writes user data.
// The proxy only guards page navigations, so each action re-checks the session.
export async function requireUser() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        throw new Error('Unauthorized')
    }

    return { supabase, user }
}

// For Server Component reads only. getClaims() verifies the JWT signature locally (asymmetric keys),
// avoiding a round trip to Supabase Auth on every navigation. Writes stay on requireUser().
export const requirePageUser = cache(async () => {
    const supabase = await createClient()
    const { data } = await supabase.auth.getClaims()
    const claims = data?.claims

    if (!claims?.sub) {
        redirect('/login')
    }

    return { supabase, user: { id: claims.sub, email: claims.email ?? null } }
})

export async function createClient() {
    const cookieStore = await cookies()

    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll()
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
                    } catch {
                        // The `setAll` method was called from a Server Component.
                        // This can be ignored if you have middleware refreshing
                        // user sessions.
                    }
                },
            },
        }
    )
}