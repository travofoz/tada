
"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { useSession, signOut } from "next-auth/react";
import { modeMeta, customThemesMeta } from "@/lib/themes";
import { getCategorizedThemes } from "@/lib/theme-categories";
import { useCustomTheme } from "@/components/theme-provider";

/**
 * Enhanced theme switcher with improved accessibility
 * Supports both light/dark mode and custom theme selection
 * @returns {JSX.Element} Theme switcher component
 */
export function ThemeSwitcher({ showLabel = false }) {
  const { setTheme, resolvedTheme } = useTheme(); // For light/dark/system
  const { customTheme, setCustomTheme } = useCustomTheme(); // For custom themes
  const { data: session } = useSession();
  const [mounted, setMounted] = React.useState(false);
  const categorizedThemes = getCategorizedThemes();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  /**
   * Handle light/dark mode changes
   * @param {string} mode - Theme mode (light, dark, system)
   */
  const handleModeChange = (mode) => {
    console.log('🌗 Changing mode to:', mode);
    setTheme(mode);
  };

  /**
   * Handle custom theme selection and toggling
   * @param {string} themeName - Name of the custom theme
   */
  const handleCustomThemeChange = (themeName) => {
    console.log('🎨 Changing custom theme to:', themeName);
    if (customTheme === themeName) {
      // Toggle off custom theme
      setCustomTheme(null);
    } else {
      setCustomTheme(themeName);
    }
  };

  if (!mounted) {
    return (
      <Button variant="outline" size="sm" className="gap-2" disabled aria-label="Select theme">
        <Palette className="h-4 w-4" />
        <span className={showLabel ? "inline-block" : "hidden xl:inline-block"}>Theme</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={showLabel ? "gap-2" : "gap-2 xl:min-w-[100px]"}
          aria-label="Select theme"
        >
          {resolvedTheme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          <span className={`${showLabel ? "inline-block" : "hidden xl:inline-block"} truncate`}>
            {customTheme
              ? customThemesMeta.find(t => t.name === customTheme)?.label || customTheme
              : 'Theme'
            }
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 max-h-80 overflow-y-auto">
        {/* Light/Dark Mode Options */}
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Mode
        </DropdownMenuLabel>
        {modeMeta.map((mode) => (
          <DropdownMenuItem
            key={mode.name}
            onClick={() => handleModeChange(mode.name)}
            className="flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {mode.name === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              {mode.label}
            </span>
            {resolvedTheme === mode.name && <span className="text-primary">✓</span>}
          </DropdownMenuItem>
        ))}

        <DropdownMenuSeparator />

        {/* Custom Themes by Category */}
        {Object.entries(categorizedThemes).map(([categoryKey, category], categoryIndex) => (
          <React.Fragment key={categoryKey}>
            <DropdownMenuLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {category.label}
            </DropdownMenuLabel>
            {category.themes.map((themeName) => {
              const themeLabel = customThemesMeta.find(t => t.name === themeName)?.label || themeName;
              return (
                <DropdownMenuItem
                  key={themeName}
                  onClick={() => handleCustomThemeChange(themeName)}
                  className="flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Palette className="h-4 w-4" />
                    {themeLabel}
                  </span>
                  {customTheme === themeName && <span className="text-primary">✓</span>}
                </DropdownMenuItem>
              );
            })}
            {categoryIndex < Object.entries(categorizedThemes).length - 1 && (
              <DropdownMenuSeparator />
            )}
          </React.Fragment>
        ))}

        {/* Clear Custom Theme Option */}
        {customTheme && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => handleCustomThemeChange(customTheme)}
              className="text-muted-foreground cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <span className="h-4 w-4">×</span>
                Clear custom theme
              </span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
