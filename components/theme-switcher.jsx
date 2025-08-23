
"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "@/components/ui/dropdown-menu";
import { useSession, signOut } from "next-auth/react";
import { modeMeta, customThemesMeta } from "@/lib/themes";
import { getCategorizedThemes } from "@/lib/theme-categories";
import { useCustomTheme } from "@/components/theme-provider";

export function ThemeSwitcher() {
  const { setTheme, resolvedTheme } = useTheme(); // For light/dark/system
  const { customTheme, setCustomTheme } = useCustomTheme(); // For custom themes
  const { data: session } = useSession();
  const [mounted, setMounted] = React.useState(false);
  const categorizedThemes = getCategorizedThemes();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleModeChange = (mode) => {
    console.log('🌗 Changing mode to:', mode);
    setTheme(mode);
  };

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
      <Button variant="outline" size="sm" className="gap-2" disabled>
        <Palette className="h-4 w-4" />
        <span>Theme</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          {resolvedTheme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          <span className="hidden sm:inline-block">
            {customTheme ? customTheme : 'Theme'}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {modeMeta.map((mode) => (
          <DropdownMenuItem key={mode.name} onClick={() => handleModeChange(mode.name)}>
            {mode.label} {resolvedTheme === mode.name && '✓'}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        {Object.entries(categorizedThemes).map(([categoryKey, category]) => (
          <DropdownMenuSub key={categoryKey}>
            <DropdownMenuSubTrigger>
              <Palette className="h-4 w-4 mr-2" />
              {category.label}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {category.themes.map((themeName) => {
                const themeLabel = customThemesMeta.find(t => t.name === themeName)?.label || themeName;
                return (
                  <DropdownMenuItem 
                    key={themeName} 
                    onClick={() => handleCustomThemeChange(themeName)}
                  >
                    {themeLabel} {customTheme === themeName && '✓'}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ))}
        {session && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => signOut({ redirect: true, callbackUrl: '/auth/login' })}>
              Sign Out
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
