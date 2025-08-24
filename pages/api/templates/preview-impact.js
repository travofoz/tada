import { templateService } from '@/lib/services/templates';
import { getUserFromSession } from '@/lib/auth/session';

/**
 * @tool preview_template_impact
 * @description Preview the impact of applying a template to a project before confirmation
 * @param {string} templateId - Template ID (UUID) to preview
 * @param {string} projectId - Target project ID (UUID)
 * @param {string} [teamId] - Team context ID for team projects
 * @param {string} [orgId] - Organization context ID for org projects
 * @returns {Object} Impact analysis with affected tasks, status mapping suggestions, and conflict flags
 * @context Prevents data loss by showing what would change before applying template configurations
 */

export default async function handler(req, res) {
  const user = await getUserFromSession(req, res);
  if (!user) return;

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  try {
    const { templateId, projectId, teamId, orgId } = req.body;

    if (!templateId || !projectId) {
      return res.status(400).json({ 
        error: 'Template ID and project ID are required' 
      });
    }

    const impact = await templateService.previewTemplateImpact(
      templateId, 
      projectId, 
      user.id, 
      { teamId, orgId }
    );

    res.json(impact);
  } catch (error) {
    console.error('Template preview error:', error);
    res.status(500).json({ error: error.message });
  }
}