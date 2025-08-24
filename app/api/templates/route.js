import { templateService } from '@/lib/services/templates';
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
  const user = await getUserFromSession(request);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const category = searchParams.get('category');
    const includeUsage = searchParams.get('includeUsage') === 'true';
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')) : undefined;
    
    if (!type) {
      return Response.json({ error: 'Template type is required' }, { status: 400 });
    }

    const templates = await templateService.getTemplatesByType(type, {
      category,
      includeUsage,
      limit
    });

    return Response.json(templates);
  } catch (error) {
    console.error('Templates API error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const user = await getUserFromSession(request);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { name, type, config_json, description, category } = await request.json();

    if (!name || !type || !config_json) {
      return Response.json({ 
        error: 'Template name, type, and config_json are required' 
      }, { status: 400 });
    }

    const newTemplate = await templateService.createTemplate({
      name,
      type,
      config_json,
      description,
      category
    }, user.id);

    return Response.json(newTemplate, { status: 201 });
  } catch (error) {
    console.error('Template creation error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}