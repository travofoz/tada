import { templatesService } from '@/lib/services/templates';
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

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

export async function POST(request) {
  const user = await getUserFromSession(request);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { templateId, projectId, teamId, orgId } = await request.json();

    if (!templateId || !projectId) {
      return Response.json({ 
        error: 'Template ID and project ID are required' 
      }, { status: 400 });
    }

    const impact = await templatesService.previewTemplateImpact(
      templateId, 
      projectId, 
      user.id, 
      { teamId, orgId }
    );

    return Response.json(impact);
  } catch (error) {
    console.error('Template preview error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}