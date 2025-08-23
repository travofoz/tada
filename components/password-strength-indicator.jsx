'use client'

import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { Shield, ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react'

const STRENGTH_LEVELS = {
  0: { label: 'No Password', color: 'text-gray-500', bgColor: 'bg-gray-300', icon: ShieldX },
  1: { label: 'Weak', color: 'text-red-600', bgColor: 'bg-red-500', icon: ShieldX },
  2: { label: 'Fair', color: 'text-red-600', bgColor: 'bg-red-500', icon: ShieldX },
  3: { label: 'Good', color: 'text-green-600', bgColor: 'bg-green-500', icon: ShieldCheck },
  4: { label: 'Strong', color: 'text-green-700', bgColor: 'bg-green-600', icon: ShieldCheck },
  5: { label: 'Excellent', color: 'text-green-800', bgColor: 'bg-green-700', icon: ShieldCheck }
}

export function PasswordStrengthIndicator({ 
  password, 
  className
}) {
  const [strength, setStrength] = useState({ score: 0, level: 'none', feedback: '' })

  const calculateStrength = (pwd) => {
    if (!pwd) {
      return { score: 0, level: 'none', feedback: 'Enter a password' }
    }

    let score = 0
    let feedback = ''
    let level = 'weak'

    // Check if it's a passphrase (contains spaces)
    if (pwd.includes(' ')) {
      const words = pwd.trim().split(/\s+/).filter(word => word.length > 0)
      if (words.length >= 4) {
        // Valid passphrase - score based on word count
        score = Math.min(60 + (words.length * 10), 100)
        feedback = `${words.length}-word passphrase`
        level = words.length >= 6 ? 'excellent' : words.length >= 5 ? 'strong' : 'good'
      } else {
        score = 0
        feedback = `Need ${4 - words.length} more words`
        level = 'weak'
      }
    } else {
      // Traditional password - must meet ALL requirements
      const hasUpper = /[A-Z]/.test(pwd)
      const hasLower = /[a-z]/.test(pwd)
      const hasNumber = /\d/.test(pwd)
      const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(pwd)
      
      const missing = []
      if (!hasUpper) missing.push('uppercase')
      if (!hasNumber) missing.push('number') 
      if (!hasSpecial) missing.push('symbol')
      
      if (pwd.length < 12) {
        score = 0
        feedback = `Need ${12 - pwd.length} more chars`
        level = 'weak'
      } else if (missing.length > 0) {
        score = 0
        feedback = `Need: ${missing.join(', ')}`
        level = 'weak'
      } else {
        // Meets all requirements - score based on length
        score = Math.min(60 + (pwd.length - 12) * 3, 100)
        feedback = `${pwd.length} chars with complexity`
        level = pwd.length >= 20 ? 'excellent' : pwd.length >= 16 ? 'strong' : 'good'
      }
    }

    // Map level to numeric
    const levelMap = { weak: 1, fair: 2, good: 3, strong: 4, excellent: 5 }
    return { score: Math.round(score), level: levelMap[level] || 1, feedback }
  }

  // EXCEPTION: Password validation uses real-time updates (onChange) because:
  // 1. It's client-side only calculation (no API calls)
  // 2. User needs immediate feedback for password complexity
  // 3. No performance or network impact
  // ALL OTHER FIELDS must use onBlur to prevent API abuse
  useEffect(() => {
    const newStrength = calculateStrength(password)
    setStrength(newStrength)
  }, [password])

  const strengthLevel = STRENGTH_LEVELS[strength.level] || STRENGTH_LEVELS[0]
  const Icon = strengthLevel.icon

  return (
    <div className={cn("mt-2", className)}>
      {/* Fixed height container with inline strength bar */}
      <div className="h-5 flex items-center justify-start gap-2 text-sm">
        <Icon className={cn("h-4 w-4 flex-shrink-0", strengthLevel.color)} />
        <span className={cn("font-medium flex-shrink-0", strengthLevel.color)}>
          {strengthLevel.label}
        </span>
        
        {/* Inline strength bar */}
        <div className="flex-1 bg-muted rounded-full h-1.5 min-w-0">
          <div
            className={cn(
              "h-1.5 rounded-full transition-all duration-300",
              strengthLevel.bgColor
            )}
            style={{ width: `${Math.max(strength.score, 5)}%` }}
          />
        </div>
        
        {strength.feedback && (
          <span className="text-muted-foreground text-xs flex-shrink-0">
            {strength.feedback}
          </span>
        )}
      </div>
    </div>
  )
}