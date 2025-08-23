import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from '@/components/theme-provider'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { SessionProvider } from '@/components/providers'
import { Toaster } from 'sonner'
import * as allFonts from '@/lib/themes'
import { cn } from '@/lib/utils'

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
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var customTheme = localStorage.getItem('custom-theme');
                  if (customTheme) {
                    document.documentElement.classList.add(customTheme);
                    
                    // Load CSS immediately
                    var link = document.createElement('link');
                    link.rel = 'stylesheet';
                    link.href = '/styles/themes/' + customTheme + '.css';
                    link.setAttribute('data-theme', customTheme);
                    document.head.appendChild(link);
                  }
                } catch (e) {
                  // Ignore localStorage errors
                }
              })();
            `,
          }}
        />
      </head>
      <body className={cn(
        "min-h-screen bg-background font-sans antialiased",
        fontClasses
      )}>
        <SessionProvider session={session}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {children}
            <Toaster richColors position="top-right" />
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}