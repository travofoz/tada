import { NextResponse } from 'next/server'
import { createUser } from '@/lib/auth'

/**
 * User registration API endpoint
 * POST /api/auth/register
 */
export async function POST(request) {
  try {
    // Check origin for security
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    const allowedOrigins = ['https://meatspace.lol', `https://${host}`, `http://${host}`];
    
    if (origin && !allowedOrigins.includes(origin)) {
      return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
    }

    const { name, email, password } = await request.json()

    // Basic validation
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required' },
        { status: 400 }
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      )
    }

    // Create user
    const user = await createUser({ name, email, password, role: 'user' })

    return NextResponse.json(
      { 
        message: 'User created successfully',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Registration error:', error)
    
    if (error.message === 'User already exists') {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Registration failed' },
      { status: 500 }
    )
  }
}

/**
 * Handle password suggestions for registration form
 * GET /api/auth/register?action=password-suggestions&count=3
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const action = searchParams.get('action')
  const count = parseInt(searchParams.get('count') || '3')

  if (action === 'password-suggestions') {
    // Simple passphrase generator
    const words = [
      'apple', 'banana', 'cherry', 'dragon', 'eagle', 'forest', 'garden', 'happy',
      'island', 'jungle', 'knight', 'lemon', 'mountain', 'ocean', 'purple', 'queen',
      'rainbow', 'silver', 'tower', 'umbrella', 'valley', 'winter', 'yellow', 'zebra'
    ]

    const suggestions = Array.from({ length: count }, () => {
      const selectedWords = Array.from({ length: 4 }, () => 
        words[Math.floor(Math.random() * words.length)]
      )
      return selectedWords.join(' ')
    })

    return NextResponse.json({ suggestions })
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
}