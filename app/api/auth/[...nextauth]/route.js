import NextAuth from 'next-auth'
import { authOptions } from '@/lib/auth'

/**
 * NextAuth API routes for authentication
 * Handles all auth endpoints: /api/auth/*
 */
const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }