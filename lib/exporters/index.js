/**
 * Universal Data Exporter - The ultimate export system!
 * Supports CSV, JSON, XML, and Markdown for maximum compatibility
 * Perfect for LLMs, webhooks, conflict resolution, and data portability
 */

import { CSVExporter } from './csv-exporter.js';
import { JSONExporter } from './json-exporter.js';
import { XMLExporter } from './xml-exporter.js';
import { MarkdownExporter } from './markdown-exporter.js';

export class UniversalExporter {
  
  /**
   * Export data in any format
   */
  static export(data, format, type, options = {}) {
    const exporters = {
      csv: CSVExporter,
      json: JSONExporter,
      xml: XMLExporter,
      markdown: MarkdownExporter
    };

    const exporter = exporters[format.toLowerCase()];
    if (!exporter) {
      throw new Error(`Unsupported format: ${format}. Supported formats: ${Object.keys(exporters).join(', ')}`);
    }

    const methodName = `export${type.charAt(0).toUpperCase() + type.slice(1)}`;
    const method = exporter[methodName];
    
    if (!method) {
      throw new Error(`Export method ${methodName} not found for format ${format}`);
    }

    return method.call(exporter, data, options);
  }

  /**
   * Multi-format export - get all formats at once!
   */
  static exportAll(data, type, options = {}) {
    const formats = ['json', 'csv', 'xml', 'markdown'];
    const results = {};

    for (const format of formats) {
      try {
        results[format] = this.export(data, format, type, options);
      } catch (error) {
        results[format] = { error: error.message };
      }
    }

    return results;
  }

  /**
   * Smart export - choose best format based on use case
   */
  static smartExport(data, type, useCase) {
    const useCaseMap = {
      'llm-processing': 'xml',      // LLMs love structured XML
      'webhook': 'json',            // APIs prefer JSON
      'spreadsheet': 'csv',         // Excel/Sheets need CSV
      'documentation': 'markdown',   // Humans love markdown
      'conflict-resolution': 'markdown', // Diff-friendly
      'api-response': 'json',       // Standard for APIs
      'data-analysis': 'csv',       // Analytics tools
      'backup': 'json',             // Complete data preservation
      'human-readable': 'markdown'   // Most readable format
    };

    const format = useCaseMap[useCase] || 'json';
    return this.export(data, format, type);
  }

  /**
   * Create export manifest with metadata
   */
  static createExportManifest(exports, metadata = {}) {
    return {
      export_id: `export_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      created_at: new Date().toISOString(),
      version: '1.0.0',
      metadata: {
        source: 'tada-app',
        formats_included: Object.keys(exports),
        total_records: metadata.totalRecords || 0,
        ...metadata
      },
      exports: exports,
      checksums: this.generateChecksums(exports),
      usage_instructions: {
        csv: 'Import into spreadsheet applications or data analysis tools',
        json: 'Use with APIs, webhooks, or programmatic processing',
        xml: 'Optimal for LLM processing and structured data exchange',
        markdown: 'Human-readable format, perfect for documentation and conflict resolution'
      }
    };
  }

  /**
   * Generate checksums for data integrity
   */
  static generateChecksums(exports) {
    const checksums = {};
    
    for (const [format, content] of Object.entries(exports)) {
      if (typeof content === 'string') {
        // Simple hash for content integrity
        let hash = 0;
        for (let i = 0; i < content.length; i++) {
          const char = content.charCodeAt(i);
          hash = ((hash << 5) - hash) + char;
          hash = hash & hash; // Convert to 32bit integer
        }
        checksums[format] = Math.abs(hash).toString(16);
      }
    }
    
    return checksums;
  }

  /**
   * Validate export data
   */
  static validateExport(data, type) {
    const validators = {
      clipboard: (items) => Array.isArray(items) && items.every(item => 
        item.content && item.content_type
      ),
      tasks: (tasks) => Array.isArray(tasks) && tasks.every(task => 
        task.title
      ),
      team: (teamData) => teamData.id && teamData.name,
      chat: (chatData) => Array.isArray(chatData) || (chatData.team && Array.isArray(chatData.channels)),
      activity: (activities) => Array.isArray(activities) && activities.every(activity => 
        activity.action_type && activity.resource_type
      )
    };

    const validator = validators[type];
    if (!validator) {
      throw new Error(`No validator found for type: ${type}`);
    }

    if (!validator(data)) {
      throw new Error(`Invalid data structure for type: ${type}`);
    }

    return true;
  }

  /**
   * Prepare data for export with transformations
   */
  static prepareData(data, type, transformations = {}) {
    let processedData = Array.isArray(data) ? [...data] : { ...data };

    // Apply transformations
    if (transformations.filter) {
      processedData = processedData.filter(transformations.filter);
    }

    if (transformations.sort) {
      processedData.sort(transformations.sort);
    }

    if (transformations.limit) {
      processedData = processedData.slice(0, transformations.limit);
    }

    if (transformations.transform) {
      processedData = processedData.map(transformations.transform);
    }

    return processedData;
  }

  /**
   * Export with webhook integration
   */
  static async exportWithWebhook(data, type, webhookUrl, options = {}) {
    const exportData = this.smartExport(data, type, 'webhook');
    
    const payload = {
      event: 'data.exported',
      timestamp: new Date().toISOString(),
      data_type: type,
      export_format: 'json',
      data: exportData,
      metadata: options.metadata || {}
    };

    if (webhookUrl) {
      try {
        const response = await fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Export-Type': type,
            'X-Export-Timestamp': payload.timestamp
          },
          body: JSON.stringify(payload)
        });

        return {
          success: response.ok,
          status: response.status,
          webhook_response: await response.text(),
          export_data: exportData
        };
      } catch (error) {
        return {
          success: false,
          error: error.message,
          export_data: exportData
        };
      }
    }

    return { export_data: exportData };
  }

  /**
   * Create downloadable file blob
   */
  static createDownloadBlob(content, format) {
    const mimeTypes = {
      json: 'application/json',
      csv: 'text/csv',
      xml: 'application/xml',
      markdown: 'text/markdown'
    };

    const mimeType = mimeTypes[format] || 'text/plain';
    return new Blob([content], { type: `${mimeType};charset=utf-8;` });
  }

  /**
   * Trigger download in browser
   */
  static download(content, filename, format) {
    const blob = this.createDownloadBlob(content, format);
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  }

  /**
   * Generate filename with timestamp and format
   */
  static generateFilename(baseName, format, includeTimestamp = true) {
    let filename = baseName.replace(/[^a-zA-Z0-9-_]/g, '_');
    
    if (includeTimestamp) {
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      filename += `_${timestamp}`;
    }
    
    const extensions = {
      json: 'json',
      csv: 'csv', 
      xml: 'xml',
      markdown: 'md'
    };
    
    const extension = extensions[format] || format;
    return `${filename}.${extension}`;
  }
}

// Convenience exports
export { CSVExporter, JSONExporter, XMLExporter, MarkdownExporter };
export default UniversalExporter;