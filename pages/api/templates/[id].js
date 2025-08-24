import { templateService } from '@/lib/services/templates';
import { getUserFromSession } from '@/lib/auth/session';

/**
 * @tool get_configuration_template
 * @description Get detailed information about a specific configuration template
 * @param {string} id - Template ID (UUID)
 * @returns {Object} Template object with id, name, type, config_json, description, created_by_user_id, usage_count, timestamps
 * @context Retrieve complete template details for preview or application to projects
 */

/**
 * @tool update_configuration_template
 * @description Update an existing configuration template (creator only)
 * @param {string} id - Template ID (UUID)
 * @param {string} [name] - Updated template name
 * @param {Object} [config_json] - Updated JSON configuration object
 * @param {string} [description] - Updated description
 * @param {string} [category] - Updated category
 * @returns {Object} Updated template object
 * @context Template creators can modify their templates; system templates cannot be updated
 */

/**
 * @tool delete_configuration_template
 * @description Delete a configuration template (creator only)
 * @param {string} id - Template ID (UUID)
 * @returns {Object} Deletion confirmation with deleted: boolean
 * @context Remove unwanted user templates; system templates cannot be deleted
 */

/**
 * @tool clone_configuration_template
 * @description Create a copy of an existing template with optional modifications
 * @param {string} id - Source template ID (UUID)
 * @param {string} [newName] - Name for cloned template (defaults to "OriginalName (Copy)")
 * @returns {Object} Newly created template object
 * @context Users can clone any template (including system templates) to create customized versions
 */

export default async function handler(req, res) {
  const user = await getUserFromSession(req, res);
  if (!user) return;

  const { id } = req.query;

  try {
    switch (req.method) {
      case 'GET':
        const template = await templateService.getTemplate(id);
        
        if (!template) {
          return res.status(404).json({ error: 'Template not found' });
        }

        res.json(template);
        break;

      case 'PUT':
        const updates = req.body;
        
        const updatedTemplate = await templateService.updateTemplate(id, updates, user.id);
        res.json(updatedTemplate);
        break;

      case 'DELETE':
        const result = await templateService.deleteTemplate(id, user.id);
        res.json(result);
        break;

      case 'POST':
        const { action, newName } = req.body;
        
        if (action === 'clone') {
          const clonedTemplate = await templateService.cloneTemplate(id, newName, user.id);
          res.status(201).json(clonedTemplate);
        } else {
          res.status(400).json({ error: 'Invalid action' });
        }
        break;

      default:
        res.setHeader('Allow', ['GET', 'PUT', 'DELETE', 'POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (error) {
    console.error('Template API error:', error);
    res.status(500).json({ error: error.message });
  }
}