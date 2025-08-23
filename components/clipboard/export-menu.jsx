"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu';
import { 
  Download, 
  FileText, 
  Code2, 
  Database,
  FileSpreadsheet,
  Webhook,
  Zap,
  ExternalLink,
  Copy,
  Share2
} from 'lucide-react';
import { toast } from 'sonner';
import UniversalExporter from '@/lib/exporters';

export function ExportMenu({ items = [], type = 'clipboard' }) {
  const [isExporting, setIsExporting] = useState(false);

  const exportFormats = [
    { 
      key: 'json', 
      label: 'JSON', 
      icon: Code2, 
      description: 'Perfect for APIs and LLM processing',
      useCase: 'llm-processing'
    },
    { 
      key: 'csv', 
      label: 'CSV', 
      icon: FileSpreadsheet, 
      description: 'Import into Excel or Google Sheets',
      useCase: 'spreadsheet'
    },
    { 
      key: 'xml', 
      label: 'XML', 
      icon: Database, 
      description: 'Structured data for AI systems',
      useCase: 'llm-processing'
    },
    { 
      key: 'markdown', 
      label: 'Markdown', 
      icon: FileText, 
      description: 'Human-readable, diff-friendly format',
      useCase: 'documentation'
    }
  ];

  const handleExport = async (format) => {
    if (items.length === 0) {
      toast.error('No items to export');
      return;
    }

    setIsExporting(true);
    try {
      const content = UniversalExporter.export(items, format, type);
      const filename = UniversalExporter.generateFilename(
        `${type}_export`, 
        format
      );

      UniversalExporter.download(content, filename, format);

      toast.success(`${format.toUpperCase()} export complete!`, {
        description: `Downloaded ${filename}`
      });

    } catch (error) {
      console.error('Export error:', error);
      toast.error('Export failed', {
        description: error.message
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleSmartExport = async (useCase) => {
    if (items.length === 0) {
      toast.error('No items to export');
      return;
    }

    setIsExporting(true);
    try {
      const content = UniversalExporter.smartExport(items, type, useCase);
      const format = useCase === 'spreadsheet' ? 'csv' : 
                   useCase === 'documentation' ? 'markdown' : 
                   useCase.includes('llm') ? 'xml' : 'json';
      
      const filename = UniversalExporter.generateFilename(
        `${type}_${useCase}`, 
        format
      );

      UniversalExporter.download(content, filename, format);

      toast.success(`Smart export complete!`, {
        description: `Optimized for ${useCase}`
      });

    } catch (error) {
      console.error('Smart export error:', error);
      toast.error('Export failed', {
        description: error.message
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAll = async () => {
    if (items.length === 0) {
      toast.error('No items to export');
      return;
    }

    setIsExporting(true);
    try {
      const allFormats = UniversalExporter.exportAll(items, type);
      const manifest = UniversalExporter.createExportManifest(allFormats, {
        totalRecords: items.length,
        exportType: type
      });

      // Download manifest
      const manifestContent = JSON.stringify(manifest, null, 2);
      const manifestFilename = UniversalExporter.generateFilename(
        `${type}_export_manifest`, 
        'json'
      );
      
      UniversalExporter.download(manifestContent, manifestFilename, 'json');

      // Download each format
      for (const [format, content] of Object.entries(allFormats)) {
        if (content.error) continue;
        
        const filename = UniversalExporter.generateFilename(
          `${type}_export`, 
          format
        );
        UniversalExporter.download(content, filename, format);
      }

      toast.success('Complete export package ready!', {
        description: `All formats + manifest downloaded`
      });

    } catch (error) {
      console.error('Export all error:', error);
      toast.error('Export failed', {
        description: error.message
      });
    } finally {
      setIsExporting(false);
    }
  };

  const copyToClipboard = async (format) => {
    if (items.length === 0) {
      toast.error('No items to export');
      return;
    }

    try {
      const content = UniversalExporter.export(items, format, type);
      await navigator.clipboard.writeText(content);
      
      toast.success(`${format.toUpperCase()} copied!`, {
        description: 'Data copied to clipboard'
      });
    } catch (error) {
      console.error('Copy error:', error);
      toast.error('Copy failed', {
        description: error.message
      });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          disabled={isExporting || items.length === 0}
        >
          {isExporting ? (
            <>⏳ Exporting...</>
          ) : (
            <>
              <Download className="w-4 h-4 mr-2" />
              Export
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Export Options</DropdownMenuLabel>
        <DropdownMenuSeparator />

        {/* Individual Formats */}
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Individual Formats
        </DropdownMenuLabel>
        {exportFormats.map(format => {
          const Icon = format.icon;
          return (
            <DropdownMenuItem
              key={format.key}
              onClick={() => handleExport(format.key)}
              className="flex flex-col items-start p-3"
            >
              <div className="flex items-center gap-2 w-full">
                <Icon className="w-4 h-4" />
                <span className="font-medium">{format.label}</span>
              </div>
              <span className="text-xs text-muted-foreground mt-1">
                {format.description}
              </span>
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />

        {/* Smart Export Options */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Zap className="w-4 h-4 mr-2" />
            Smart Export
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem onClick={() => handleSmartExport('llm-processing')}>
              <Code2 className="w-4 h-4 mr-2" />
              For LLM Processing
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleSmartExport('spreadsheet')}>
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              For Spreadsheet
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleSmartExport('documentation')}>
              <FileText className="w-4 h-4 mr-2" />
              For Documentation
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleSmartExport('backup')}>
              <Database className="w-4 h-4 mr-2" />
              Full Backup
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        {/* Copy to Clipboard */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Copy className="w-4 h-4 mr-2" />
            Copy to Clipboard
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {exportFormats.map(format => (
              <DropdownMenuItem
                key={`copy-${format.key}`}
                onClick={() => copyToClipboard(format.key)}
              >
                <format.icon className="w-4 h-4 mr-2" />
                {format.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSeparator />

        {/* Complete Package */}
        <DropdownMenuItem onClick={handleExportAll} className="p-3">
          <div className="flex flex-col items-start w-full">
            <div className="flex items-center gap-2">
              <Share2 className="w-4 h-4" />
              <span className="font-medium">Complete Package</span>
            </div>
            <span className="text-xs text-muted-foreground mt-1">
              All formats + manifest file
            </span>
          </div>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        
        <div className="p-2 text-xs text-muted-foreground">
          {items.length} items • Perfect for LLMs, webhooks & APIs
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}