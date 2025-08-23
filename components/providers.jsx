'use client'

import { SessionProvider as NextAuthSessionProvider } from 'next-auth/react'

/**
 * Session provider wrapper for NextAuth
 * @param {Object} props - Component props
 * @param {Object} props.session - Session data from server
 * @param {React.ReactNode} props.children - Child components
 */
export function SessionProvider({ children, session }) {
  return (
    <NextAuthSessionProvider session={session}>
      {children}
    </NextAuthSessionProvider>
  )
}