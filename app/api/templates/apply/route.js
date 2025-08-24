import { templateService } from '@/lib/services/templates';
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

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

export async function POST(request) {
  const user = await getUserFromSession(request);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { templateId, projectId, teamId, orgId, safeOnly, forceApply, statusMapping } = await request.json();

    if (!templateId || !projectId) {
      return Response.json({ 
        error: 'Template ID and project ID are required' 
      }, { status: 400 });
    }

    const result = await templateService.applyTemplateToProject(
      templateId, 
      projectId, 
      user.id, 
      { teamId, orgId, safeOnly, forceApply, statusMapping }
    );

    return Response.json(result);
  } catch (error) {
    console.error('Template application error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}