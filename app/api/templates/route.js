import { templatesService } from '@/lib/services/templates';
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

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

export async function GET(request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const templates = await templatesService.getTemplates(session.user.id);
    return Response.json(templates);
  } catch (error) {
    console.error('Templates API error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { templateId, projectData } = await request.json();

    if (!templateId || !projectData) {
      return Response.json({
        error: 'Template ID and project data are required'
      }, { status: 400 });
    }

    const result = await templatesService.applyTemplate(session.user.id, templateId, projectData);

    return Response.json(result, { status: 201 });
  } catch (error) {
    console.error('Template application error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}