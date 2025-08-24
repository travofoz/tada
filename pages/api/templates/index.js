import { templateService } from '@/lib/services/templates';
import { getUserFromSession } from '@/lib/auth/session';

/**
 * @tool browse_configuration_templates
 * @description Browse available configuration templates by type with filtering options
 * @param {string} type - Template type (board_config, waterfall_config, notification_config, etc.)
 * @param {string} [category] - Filter by category (system, user, ai_generated, shared)
 * @param {boolean} [includeUsage=false] - Include usage statistics in response
 * @param {number} [limit] - Maximum number of templates to return
 * @returns {Object[]} Array of template objects with id, name, type, config_json, description, category, usage_count, created_at
 * @context Allows users to discover and browse workflow templates when configuring projects
 */

/**
 * @tool create_configuration_template
 * @description Create a new configuration template from current project settings
 * @param {string} name - Template name (e.g., "Marketing Kanban", "Dev Team Scrum")
 * @param {string} type - Template type (board_config, waterfall_config, notification_config, etc.)
 * @param {Object} config_json - JSON configuration object containing workflow settings
 * @param {string} [description] - Optional description explaining template purpose
 * @param {string} [category=user] - Template category (user, ai_generated, shared)
 * @returns {Object} Created template object with generated ID and metadata
 * @context Users can save successful workflow configurations as reusable templates
 */

export default async function handler(req, res) {
  const user = await getUserFromSession(req, res);
  if (!user) return;

  try {
    switch (req.method) {
      case 'GET':
        const { type, category, includeUsage, limit } = req.query;
        
        if (!type) {
          return res.status(400).json({ error: 'Template type is required' });
        }

        const templates = await templateService.getTemplatesByType(type, {
          category,
          includeUsage: includeUsage === 'true',
          limit: limit ? parseInt(limit) : undefined
        });

        res.json(templates);
        break;

      case 'POST':
        const { name, type: templateType, config_json, description, category: templateCategory } = req.body;

        if (!name || !templateType || !config_json) {
          return res.status(400).json({ 
            error: 'Template name, type, and config_json are required' 
          });
        }

        const newTemplate = await templateService.createTemplate({
          name,
          type: templateType,
          config_json,
          description,
          category: templateCategory
        }, user.id);

        res.status(201).json(newTemplate);
        break;

      default:
        res.setHeader('Allow', ['GET', 'POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (error) {
    console.error('Templates API error:', error);
    res.status(500).json({ error: error.message });
  }
}