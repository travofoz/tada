"use client";

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter 
} from '@/components/ui/dialog';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Clipboard, 
  Plus, 
  Copy, 
  Edit, 
  Trash2, 
  Search,
  Heart,
  HeartOff,
  ExternalLink,
  Code,
  FileText,
  Star,
  Clock,
  Hash
} from 'lucide-react';
import { toast } from 'sonner';
import { ExportMenu } from './export-menu';

const contentTypeIcons = {
  text: FileText,
  url: ExternalLink,
  code: Code,
  snippet: Hash
};

const contentTypeOptions = [
  { value: 'text', label: 'Text', icon: FileText },
  { value: 'url', label: 'URL/Link', icon: ExternalLink },
  { value: 'code', label: 'Code', icon: Code },
  { value: 'snippet', label: 'Snippet', icon: Hash }
];

export function ClipboardPanel() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [showFavorites, setShowFavorites] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    contentType: 'text',
    tags: []
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newTag, setNewTag] = useState('');
  const searchDebounce = useRef(null);

  useEffect(() => {
    fetchItems();
  }, [selectedType, showFavorites]);

  useEffect(() => {
    if (searchDebounce.current) {
      clearTimeout(searchDebounce.current);
    }
    
    searchDebounce.current = setTimeout(() => {
      if (searchQuery) {
        searchItems();
      } else {
        fetchItems();
      }
    }, 300);

    return () => {
      if (searchDebounce.current) {
        clearTimeout(searchDebounce.current);
      }
    };
  }, [searchQuery]);

  const fetchItems = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedType) params.set('type', selectedType);
      if (showFavorites) params.set('favorites', 'true');
      
      const response = await fetch(`/api/clipboard?${params}`);
      if (response.ok) {
        const data = await response.json();
        setItems(data.items || []);
      }
    } catch (error) {
      console.error('Error fetching clipboard items:', error);
    } finally {
      setLoading(false);
    }
  };

  const searchItems = async () => {
    try {
      const response = await fetch(`/api/clipboard?q=${encodeURIComponent(searchQuery)}`);
      if (response.ok) {
        const data = await response.json();
        setItems(data.items || []);
      }
    } catch (error) {
      console.error('Error searching clipboard items:', error);
    }
  };

  const copyToClipboard = async (item) => {
    try {
      await navigator.clipboard.writeText(item.content);
      
      // Record usage
      await fetch(`/api/clipboard/${item.id}/use`, { method: 'POST' });
      
      toast.success('Copied to clipboard!', {
        description: item.title || 'Content copied successfully'
      });

      // Update local usage count
      setItems(prevItems => 
        prevItems.map(i => 
          i.id === item.id 
            ? { ...i, usage_count: i.usage_count + 1, last_used_at: new Date().toISOString() }
            : i
        )
      );

    } catch (error) {
      console.error('Error copying to clipboard:', error);
      toast.error('Copy failed', {
        description: 'Could not copy to clipboard'
      });
    }
  };

  const handleAddFromClipboard = async () => {
    try {
      const clipboardContent = await navigator.clipboard.readText();
      setFormData({
        title: '',
        content: clipboardContent,
        contentType: clipboardContent.includes('://') ? 'url' : 'text',
        tags: []
      });
      setIsAddDialogOpen(true);
    } catch (error) {
      console.error('Error reading clipboard:', error);
      setIsAddDialogOpen(true); // Open dialog anyway so user can manually paste
    }
  };

  const handleCreateItem = async (e) => {
    e.preventDefault();
    if (!formData.content.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/clipboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const result = await response.json();
        setItems(prev => [result.item, ...prev]);
        setFormData({ title: '', content: '', contentType: 'text', tags: [] });
        setIsAddDialogOpen(false);
        toast.success('Item added!', {
          description: 'Clipboard item saved successfully'
        });
      } else {
        throw new Error('Failed to create item');
      }
    } catch (error) {
      console.error('Error creating clipboard item:', error);
      toast.error('Error', {
        description: 'Failed to save clipboard item'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditItem = async (e) => {
    e.preventDefault();
    if (!formData.content.trim() || isSubmitting || !editingItem) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/clipboard/${editingItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const result = await response.json();
        setItems(prev => prev.map(item => 
          item.id === editingItem.id ? result.item : item
        ));
        setIsEditDialogOpen(false);
        setEditingItem(null);
        toast.success('Item updated!', {
          description: 'Clipboard item updated successfully'
        });
      } else {
        throw new Error('Failed to update item');
      }
    } catch (error) {
      console.error('Error updating clipboard item:', error);
      toast.error('Error', {
        description: 'Failed to update clipboard item'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!confirm('Are you sure you want to delete this clipboard item?')) {
      return;
    }

    try {
      const response = await fetch(`/api/clipboard/${itemId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setItems(prev => prev.filter(item => item.id !== itemId));
        toast.success('Item deleted', {
          description: 'Clipboard item removed successfully'
        });
      } else {
        throw new Error('Failed to delete item');
      }
    } catch (error) {
      console.error('Error deleting clipboard item:', error);
      toast.error('Error', {
        description: 'Failed to delete clipboard item'
      });
    }
  };

  const toggleFavorite = async (item) => {
    try {
      const response = await fetch(`/api/clipboard/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFavorite: !item.is_favorite })
      });

      if (response.ok) {
        const result = await response.json();
        setItems(prev => prev.map(i => 
          i.id === item.id ? result.item : i
        ));
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  const openEditDialog = (item) => {
    setEditingItem(item);
    setFormData({
      title: item.title || '',
      content: item.content,
      contentType: item.content_type,
      tags: item.tags || []
    });
    setIsEditDialogOpen(true);
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getContentPreview = (content, maxLength = 100) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6 flex items-center justify-center h-32">
          <div>Loading clipboard...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div 
      className="space-y-4"
      role="application"
      aria-label="Cloud clipboard management tool"
      data-tool-context="clipboard,management"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Clipboard className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Cloud Clipboard</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportMenu items={items} type="clipboard" />
          <Button 
            onClick={handleAddFromClipboard} 
            size="sm"
            aria-label="Add content from system clipboard"
            aria-describedby="Reads content from system clipboard and adds it as a new item"
            data-tool-action="clipboard.addFromSystem"
          >
            <Plus className="w-4 h-4 mr-2" aria-hidden="true" />
            Add from Clipboard
          </Button>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline">
                <Plus className="w-4 h-4 mr-2" />
                Add Item
              </Button>
            </DialogTrigger>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search clipboard items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              aria-label="Search clipboard items"
              aria-describedby="Filter clipboard items by title, content, or tags"
              data-tool-action="clipboard.search"
              data-tool-params="query"
            />
          </div>
        </div>
        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All types</SelectItem>
            {contentTypeOptions.map(option => (
              <SelectItem key={option.value} value={option.value}>
                <div className="flex items-center gap-2">
                  <option.icon className="w-4 h-4" />
                  {option.label}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant={showFavorites ? 'default' : 'outline'}
          size="sm"
          onClick={() => setShowFavorites(!showFavorites)}
        >
          <Star className="w-4 h-4 mr-2" />
          Favorites
        </Button>
      </div>

      {/* Items List */}
      <ScrollArea className="h-96">
        <div className="space-y-3">
          {items.map(item => {
            const Icon = contentTypeIcons[item.content_type] || FileText;
            return (
              <Card key={item.id}>
                <CardContent className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Icon className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium truncate">
                          {item.title || 'Untitled'}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {item.content_type}
                        </Badge>
                        {item.is_favorite && (
                          <Heart className="w-4 h-4 text-red-500 fill-current" />
                        )}
                      </div>
                      
                      <div className="mb-2 break-words rounded bg-muted/50 p-2 font-mono text-sm text-muted-foreground">
                        {getContentPreview(item.content)}
                      </div>

                      {item.tags?.length > 0 && (
                        <div className="flex items-center gap-1 mb-2">
                          {item.tags.map(tag => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:gap-4">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(item.created_at)}
                        </div>
                        {item.usage_count > 0 && (
                          <div className="flex items-center gap-1">
                            <Copy className="w-3 h-3" />
                            Used {item.usage_count} times
                          </div>
                        )}
                        {item.last_used_at && (
                          <div>
                            Last used: {formatDate(item.last_used_at)}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 self-end sm:ml-4 sm:self-auto">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyToClipboard(item)}
                        aria-label={`Copy ${item.title || 'content'} to system clipboard`}
                        aria-describedby="Copies content to system clipboard and tracks usage"
                        data-tool-action="clipboard.copyToSystem"
                        data-tool-params="itemId,content"
                      >
                        <Copy className="w-4 h-4" aria-hidden="true" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleFavorite(item)}
                      >
                        {item.is_favorite ? (
                          <Heart className="w-4 h-4 text-red-500 fill-current" />
                        ) : (
                          <HeartOff className="w-4 h-4" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEditDialog(item)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteItem(item.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {items.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center">
                <Clipboard className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-medium mb-2">No clipboard items yet</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Add items to save frequently used text, URLs, and code snippets.
                </p>
                <Button onClick={handleAddFromClipboard}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add from Clipboard
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </ScrollArea>

      {/* Add Item Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Clipboard Item</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateItem} className="space-y-4">
            <div>
              <label className="text-sm font-medium">Title (optional)</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Give it a name..."
              />
            </div>

            <div>
              <label className="text-sm font-medium">Content *</label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Paste or type your content here..."
                rows={4}
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium">Type</label>
              <Select 
                value={formData.contentType} 
                onValueChange={(value) => setFormData({ ...formData, contentType: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {contentTypeOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center gap-2">
                        <option.icon className="w-4 h-4" />
                        {option.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Tags</label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="Add a tag..."
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                />
                <Button type="button" size="sm" onClick={addTag}>Add</Button>
              </div>
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {formData.tags.map(tag => (
                    <Badge key={tag} variant="secondary" className="cursor-pointer" onClick={() => removeTag(tag)}>
                      {tag} ×
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Adding...' : 'Add Item'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Item Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Clipboard Item</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditItem} className="space-y-4">
            <div>
              <label className="text-sm font-medium">Title (optional)</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Give it a name..."
              />
            </div>

            <div>
              <label className="text-sm font-medium">Content *</label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Paste or type your content here..."
                rows={4}
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium">Type</label>
              <Select 
                value={formData.contentType} 
                onValueChange={(value) => setFormData({ ...formData, contentType: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {contentTypeOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center gap-2">
                        <option.icon className="w-4 h-4" />
                        {option.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Tags</label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="Add a tag..."
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                />
                <Button type="button" size="sm" onClick={addTag}>Add</Button>
              </div>
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {formData.tags.map(tag => (
                    <Badge key={tag} variant="secondary" className="cursor-pointer" onClick={() => removeTag(tag)}>
                      {tag} ×
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Updating...' : 'Update Item'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}