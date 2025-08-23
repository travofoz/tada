"use client";

import { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  CheckSquare, 
  FolderOpen, 
  Users,
  Calendar,
  Loader2 
} from 'lucide-react';
import Link from 'next/link';

const typeIcons = {
  task: CheckSquare,
  project: FolderOpen,
  team: Users
};

const statusColors = {
  pending: 'bg-gray-500',
  in_progress: 'bg-blue-500',
  completed: 'bg-green-500',
  active: 'bg-green-500',
  cancelled: 'bg-red-500'
};

const priorityColors = {
  low: 'bg-gray-500',
  medium: 'bg-blue-500',
  high: 'bg-orange-500',
  urgent: 'bg-red-500'
};

export function GlobalSearch({ className = "" }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ tasks: [], projects: [], teams: [] });
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [totalResults, setTotalResults] = useState(0);
  const searchRef = useRef();
  const resultsRef = useRef();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (resultsRef.current && !resultsRef.current.contains(event.target)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const searchTimeout = setTimeout(() => {
      if (query.trim() && query.length >= 2) {
        performSearch();
      } else {
        setResults({ tasks: [], projects: [], teams: [] });
        setTotalResults(0);
        setShowResults(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [query]);

  const performSearch = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}&limit=15`);
      if (response.ok) {
        const data = await response.json();
        setResults(data.results);
        setTotalResults(data.totalResults);
        setShowResults(true);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString();
  };

  const getResultUrl = (result) => {
    switch (result.result_type) {
      case 'task':
        return '/tasks';
      case 'project':
        return '/projects';
      case 'team':
        return '/teams';
      default:
        return '/dashboard';
    }
  };

  const renderResultGroup = (title, items, type) => {
    if (items.length === 0) return null;

    const Icon = typeIcons[type];

    return (
      <div>
        <div className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-muted-foreground border-b">
          <Icon className="w-3 h-3" />
          {title} ({items.length})
        </div>
        <div className="max-h-64 overflow-y-auto">
          {items.map(result => (
            <Link
              key={result.id}
              href={getResultUrl(result)}
              onClick={() => setShowResults(false)}
              className="block px-3 py-3 hover:bg-muted border-b border-muted transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-sm truncate">
                    {result.title}
                  </h4>
                  {result.description && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {result.description}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <Badge className={`${statusColors[result.status]} text-white text-xs`}>
                      {result.status}
                    </Badge>
                    {result.priority && (
                      <Badge className={`${priorityColors[result.priority]} text-white text-xs`}>
                        {result.priority}
                      </Badge>
                    )}
                    {result.due_date && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        {formatDate(result.due_date)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className={`relative ${className}`} ref={resultsRef}>
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
        <Input
          ref={searchRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks, projects, teams..."
          className="pl-10 pr-10"
          onFocus={() => query.trim() && setShowResults(true)}
        />
        {loading && (
          <Loader2 className="w-4 h-4 absolute right-3 top-3 animate-spin text-muted-foreground" />
        )}
      </div>

      {showResults && (query.trim().length >= 2) && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-background border rounded-md shadow-lg z-50 max-h-96 overflow-hidden">
          {totalResults === 0 && !loading && (
            <div className="p-4 text-center text-muted-foreground">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No results found for "{query}"</p>
            </div>
          )}

          {totalResults > 0 && (
            <div className="divide-y">
              {renderResultGroup('Tasks', results.tasks, 'task')}
              {renderResultGroup('Projects', results.projects, 'project')}
              {renderResultGroup('Teams', results.teams, 'team')}
            </div>
          )}

          {totalResults > 0 && (
            <div className="p-2 border-t bg-muted/50">
              <p className="text-xs text-muted-foreground text-center">
                {totalResults} result{totalResults !== 1 ? 's' : ''} found
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}