import { templatesService } from '@/lib/services/templates';
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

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

export async function GET(request, { params }) {
  const user = await getUserFromSession(request);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = params;

  try {
    const template = await templatesService.getTemplate(id);
    
    if (!template) {
      return Response.json({ error: 'Template not found' }, { status: 404 });
    }

    return Response.json(template);
  } catch (error) {
    console.error('Template API error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const user = await getUserFromSession(request);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = params;

  try {
    const updates = await request.json();
    
    const updatedTemplate = await templatesService.updateTemplate(id, updates, user.id);
    return Response.json(updatedTemplate);
  } catch (error) {
    console.error('Template update error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const user = await getUserFromSession(request);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = params;

  try {
    const result = await templatesService.deleteTemplate(id, user.id);
    return Response.json(result);
  } catch (error) {
    console.error('Template delete error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  const user = await getUserFromSession(request);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = params;

  try {
    const { action, newName } = await request.json();
    
    if (action === 'clone') {
      const clonedTemplate = await templatesService.cloneTemplate(id, newName, user.id);
      return Response.json(clonedTemplate, { status: 201 });
    } else {
      return Response.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Template clone error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}