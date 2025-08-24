import { templateService } from '@/lib/services/templates';
import { getUserFromSession } from '@/lib/auth/session';

/**
 * @tool get_popular_templates
 * @description Get most-used configuration templates by type for template discovery
 * @param {string} type - Template type (board_config, waterfall_config, etc.)
 * @param {number} [limit=10] - Maximum number of popular templates to return
 * @returns {Object[]} Array of popular templates sorted by usage_count descending
 * @context Help users discover proven workflow configurations based on community usage
 */

export default async function handler(req, res) {
  const user = await getUserFromSession(req, res);
  if (!user) return;

  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  try {
    const { type, limit } = req.query;

    if (!type) {
      return res.status(400).json({ error: 'Template type is required' });
    }

    const popularTemplates = await templateService.getPopularTemplates(
      type, 
      limit ? parseInt(limit) : 10
    );

    res.json(popularTemplates);
  } catch (error) {
    console.error('Popular templates API error:', error);
    res.status(500).json({ error: error.message });
  }
}