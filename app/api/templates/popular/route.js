import { templatesService } from '@/lib/services/templates';
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

/**
 * @tool get_popular_templates
 * @description Get most-used configuration templates by type for template discovery
 * @param {string} type - Template type (board_config, waterfall_config, etc.)
 * @param {number} [limit=10] - Maximum number of popular templates to return
 * @returns {Object[]} Array of popular templates sorted by usage_count descending
 * @context Help users discover proven workflow configurations based on community usage
 */

export async function GET(request) {
  const user = await getUserFromSession(request);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')) : 10;

    if (!type) {
      return Response.json({ error: 'Template type is required' }, { status: 400 });
    }

    const popularTemplates = await templatesService.getPopularTemplates(type, limit);

    return Response.json(popularTemplates);
  } catch (error) {
    console.error('Popular templates API error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}