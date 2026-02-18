import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from '@/components/theme-provider'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { SessionProvider } from '@/components/providers'
import { Toaster } from 'sonner'
import * as allFonts from '@/lib/themes'
import { cn } from '@/lib/utils'
import { SplashScreen } from '@/components/splash-screen'
import { DevTools } from '@/components/dev-tools'

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata = {
  title: "tada - Todo App with Style",
  description: "A beautiful todo app with themes and style",
};

export default async function RootLayout({ children }) {
  const session = await getServerSession(authOptions)
  const fontClasses = Object.values(allFonts.fonts).map(font => font.variable).join(' ');

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{
          __html: `
          body.loading { overflow: hidden; background-color: #1a1a2e; }
          html { background-color: #1a1a2e; }
          #main-content { opacity: 0; transition: opacity 1s ease-in-out; }
          
          .logo-animate {
            animation: logoMegaPulse 3s ease-in-out infinite, gradientShift 2s ease-in-out infinite alternate;
          }
          
          .factory-animate {
            animation: factoryBounce 2s ease-in-out infinite;
          }
          
          .icon-animate {
            animation: iconMegaSpin 2s linear infinite;
          }
          
          .icon-animate-reverse {
            animation: iconMegaSpinReverse 1.8s linear infinite;
          }
          
          .text-animate {
            animation: textMegaCycle 1s ease-in-out infinite;
          }
          
          @keyframes logoMegaPulse {
            0%, 100% { transform: scale(1) rotateX(0deg); }
            25% { transform: scale(1.05) rotateX(5deg); }
            50% { transform: scale(1.1) rotateX(0deg); }
            75% { transform: scale(1.05) rotateX(-5deg); }
          }
          
          @keyframes gradientShift {
            0% { background-position: 0% 50%; }
            100% { background-position: 100% 50%; }
          }
          
          @keyframes factoryBounce {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-20px); }
          }
          
          @keyframes iconMegaSpin {
            0% { transform: rotate(0deg) scale(0.8); }
            25% { transform: rotate(90deg) scale(1.4); }
            50% { transform: rotate(180deg) scale(0.6); }
            75% { transform: rotate(270deg) scale(1.6); }
            100% { transform: rotate(360deg) scale(0.8); }
          }
          
          @keyframes iconMegaSpinReverse {
            0% { transform: rotate(0deg) scale(0.9); }
            25% { transform: rotate(-90deg) scale(1.8); }
            50% { transform: rotate(-180deg) scale(0.5); }
            75% { transform: rotate(-270deg) scale(1.5); }
            100% { transform: rotate(-360deg) scale(0.9); }
          }
          
          @keyframes textMegaCycle {
            0%, 100% { opacity: 1; transform: scale(1) rotateX(0deg); }
            25% { opacity: 0.7; transform: scale(0.95) rotateX(10deg); }
            50% { opacity: 1; transform: scale(1.05) rotateX(0deg); }
            75% { opacity: 0.8; transform: scale(0.98) rotateX(-10deg); }
          }
          `
        }} />
      </head>
      <body className={cn(
        "min-h-screen bg-background font-sans antialiased",
        fontClasses
      )}>
        <SplashScreen />
        <div id="main-content" suppressHydrationWarning>
          <SessionProvider session={session}>
            <ThemeProvider
              attribute="class"
              defaultTheme="system"
              enableSystem
              disableTransitionOnChange
              suppressHydrationWarning
            >
              {children}
              <Toaster richColors position="top-right" />
            </ThemeProvider>
          </SessionProvider>
        </div>
        <DevTools />
      </body>
    </html>
  );
}