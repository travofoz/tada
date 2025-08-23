import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { userDb } from '@/lib/database/db'
import { uuidv7 } from 'uuidv7'

/**
 * NextAuth configuration for Tada todo app
 * Uses SQLite with custom database adapter
 */
export const authOptions = {
  trustHost: true, // Allow access from multiple hosts - auto-detects URL
  debug: process.env.NODE_ENV === 'development', // Enable debug logging
  providers: [
    CredentialsProvider({
      id: 'credentials',
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email and password required')
        }

        // Find user in database
        const user = userDb.findByEmail(credentials.email)
        if (!user) {
          throw new Error('Invalid email or password')
        }

        // Verify password
        const isValid = await bcrypt.compare(credentials.password, user.password_hash)
        if (!isValid) {
          throw new Error('Invalid email or password')
        }

        // Return user object (without password hash)
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      }
    })
  ],
  
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours default
    updateAge: 60 * 60,   // Update every hour
  },
  
  callbacks: {
    async jwt({ token, user }) {
      // Persist the user info to the token
      if (user) {
        token.sub = user.id
        token.role = user.role
      }
      return token
    },
    
    async session({ session, token }) {
      // Send properties to the client
      session.user.id = token.sub
      session.user.role = token.role
      return session
    },

    async signOut({ token }) {
      // Clean up any session-related data
      console.log('🗑️  User signed out:', token?.email)
      return true
    }
  },
  
  pages: {
    signIn: '/auth/login',
    error: '/auth/error',
    signOut: '/'
  },
  
  events: {
    async signOut({ token }) {
      console.log('📝 Sign out event:', {
        userId: token?.id,
        email: token?.email
      })
    }
  },
  
  secret: process.env.NEXTAUTH_SECRET || 'dev-secret-change-in-production'
}

/**
 * Helper function to create a new user
 * @param {Object} userData - User registration data
 * @returns {Object} Created user
 */
export async function createUser({ name, email, password, role = 'user' }) {
  // Check if user already exists
  const existingUser = userDb.findByEmail(email)
  if (existingUser) {
    throw new Error('User already exists')
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12)
  
  // Generate UUID v7 for user (time-ordered)
  const id = uuidv7()
  
  // Create user
  userDb.create({ id, name, email, passwordHash, role })
  
  // Return user without password hash
  const user = userDb.findById(id)
  if (user) {
    delete user.password_hash
    return user
  }
  
  throw new Error('Failed to create user')
}