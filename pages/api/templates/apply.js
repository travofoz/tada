import { templateService } from '@/lib/services/templates';
import { getUserFromSession } from '@/lib/auth/session';

/**
 * @tool apply_template_to_project
 * @description Apply a configuration template to a project with safety controls
 * @param {string} templateId - Template ID (UUID) to apply
 * @param {string} projectId - Target project ID (UUID)
 * @param {string} [teamId] - Team context ID for team projects
 * @param {string} [orgId] - Organization context ID for org projects
 * @param {boolean} [safeOnly=false] - Only apply safe changes (UI/display settings), ignore breaking changes
 * @param {boolean} [forceApply=false] - Apply all changes including breaking ones (requires statusMapping if tasks affected)
 * @param {Object} [statusMapping] - Map old task statuses to new ones (e.g., {"old_status": "new_status"})
 * @returns {Object} Application result with mode, changes applied, and task update info
 * @context Three modes: preview-only, safe-only (cosmetic changes), or full (with data migration)
 */

export default async function handler(req, res) {
  const user = await getUserFromSession(req, res);
  if (!user) return;

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  try {
    const { templateId, projectId, teamId, orgId, safeOnly, forceApply, statusMapping } = req.body;

    if (!templateId || !projectId) {
      return res.status(400).json({ 
        error: 'Template ID and project ID are required' 
      });
    }

    const result = await templateService.applyTemplateToProject(
      templateId, 
      projectId, 
      user.id, 
      { teamId, orgId, safeOnly, forceApply, statusMapping }
    );

    res.json(result);
  } catch (error) {
    console.error('Template application error:', error);
    res.status(500).json({ error: error.message });
  }
}