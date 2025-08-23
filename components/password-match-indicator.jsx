'use client'

import { cn } from '@/lib/utils'
import { ShieldCheck, ShieldX } from 'lucide-react'

export function PasswordMatchIndicator({ 
  password, 
  confirmPassword, 
  className 
}) {
  const isMatching = confirmPassword === password
  const hasConfirmPassword = confirmPassword && confirmPassword !== ''

  return (
    <div className={cn("mt-2", className)}>
      {/* Fixed height container to prevent layout shift */}
      <div className="h-5 flex items-center justify-start gap-2 text-sm">
        {hasConfirmPassword ? (
          isMatching ? (
            <>
              <ShieldCheck className="h-4 w-4 text-green-500" />
              <span className="text-green-600 dark:text-green-400 font-medium">Passwords match</span>
            </>
          ) : (
            <>
              <ShieldX className="h-4 w-4 text-red-500" />
              <span className="text-red-600 dark:text-red-400 font-medium">Passwords don't match</span>
            </>
          )
        ) : (
          <span className="text-muted-foreground font-medium">Re-enter password</span>
        )}
      </div>

    </div>
  )
}