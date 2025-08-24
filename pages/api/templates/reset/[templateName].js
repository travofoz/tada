import { templateService } from '@/lib/services/templates';
import { getUserFromSession } from '@/lib/auth/session';

/**
 * @tool reset_project_to_template
 * @description Reset project configuration to a system template (tada-hybrid, kanban, scrum)
 * @param {string} templateName - System template name (tada-hybrid, kanban, scrum, simple)
 * @param {string} projectId - Target project ID (UUID)
 * @param {string} [teamId] - Team context ID for team projects  
 * @param {string} [orgId] - Organization context ID for org projects
 * @returns {Object} Reset result with applied template name and configuration
 * @context Quickly restore project to proven methodology defaults with single command
 */

export default async function handler(req, res) {
  const user = await getUserFromSession(req, res);
  if (!user) return;

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  try {
    const { templateName } = req.query;
    const { projectId, teamId, orgId } = req.body;

    if (!projectId) {
      return res.status(400).json({ 
        error: 'Project ID is required' 
      });
    }

    // Map template names to system template lookup
    const templateMap = {
      'tada-hybrid': 'hybrid',
      'hybrid': 'hybrid', 
      'kanban': 'kanban',
      'scrum': 'scrum',
      'simple': 'simple',
      'custom': 'custom'
    };

    const mappedName = templateMap[templateName?.toLowerCase()];
    if (!mappedName) {
      return res.status(400).json({ 
        error: `Invalid template name. Available: ${Object.keys(templateMap).join(', ')}` 
      });
    }

    // Find system template by name
    const systemTemplate = await templateService.getSystemTemplate(mappedName);
    if (!systemTemplate) {
      return res.status(404).json({ 
        error: `System template '${templateName}' not found` 
      });
    }

    // Apply the system template
    const result = await templateService.applyTemplateToProject(
      systemTemplate.id,
      projectId,
      user.id,
      { teamId, orgId }
    );

    res.json({
      applied: result.applied,
      template: `${templateName} (${systemTemplate.name})`,
      settings: result.settings,
      message: `Project reset to ${templateName} methodology defaults`
    });

  } catch (error) {
    console.error('Template reset error:', error);
    res.status(500).json({ error: error.message });
  }
}