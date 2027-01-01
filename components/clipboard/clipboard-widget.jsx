"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { 
  Clipboard, 
  Plus, 
  Copy, 
  ExternalLink,
  Code,
  FileText,
  Hash,
  Heart,
  Search,
  Settings
} from 'lucide-react';
import { toast } from 'sonner';

const contentTypeIcons = {
  text: FileText,
  url: ExternalLink,
  code: Code,
  snippet: Hash
};

export function ClipboardWidget({ onOpenFullPanel, showLabel = false }) {
  const [items, setItems] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchRecentItems();
    }
  }, [isOpen]);

  const fetchRecentItems = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/clipboard?limit=10');
      if (response.ok) {
        const data = await response.json();
        setItems(data.items || []);
      }
    } catch (error) {
      console.error('Error fetching clipboard items:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddFromClipboard = async () => {
    try {
      const clipboardContent = await navigator.clipboard.readText();
      
      if (!clipboardContent.trim()) {
        toast.error('Clipboard is empty', {
          description: 'Nothing to add from clipboard'
        });
        return;
      }

      const response = await fetch('/api/clipboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content: clipboardContent,
          contentType: clipboardContent.includes('://') ? 'url' : 'text'
        })
      });

      if (response.ok) {
        const result = await response.json();
        setItems(prev => [result.item, ...prev.slice(0, 9)]); // Keep only top 10
        toast.success('Added to clipboard!', {
          description: 'Content saved to your cloud clipboard'
        });
      } else {
        throw new Error('Failed to save');
      }
    } catch (error) {
      console.error('Error adding from clipboard:', error);
      toast.error('Error', {
        description: 'Failed to add clipboard content'
      });
    }
  };

  const copyToClipboard = async (item) => {
    try {
      await navigator.clipboard.writeText(item.content);
      
      // Record usage
      await fetch(`/api/clipboard/${item.id}/use`, { method: 'POST' });
      
      toast.success('Copied!', {
        description: item.title || 'Content copied to clipboard'
      });

      setIsOpen(false); // Close popover after copying

    } catch (error) {
      console.error('Error copying to clipboard:', error);
      toast.error('Copy failed', {
        description: 'Could not copy to clipboard'
      });
    }
  };

  const getContentPreview = (content, maxLength = 40) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm"
          className="relative"
          aria-label="Open clipboard"
        >
          <Clipboard className="w-4 h-4" />
          {showLabel && <span className="text-sm">Clipboard</span>}
          {items.length > 0 && (
            <Badge 
              variant="secondary" 
              className="absolute -top-2 -right-2 h-5 w-5 p-0 text-xs"
            >
              {items.length > 9 ? '9+' : items.length}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[calc(100vw-1rem)] sm:w-80 p-0" side="bottom" align="end">
        <div className="flex items-center justify-between p-3 border-b">
          <div className="flex items-center gap-2">
            <Clipboard className="w-4 h-4" />
            <span className="font-medium">Cloud Clipboard</span>
          </div>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={handleAddFromClipboard}>
              <Plus className="w-3 h-3" />
            </Button>
            {onOpenFullPanel && (
              <Button size="sm" variant="ghost" onClick={() => {
                onOpenFullPanel();
                setIsOpen(false);
              }}>
                <Settings className="w-3 h-3" />
              </Button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            Loading...
          </div>
        ) : items.length === 0 ? (
          <div className="p-4 text-center">
            <Clipboard className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground mb-3">
              No saved items yet
            </p>
            <Button size="sm" onClick={handleAddFromClipboard}>
              <Plus className="w-3 h-3 mr-1" />
              Add from Clipboard
            </Button>
          </div>
        ) : (
          <ScrollArea className="max-h-64">
            <div className="p-2">
              {items.map(item => {
                const Icon = contentTypeIcons[item.content_type] || FileText;
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 p-2 rounded hover:bg-muted/50 cursor-pointer group"
                    onClick={() => copyToClipboard(item)}
                  >
                    <Icon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium truncate">
                          {item.title || 'Untitled'}
                        </span>
                        {item.is_favorite && (
                          <Heart className="w-3 h-3 text-red-500 fill-current flex-shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono truncate">
                        {getContentPreview(item.content)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100">
                      <Badge variant="outline" className="text-xs">
                        {item.content_type}
                      </Badge>
                      <Copy className="w-3 h-3 text-muted-foreground" />
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}

        {items.length > 0 && (
          <div className="p-2 border-t bg-muted/30">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Click any item to copy</span>
              {onOpenFullPanel && (
                <Button 
                  variant="link" 
                  size="sm" 
                  className="h-auto p-0 text-xs"
                  onClick={() => {
                    onOpenFullPanel();
                    setIsOpen(false);
                  }}
                >
                  View All
                </Button>
              )}
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}