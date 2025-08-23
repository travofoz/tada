// Auto-generated AI Assistant Tools
// Generated from @tool JSDoc comments in API routes

export const generatedTools = [
  {
    name: 'getProjects',
    description: 'Get list of projects with filtering and sorting',
    parameters:     {
          "status": {
                "type": "string",
                "description": "Filter by status (active, completed, archived)  ",
                "required": false
          },
          "orderBy": {
                "type": "string",
                "description": "Sort by field (created_at, updated_at, name)",
                "required": false
          },
          "direction": {
                "type": "string",
                "description": "Sort direction (asc, desc)",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Max results to return",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/projects?${queryParams}`);
      if (!response.ok) throw new Error(`getProjects failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  }
];