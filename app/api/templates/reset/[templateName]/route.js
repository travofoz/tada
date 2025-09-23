import { templatesService } from '@/lib/services/templates';
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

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

export async function POST(request, { params }) {
  const user = await getUserFromSession(request);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { templateName } = params;
    const { projectId, teamId, orgId } = await request.json();

    if (!projectId) {
      return Response.json({ 
        error: 'Project ID is required' 
      }, { status: 400 });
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
      return Response.json({ 
        error: `Invalid template name. Available: ${Object.keys(templateMap).join(', ')}` 
      }, { status: 400 });
    }

    // Find system template by name
    const systemTemplate = await templatesService.getSystemTemplate(mappedName);
    if (!systemTemplate) {
      return Response.json({ 
        error: `System template '${templateName}' not found` 
      }, { status: 404 });
    }

    // Apply the system template
    const result = await templatesService.applyTemplateToProject(
      systemTemplate.id,
      projectId,
      user.id,
      { teamId, orgId }
    );

    return Response.json({
      applied: result.applied,
      template: `${templateName} (${systemTemplate.name})`,
      settings: result.settings,
      message: `Project reset to ${templateName} methodology defaults`
    });

  } catch (error) {
    console.error('Template reset error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}