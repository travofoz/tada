import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { searchService } from '@/lib/services/search';

/**
 * @tool universalSearch
 * @description Search across tasks, projects, and teams
 * @param {string} q - Search query (required)
 * @param {string} [type] - Resource type to search ('tasks', 'projects', 'teams', or null for all)
 * @param {number} [limit] - Max results to return (default: 20)
 * @param {string} [teamId] - Team ID for team-scoped search
 * @param {string} [orgId] - Organization ID for org-scoped search
 * @param {boolean} [advanced] - Whether to use advanced search with filters
 * @param {string} [status] - Filter by status (for advanced search)
 * @param {string} [priority] - Filter by priority (for advanced search)
 * @param {string} [dateFrom] - Filter by date from (ISO string)
 * @param {string} [dateTo] - Filter by date to (ISO string)
 * @returns {Object} { query: string, totalResults: number, results: Object }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q')?.trim();
    const type = searchParams.get('type');
    const limit = parseInt(searchParams.get('limit')) || 20;
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');
    const advanced = searchParams.get('advanced') === 'true';

    if (!query) {
      return NextResponse.json({ error: 'Search query required' }, { status: 400 });
    }

    const options = { type, limit, teamId, orgId };
    let results;

    if (advanced) {
      // Advanced search with filters
      const filters = {
        status: searchParams.get('status'),
        priority: searchParams.get('priority'),
        dateFrom: searchParams.get('dateFrom'),
        dateTo: searchParams.get('dateTo')
      };
      
      results = await searchService.advancedSearch(session.user.id, query, filters, options);
    } else {
      // Regular universal search
      results = await searchService.universalSearch(session.user.id, query, options);
    }

    // Save to search history (async, don't wait)
    searchService.saveSearchHistory(session.user.id, query).catch(console.error);

    return NextResponse.json(results);

  } catch (error) {
    console.error('Search error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('Invalid search type')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}