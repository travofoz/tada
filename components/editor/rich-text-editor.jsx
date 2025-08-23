"use client";

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Link,
  Image,
  List,
  ListOrdered,
  Quote,
  Heading1,
  Heading2,
  Heading3,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Table,
  Check,
  X,
  Eye,
  Edit3,
  FileText,
  Download,
  Upload,
  Palette,
  Type,
  Monitor,
  Smartphone,
  Tablet
} from 'lucide-react';
import { toast } from 'sonner';

export function RichTextEditor({ 
  initialContent = '', 
  onSave, 
  placeholder = 'Start writing...',
  showPreview = false,
  className = ''
}) {
  const [content, setContent] = useState(initialContent);
  const [isPreview, setIsPreview] = useState(showPreview);
  const [selectedFormat, setSelectedFormat] = useState('paragraph');
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [readingTime, setReadingTime] = useState(0);
  const [viewMode, setViewMode] = useState('desktop');
  const [theme, setTheme] = useState('default');
  
  const editorRef = useRef(null);
  const previewRef = useRef(null);

  useEffect(() => {
    updateStats(content);
  }, [content]);

  const updateStats = (text) => {
    const words = text.trim().split(/\s+/).filter(word => word.length > 0).length;
    const chars = text.length;
    const reading = Math.ceil(words / 200); // 200 WPM average
    
    setWordCount(words);
    setCharCount(chars);
    setReadingTime(reading);
  };

  const formatText = (command, value = null) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  };

  const insertText = (text) => {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      range.insertNode(document.createTextNode(text));
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    editorRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    // Shortcuts
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 'b':
          e.preventDefault();
          formatText('bold');
          break;
        case 'i':
          e.preventDefault();
          formatText('italic');
          break;
        case 'u':
          e.preventDefault();
          formatText('underline');
          break;
        case 's':
          e.preventDefault();
          handleSave();
          break;
        case 'p':
          e.preventDefault();
          setIsPreview(!isPreview);
          break;
      }
    }

    // Auto-formatting
    if (e.key === 'Enter') {
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const container = range.commonAncestorContainer;
        const text = container.textContent || '';
        
        // Auto-create lists
        if (text.trim().match(/^[-*+]\s/)) {
          e.preventDefault();
          formatText('insertUnorderedList');
        } else if (text.trim().match(/^\d+\.\s/)) {
          e.preventDefault();
          formatText('insertOrderedList');
        }
      }
    }

    // Auto-complete brackets and quotes
    if (['(', '[', '{', '"', "'"].includes(e.key)) {
      const pairs = {
        '(': ')',
        '[': ']', 
        '{': '}',
        '"': '"',
        "'": "'"
      };
      
      setTimeout(() => {
        insertText(pairs[e.key]);
        // Move cursor back
        const selection = window.getSelection();
        if (selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          range.setStart(range.startContainer, range.startOffset - 1);
          range.collapse(true);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }, 10);
    }
  };

  const handleInput = (e) => {
    const newContent = e.target.innerHTML;
    setContent(newContent);
    updateStats(e.target.textContent);
  };

  const handleSave = () => {
    if (onSave) {
      onSave(content);
      toast.success('Content saved successfully!');
    }
  };

  const exportContent = (format) => {
    let exportData;
    let filename;
    let mimeType;

    switch (format) {
      case 'html':
        exportData = content;
        filename = 'document.html';
        mimeType = 'text/html';
        break;
      case 'markdown':
        exportData = htmlToMarkdown(content);
        filename = 'document.md';
        mimeType = 'text/markdown';
        break;
      case 'txt':
        exportData = editorRef.current?.textContent || '';
        filename = 'document.txt';
        mimeType = 'text/plain';
        break;
      case 'json':
        exportData = JSON.stringify({ 
          content, 
          stats: { wordCount, charCount, readingTime },
          timestamp: new Date().toISOString()
        }, null, 2);
        filename = 'document.json';
        mimeType = 'application/json';
        break;
    }

    const blob = new Blob([exportData], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success(`Exported as ${format.toUpperCase()}`);
  };

  const htmlToMarkdown = (html) => {
    return html
      .replace(/<h1>/g, '# ')
      .replace(/<\/h1>/g, '\n\n')
      .replace(/<h2>/g, '## ')
      .replace(/<\/h2>/g, '\n\n')
      .replace(/<h3>/g, '### ')
      .replace(/<\/h3>/g, '\n\n')
      .replace(/<strong>/g, '**')
      .replace(/<\/strong>/g, '**')
      .replace(/<em>/g, '*')
      .replace(/<\/em>/g, '*')
      .replace(/<code>/g, '`')
      .replace(/<\/code>/g, '`')
      .replace(/<blockquote>/g, '> ')
      .replace(/<\/blockquote>/g, '\n\n')
      .replace(/<br>/g, '\n')
      .replace(/<[^>]*>/g, '')
      .replace(/\n\n+/g, '\n\n');
  };

  const insertTemplate = (template) => {
    let templateContent = '';
    
    switch (template) {
      case 'meeting-notes':
        templateContent = `<h2>Meeting Notes - ${new Date().toLocaleDateString()}</h2>
<h3>Attendees</h3>
<ul>
<li>Name 1</li>
<li>Name 2</li>
</ul>
<h3>Agenda</h3>
<ol>
<li>Topic 1</li>
<li>Topic 2</li>
</ol>
<h3>Action Items</h3>
<ul>
<li>[ ] Task 1 - Assigned to</li>
<li>[ ] Task 2 - Assigned to</li>
</ul>`;
        break;
      case 'project-brief':
        templateContent = `<h1>Project Brief</h1>
<h2>Overview</h2>
<p>Brief description of the project...</p>
<h2>Objectives</h2>
<ul>
<li>Objective 1</li>
<li>Objective 2</li>
</ul>
<h2>Timeline</h2>
<p>Expected completion: [Date]</p>
<h2>Resources</h2>
<p>Team members, budget, tools...</p>`;
        break;
      case 'task-description':
        templateContent = `<h2>Task: [Title]</h2>
<h3>Description</h3>
<p>Detailed description of what needs to be done...</p>
<h3>Acceptance Criteria</h3>
<ul>
<li>Criteria 1</li>
<li>Criteria 2</li>
</ul>
<h3>Estimated Time</h3>
<p>[X hours/days]</p>
<h3>Dependencies</h3>
<p>What this task depends on...</p>`;
        break;
      case 'code-review':
        templateContent = `<h2>Code Review - PR #[Number]</h2>
<h3>Changes Summary</h3>
<p>Brief description of changes...</p>
<h3>Testing</h3>
<ul>
<li>[ ] Unit tests pass</li>
<li>[ ] Integration tests pass</li>
<li>[ ] Manual testing completed</li>
</ul>
<h3>Review Comments</h3>
<p>Feedback and suggestions...</p>
<h3>Approval</h3>
<p>✅ Approved | ❌ Needs Changes | 🤔 Comments</p>`;
        break;
    }
    
    editorRef.current.innerHTML = templateContent;
    setContent(templateContent);
    updateStats(editorRef.current.textContent);
  };

  const toolbarButtons = [
    { command: 'bold', icon: Bold, tooltip: 'Bold (Ctrl+B)' },
    { command: 'italic', icon: Italic, tooltip: 'Italic (Ctrl+I)' },
    { command: 'underline', icon: Underline, tooltip: 'Underline (Ctrl+U)' },
    { command: 'strikethrough', icon: Strikethrough, tooltip: 'Strikethrough' },
    { type: 'separator' },
    { command: 'formatBlock', value: 'h1', icon: Heading1, tooltip: 'Heading 1' },
    { command: 'formatBlock', value: 'h2', icon: Heading2, tooltip: 'Heading 2' },
    { command: 'formatBlock', value: 'h3', icon: Heading3, tooltip: 'Heading 3' },
    { type: 'separator' },
    { command: 'insertUnorderedList', icon: List, tooltip: 'Bullet List' },
    { command: 'insertOrderedList', icon: ListOrdered, tooltip: 'Numbered List' },
    { command: 'formatBlock', value: 'blockquote', icon: Quote, tooltip: 'Quote' },
    { command: 'formatBlock', value: 'pre', icon: Code, tooltip: 'Code Block' },
    { type: 'separator' },
    { command: 'justifyLeft', icon: AlignLeft, tooltip: 'Align Left' },
    { command: 'justifyCenter', icon: AlignCenter, tooltip: 'Align Center' },
    { command: 'justifyRight', icon: AlignRight, tooltip: 'Align Right' },
  ];

  const getViewModeClass = () => {
    switch (viewMode) {
      case 'mobile': return 'max-w-sm mx-auto';
      case 'tablet': return 'max-w-2xl mx-auto';
      case 'desktop': return 'max-w-full';
      default: return 'max-w-full';
    }
  };

  const getThemeClass = () => {
    switch (theme) {
      case 'dark': return 'bg-gray-900 text-white';
      case 'sepia': return 'bg-yellow-50 text-yellow-900';
      case 'high-contrast': return 'bg-black text-white';
      default: return 'bg-white text-gray-900';
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Toolbar */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Rich Text Editor</CardTitle>
            <div className="flex items-center gap-2">
              {/* View Mode Selector */}
              <Select value={viewMode} onValueChange={setViewMode}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desktop"><Monitor className="w-4 h-4 mr-2" />Desktop</SelectItem>
                  <SelectItem value="tablet"><Tablet className="w-4 h-4 mr-2" />Tablet</SelectItem>
                  <SelectItem value="mobile"><Smartphone className="w-4 h-4 mr-2" />Mobile</SelectItem>
                </SelectContent>
              </Select>

              {/* Theme Selector */}
              <Select value={theme} onValueChange={setTheme}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="sepia">Sepia</SelectItem>
                  <SelectItem value="high-contrast">High Contrast</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant={isPreview ? "default" : "outline"}
                size="sm"
                onClick={() => setIsPreview(!isPreview)}
              >
                {isPreview ? <Edit3 className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pb-3">
          {/* Format Toolbar */}
          <div className="flex flex-wrap items-center gap-1 mb-3">
            {toolbarButtons.map((button, index) => {
              if (button.type === 'separator') {
                return <Separator key={index} orientation="vertical" className="h-6 mx-1" />;
              }
              
              const Icon = button.icon;
              return (
                <Button
                  key={index}
                  variant="ghost"
                  size="sm"
                  onClick={() => formatText(button.command, button.value)}
                  title={button.tooltip}
                  className="h-8 w-8 p-0"
                >
                  <Icon className="w-4 h-4" />
                </Button>
              );
            })}

            <Separator orientation="vertical" className="h-6 mx-1" />

            {/* Templates */}
            <Select value="" onValueChange={insertTemplate}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Templates" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="meeting-notes">Meeting Notes</SelectItem>
                <SelectItem value="project-brief">Project Brief</SelectItem>
                <SelectItem value="task-description">Task Description</SelectItem>
                <SelectItem value="code-review">Code Review</SelectItem>
              </SelectContent>
            </Select>

            {/* Export Options */}
            <Select value="" onValueChange={exportContent}>
              <SelectTrigger className="w-24">
                <SelectValue placeholder="Export" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="html">HTML</SelectItem>
                <SelectItem value="markdown">Markdown</SelectItem>
                <SelectItem value="txt">Plain Text</SelectItem>
                <SelectItem value="json">JSON</SelectItem>
              </SelectContent>
            </Select>

            {/* Save Button */}
            <Button onClick={handleSave} size="sm" className="ml-auto">
              <Check className="w-4 h-4 mr-2" />
              Save (Ctrl+S)
            </Button>
          </div>

          {/* Stats Bar */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>{wordCount} words</span>
            <span>{charCount} characters</span>
            <span>{readingTime} min read</span>
            <Badge variant="outline" className="ml-auto">
              {isPreview ? 'Preview Mode' : 'Edit Mode'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Editor/Preview */}
      <Card className={getViewModeClass()}>
        <CardContent className="p-0">
          <div className={`transition-all duration-200 ${getThemeClass()}`}>
            {isPreview ? (
              <ScrollArea className="h-96 p-6">
                <div 
                  ref={previewRef}
                  className="prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: content }}
                />
              </ScrollArea>
            ) : (
              <div
                ref={editorRef}
                contentEditable
                className="h-96 p-6 outline-none overflow-y-auto resize-none"
                style={{ minHeight: '384px' }}
                onInput={handleInput}
                onKeyDown={handleKeyDown}
                data-placeholder={placeholder}
                suppressContentEditableWarning={true}
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => formatText('removeFormat')}>
            Clear Formatting
          </Button>
          <Button variant="outline" size="sm" onClick={() => formatText('selectAll')}>
            Select All
          </Button>
        </div>
        
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Ctrl+B: Bold</span>
          <span>•</span>
          <span>Ctrl+I: Italic</span>
          <span>•</span>
          <span>Ctrl+P: Preview</span>
        </div>
      </div>
    </div>
  );
}