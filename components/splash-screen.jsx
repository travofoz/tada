'use client'

import { useEffect, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

export function SplashScreen() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [shouldShow, setShouldShow] = useState(false)

  useEffect(() => {
    const mainContent = document.getElementById('main-content')
    
    // Only run on root path
    if (pathname !== '/') {
      // Not on root - show main content immediately
      if (mainContent) {
        mainContent.style.opacity = '1'
      }
      return
    }

    // Check for debug parameter
    const hasDebug = searchParams.get('splash') === 'debug'
    
    // Check if user has seen splash before
    const hasSeenSplash = localStorage.getItem('tada-splash-seen') === 'true'
    
    // Show splash if debug mode OR first time on root
    if (hasDebug || !hasSeenSplash) {
      setShouldShow(true)
      
      // Mark as seen (unless debug mode)
      if (!hasDebug) {
        localStorage.setItem('tada-splash-seen', 'true')
      }

      // Set up theme
      let customTheme = localStorage.getItem('custom-theme')
      if (!customTheme) {
        customTheme = 'elegant-luxury-light'
        localStorage.setItem('custom-theme', customTheme)
      }
      document.documentElement.classList.add(customTheme)

      // Animate splash sequence
      const loader = document.getElementById('theme-loader')
      
      if (loader) {
        loader.style.display = 'flex'
        document.body.classList.add('loading')
      }

      // Set up loading messages
      const messages = [
        '⚡ INITIALIZING NEURAL NETWORKS...',
        '🔥 COMPILING QUANTUM ALGORITHMS...',
        '🧠 BOOTSTRAPPING AI CONSCIOUSNESS...',
        '⚙️ CALIBRATING PRODUCTIVITY MATRIX...',
        '💎 CRYSTALLIZING PROJECT WISDOM...',
        '🌌 MAPPING INFINITE POSSIBILITIES...',
        '🔬 SYNTHESIZING WORKFLOW GENIUS...',
        '⚡ CHARGING CREATIVE CAPACITORS...',
        '🚀 LAUNCHING INNOVATION PROTOCOLS...',
        '💫 WEAVING DIGITAL EXCELLENCE...',
        '🎯 OPTIMIZING HUMAN POTENTIAL...',
        '🔮 DIVINING PROJECT OUTCOMES...',
        '⚔️ FORGING LEGENDARY PRODUCTIVITY...',
        '🌟 MANIFESTING PEAK PERFORMANCE...',
        '🔥 IGNITING WORKFLOW REVOLUTION!'
      ]
      
      let messageIndex = 0
      const textElement = document.getElementById('loading-text')
      
      const messageInterval = setInterval(() => {
        if (textElement) {
          messageIndex = (messageIndex + 1) % messages.length
          textElement.textContent = messages[messageIndex]
        }
      }, 400)
      
      // Start progress bar
      setTimeout(() => {
        const progressBar = document.getElementById('progress-bar')
        if (progressBar) {
          progressBar.style.width = '100%'
        }
      }, 100)
      
      // Fade out sequence after 3.5 seconds
      setTimeout(() => {
        clearInterval(messageInterval)
        
        if (loader) {
          loader.style.opacity = '0'
          document.body.classList.remove('loading')
        }
        
        // Fade in main content after loader fades out
        setTimeout(() => {
          if (mainContent) {
            mainContent.style.opacity = '1'
          }
          if (loader) {
            loader.style.display = 'none'
          }
        }, 1000)
      }, 3500)
    } else {
      // No splash needed - show main content immediately
      if (mainContent) {
        mainContent.style.opacity = '1'
      }
    }
  }, [pathname, searchParams])

  // Only render splash div if we should show it
  if (!shouldShow) return null

  return (
    <div id="theme-loader" className="fixed inset-0 w-screen h-screen bg-gradient-to-br from-red-500 via-black to-blue-600 dark:from-red-800 dark:via-slate-900 dark:to-blue-800 flex flex-col items-center justify-center z-[9999] transition-opacity duration-1000 overflow-hidden opacity-100" style={{display: 'none'}}>
      <div className="relative w-full h-full flex flex-col items-center justify-center">
        <div className="absolute top-8 left-8 text-2xl font-bold text-white uppercase tracking-wider drop-shadow-lg">TOP TEXT</div>
        
        <div className="text-center">
          <div className="text-6xl md:text-8xl lg:text-9xl font-black text-white mb-8 tracking-widest bg-gradient-to-r from-white via-blue-100 to-blue-200 bg-clip-text text-transparent bg-[length:200%_200%] logo-animate">TADA</div>
          
          <div className="flex items-center justify-center gap-8 mb-8 factory-animate">
            <svg className="w-20 h-20 text-white/90 drop-shadow-lg icon-animate" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L2 7L12 12L22 7L12 2M2 17L12 22L22 17M2 12L12 17L22 12" />
            </svg>
            
            <svg className="w-20 h-20 text-white/90 drop-shadow-lg icon-animate-reverse" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.22,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.22,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.68 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z" />
            </svg>
            
            <svg className="w-20 h-20 text-white/90 drop-shadow-lg icon-animate" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M13.96,12.29L11.21,15.83L9.25,13.47L6.5,17H17.5L13.96,12.29Z" />
            </svg>
          </div>
          
          <div className="w-3/5 max-w-lg h-2 bg-white/20 rounded-full overflow-hidden shadow-lg mx-auto">
            <div id="progress-bar" className="h-full bg-gradient-to-r from-red-400 via-teal-400 via-blue-400 via-green-400 to-yellow-300 rounded-full w-0 transition-all duration-[3500ms] ease-out"></div>
          </div>
        </div>
        
        <div className="absolute bottom-8 right-8 text-xl font-bold text-white uppercase tracking-wider drop-shadow-lg text-animate" id="loading-text">🤖 BEEP BOOP! BOTTOM TEXT</div>
      </div>
    </div>
  )
}