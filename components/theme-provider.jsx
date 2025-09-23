
"use client";
import * as React from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";

import { customThemesMeta } from "@/lib/themes";

// Custom theme context separate from next-themes
const CustomThemeContext = React.createContext();

function useCustomTheme() {
    return React.useContext(CustomThemeContext);
}

function CustomThemeManager({ children }) {
    const [customTheme, setCustomTheme] = React.useState(null);
    const [mounted, setMounted] = React.useState(false);
    
    // Handle mounting and localStorage restoration
    React.useEffect(() => {
        const savedTheme = localStorage.getItem('custom-theme');
        const themeToSet = savedTheme || 'elegant-luxury';

        // Batch state updates to prevent multiple re-renders
        React.startTransition(() => {
            setMounted(true);
            setCustomTheme(themeToSet);
        });
    }, []);
    
    // Persist theme to localStorage when changed
    React.useEffect(() => {
        if (mounted) {
            if (customTheme) {
                localStorage.setItem('custom-theme', customTheme);
            } else {
                localStorage.removeItem('custom-theme');
            }
        }
    }, [customTheme, mounted]);
    
    // Manage custom theme classes on HTML element
    React.useEffect(() => {
        if (!customTheme || !mounted) {
            return;
        }

        console.log('🎨 Adding custom theme class:', customTheme);

        // Check if class is already applied by inline script
        if (!document.documentElement.classList.contains(customTheme)) {
            document.documentElement.classList.add(customTheme);
        }

        return () => {
            console.log('🗑️ Removing custom theme class:', customTheme);
            document.documentElement.classList.remove(customTheme);
        };
    }, [customTheme, mounted]);
    
    return (
        <CustomThemeContext.Provider value={{ customTheme, setCustomTheme }}>
            {children}
        </CustomThemeContext.Provider>
    );
}

function ThemeLoader() {
    const { customTheme } = useCustomTheme();
    const loadedThemeRef = React.useRef(null);

    // Handle CSS loading for custom themes
    React.useEffect(() => {
        if (!customTheme || customTheme === loadedThemeRef.current) {
            return;
        }

        console.log('📦 Loading CSS for custom theme:', customTheme);

        // Clean up previous theme CSS if theme changed
        if (loadedThemeRef.current) {
            const previousLink = document.querySelector(`link[data-theme="${loadedThemeRef.current}"]`);
            if (previousLink && document.head.contains(previousLink)) {
                console.log('🗑️ Removing CSS link for previous theme:', loadedThemeRef.current);
                document.head.removeChild(previousLink);
            }
        }

        // Check if CSS is already loaded by inline script
        const existingLink = document.querySelector(`link[data-theme="${customTheme}"]`);

        if (!existingLink) {
            // Create link element for CSS
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = `/styles/themes/${customTheme}.css`;
            link.setAttribute('data-theme', customTheme);
            document.head.appendChild(link);

            console.log(`✅ Theme ${customTheme} CSS link added`);
        } else {
            console.log(`✅ Theme ${customTheme} CSS already loaded by inline script`);
        }

        loadedThemeRef.current = customTheme;
    }, [customTheme]);

    return null;
}

export function ThemeProvider({ children }) {
    return (
        <NextThemesProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange={false}
            suppressHydrationWarning
        >
            <CustomThemeManager>
                <ThemeLoader />
                {children}
            </CustomThemeManager>
        </NextThemesProvider>
    );
}

export { useCustomTheme };
