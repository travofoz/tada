import { NextResponse } from 'next/server'
import { usersService } from '@/lib/services/users';

/**
 * @tool registerUser
 * @description Register a new user account and create their database
 * @param {string} name - User's full name (required)
 * @param {string} email - User's email address (required) 
 * @param {string} password - User's password (required, min 8 chars)
 * @returns {Object} { user: Object, message: string }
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
    if (password && password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      )
    }

    // Create user and their database
    const user = await usersService.createUser({ name, email, password });

    return NextResponse.json({
      user,
      message: 'User registered successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Registration error:', error)
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('already exists')) {
      return NextResponse.json({ error: 'User already exists with this email' }, { status: 409 });
    }

    return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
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