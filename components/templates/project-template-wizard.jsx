"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Zap, 
  Code, 
  Palette, 
  Rocket, 
  Building, 
  Users, 
  BookOpen,
  ShoppingCart,
  Smartphone,
  Globe,
  Calendar,
  Settings,
  CheckCircle2,
  Clock,
  Star,
  ArrowRight,
  Sparkles
} from 'lucide-react';

const PROJECT_TEMPLATES = [
  {
    id: 'web-app',
    name: 'Web Application',
    description: 'Full-stack web application development with modern frameworks',
    icon: Globe,
    category: 'development',
    complexity: 'advanced',
    duration: '8-12 weeks',
    tasks: 24,
    features: ['Frontend Development', 'Backend API', 'Database Design', 'Authentication', 'Deployment'],
    tags: ['React', 'Node.js', 'Database', 'API'],
    phases: [
      { name: 'Planning & Requirements', tasks: 4, duration: '1 week' },
      { name: 'System Design', tasks: 3, duration: '1 week' },
      { name: 'Frontend Development', tasks: 8, duration: '3 weeks' },
      { name: 'Backend Development', tasks: 6, duration: '2-3 weeks' },
      { name: 'Integration & Testing', tasks: 3, duration: '1-2 weeks' }
    ]
  },
  {
    id: 'mobile-app',
    name: 'Mobile Application',
    description: 'Native or cross-platform mobile app development',
    icon: Smartphone,
    category: 'development',
    complexity: 'advanced',
    duration: '10-14 weeks',
    tasks: 28,
    features: ['iOS Development', 'Android Development', 'Push Notifications', 'App Store Deployment'],
    tags: ['React Native', 'iOS', 'Android', 'Mobile'],
    phases: [
      { name: 'Requirements & Design', tasks: 5, duration: '1-2 weeks' },
      { name: 'UI/UX Development', tasks: 8, duration: '3 weeks' },
      { name: 'Core Features', tasks: 10, duration: '4 weeks' },
      { name: 'Testing & Optimization', tasks: 3, duration: '2 weeks' },
      { name: 'App Store Submission', tasks: 2, duration: '1 week' }
    ]
  },
  {
    id: 'ecommerce',
    name: 'E-commerce Store',
    description: 'Complete online store with payment processing and inventory management',
    icon: ShoppingCart,
    category: 'business',
    complexity: 'advanced',
    duration: '6-10 weeks',
    tasks: 32,
    features: ['Product Catalog', 'Shopping Cart', 'Payment Gateway', 'Order Management', 'Admin Dashboard'],
    tags: ['E-commerce', 'Payments', 'Inventory', 'Admin'],
    phases: [
      { name: 'Store Setup', tasks: 6, duration: '1-2 weeks' },
      { name: 'Product Management', tasks: 8, duration: '2 weeks' },
      { name: 'Payment Integration', tasks: 6, duration: '2 weeks' },
      { name: 'Order Processing', tasks: 8, duration: '2 weeks' },
      { name: 'Testing & Launch', tasks: 4, duration: '1-2 weeks' }
    ]
  },
  {
    id: 'marketing-campaign',
    name: 'Marketing Campaign',
    description: 'Comprehensive marketing campaign planning and execution',
    icon: Rocket,
    category: 'marketing',
    complexity: 'intermediate',
    duration: '4-8 weeks',
    tasks: 18,
    features: ['Campaign Strategy', 'Content Creation', 'Social Media', 'Analytics', 'A/B Testing'],
    tags: ['Marketing', 'Content', 'Social Media', 'Analytics'],
    phases: [
      { name: 'Strategy Development', tasks: 4, duration: '1 week' },
      { name: 'Content Creation', tasks: 6, duration: '2 weeks' },
      { name: 'Campaign Launch', tasks: 4, duration: '1 week' },
      { name: 'Monitoring & Optimization', tasks: 4, duration: '2-4 weeks' }
    ]
  },
  {
    id: 'product-launch',
    name: 'Product Launch',
    description: 'End-to-end product launch with go-to-market strategy',
    icon: Star,
    category: 'product',
    complexity: 'advanced',
    duration: '8-12 weeks',
    tasks: 26,
    features: ['Market Research', 'Product Positioning', 'Launch Strategy', 'PR Campaign', 'Sales Enablement'],
    tags: ['Product', 'Launch', 'Marketing', 'Sales'],
    phases: [
      { name: 'Pre-launch Planning', tasks: 6, duration: '2 weeks' },
      { name: 'Marketing Preparation', tasks: 8, duration: '3 weeks' },
      { name: 'Launch Execution', tasks: 6, duration: '2 weeks' },
      { name: 'Post-launch Follow-up', tasks: 6, duration: '3-5 weeks' }
    ]
  },
  {
    id: 'team-onboarding',
    name: 'Team Onboarding',
    description: 'Comprehensive new team member onboarding process',
    icon: Users,
    category: 'hr',
    complexity: 'beginner',
    duration: '2-4 weeks',
    tasks: 12,
    features: ['Documentation Setup', 'Tool Access', 'Training Schedule', 'Mentoring', 'Progress Tracking'],
    tags: ['HR', 'Onboarding', 'Training', 'Documentation'],
    phases: [
      { name: 'Pre-boarding', tasks: 3, duration: '3-5 days' },
      { name: 'First Week', tasks: 4, duration: '1 week' },
      { name: 'Second Week', tasks: 3, duration: '1 week' },
      { name: 'Follow-up & Review', tasks: 2, duration: '1-2 weeks' }
    ]
  },
  {
    id: 'event-planning',
    name: 'Event Planning',
    description: 'Complete event planning and execution workflow',
    icon: Calendar,
    category: 'events',
    complexity: 'intermediate',
    duration: '6-10 weeks',
    tasks: 22,
    features: ['Venue Booking', 'Vendor Management', 'Registration', 'Marketing', 'Day-of Coordination'],
    tags: ['Events', 'Planning', 'Coordination', 'Marketing'],
    phases: [
      { name: 'Initial Planning', tasks: 5, duration: '1-2 weeks' },
      { name: 'Vendor & Venue Setup', tasks: 6, duration: '2 weeks' },
      { name: 'Marketing & Registration', tasks: 5, duration: '2-3 weeks' },
      { name: 'Final Preparations', tasks: 4, duration: '1 week' },
      { name: 'Event Execution', tasks: 2, duration: '1-3 days' }
    ]
  },
  {
    id: 'design-system',
    name: 'Design System',
    description: 'Create comprehensive design system and component library',
    icon: Palette,
    category: 'design',
    complexity: 'intermediate',
    duration: '6-8 weeks',
    tasks: 20,
    features: ['Style Guide', 'Component Library', 'Documentation', 'Design Tokens', 'Implementation'],
    tags: ['Design', 'UI/UX', 'Components', 'Documentation'],
    phases: [
      { name: 'Design Audit', tasks: 4, duration: '1 week' },
      { name: 'Style Guide Creation', tasks: 6, duration: '2 weeks' },
      { name: 'Component Development', tasks: 6, duration: '2-3 weeks' },
      { name: 'Documentation & Testing', tasks: 4, duration: '1-2 weeks' }
    ]
  }
];

const CATEGORIES = [
  { id: 'all', name: 'All Templates', icon: Settings },
  { id: 'development', name: 'Development', icon: Code },
  { id: 'design', name: 'Design', icon: Palette },
  { id: 'marketing', name: 'Marketing', icon: Rocket },
  { id: 'business', name: 'Business', icon: Building },
  { id: 'product', name: 'Product', icon: Star },
  { id: 'hr', name: 'Human Resources', icon: Users },
  { id: 'events', name: 'Events', icon: Calendar }
];

const COMPLEXITY_COLORS = {
  'beginner': 'bg-primary/10 text-primary border-primary',
  'intermediate': 'bg-accent/10 text-accent border-accent', 
  'advanced': 'bg-destructive/10 text-destructive border-destructive'
};

export function ProjectTemplateWizard({ onCreateProject }) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [customizations, setCustomizations] = useState({
    projectName: '',
    description: '',
    startDate: '',
    teamSize: '1-3',
    priority: 'medium',
    includePhases: true,
    includeDependencies: true,
    generateTasks: true
  });
  const [step, setStep] = useState('browse'); // browse, customize, create

  const filteredTemplates = selectedCategory === 'all' 
    ? PROJECT_TEMPLATES 
    : PROJECT_TEMPLATES.filter(t => t.category === selectedCategory);

  const handleTemplateSelect = (template) => {
    setSelectedTemplate(template);
    setCustomizations(prev => ({
      ...prev,
      projectName: template.name,
      description: template.description
    }));
    setStep('customize');
  };

  const createProjectFromTemplate = async () => {
    try {
      const response = await fetch('/api/projects/from-template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: selectedTemplate.id,
          customizations
        })
      });

      if (response.ok) {
        const project = await response.json();
        onCreateProject?.(project);
        setStep('browse');
        setSelectedTemplate(null);
      }
    } catch (error) {
      console.error('Failed to create project from template:', error);
    }
  };

  const getComplexityBadge = (complexity) => (
    <Badge variant="outline" className={COMPLEXITY_COLORS[complexity]}>
      {complexity}
    </Badge>
  );

  if (step === 'customize' && selectedTemplate) {
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => setStep('browse')}>
            ← Back to Templates
          </Button>
          <div>
            <h2 className="text-2xl font-bold">Customize Your Project</h2>
            <p className="text-muted-foreground">Customize the "{selectedTemplate.name}" template</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Project Details */}
          <Card>
            <CardHeader>
              <CardTitle>Project Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Project Name</label>
                <Input
                  value={customizations.projectName}
                  onChange={(e) => setCustomizations(prev => ({ ...prev, projectName: e.target.value }))}
                  placeholder="Enter project name"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium">Description</label>
                <Textarea
                  value={customizations.description}
                  onChange={(e) => setCustomizations(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Project description"
                  rows={3}
                />
              </div>
              
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium">Start Date</label>
                  <Input
                    type="date"
                    value={customizations.startDate}
                    onChange={(e) => setCustomizations(prev => ({ ...prev, startDate: e.target.value }))}
                  />
                </div>
                
                <div>
                  <label className="text-sm font-medium">Team Size</label>
                  <Select value={customizations.teamSize} onValueChange={(value) => 
                    setCustomizations(prev => ({ ...prev, teamSize: value }))
                  }>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Solo</SelectItem>
                      <SelectItem value="1-3">Small (1-3)</SelectItem>
                      <SelectItem value="4-8">Medium (4-8)</SelectItem>
                      <SelectItem value="8+">Large (8+)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Priority</label>
                <Select value={customizations.priority} onValueChange={(value) => 
                  setCustomizations(prev => ({ ...prev, priority: value }))
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Template Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {selectedTemplate.icon && <selectedTemplate.icon className="h-5 w-5" />}
                {selectedTemplate.name}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {getComplexityBadge(selectedTemplate.complexity)}
                <Badge variant="outline">{selectedTemplate.duration}</Badge>
                <Badge variant="outline">{selectedTemplate.tasks} tasks</Badge>
              </div>

              <div>
                <h4 className="font-medium mb-2">Project Phases</h4>
                <div className="space-y-2">
                  {selectedTemplate.phases.map((phase, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                      <div>
                        <p className="text-sm font-medium">{phase.name}</p>
                        <p className="text-xs text-muted-foreground">{phase.tasks} tasks</p>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {phase.duration}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-2">Features Included</h4>
                <div className="flex flex-wrap gap-1">
                  {selectedTemplate.features.map((feature, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {feature}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end gap-4">
          <Button variant="outline" onClick={() => setStep('browse')}>
            Cancel
          </Button>
          <Button onClick={createProjectFromTemplate} className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            Create Project
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold sm:text-3xl">Choose a Project Template</h2>
        <p className="text-muted-foreground">
          Get started quickly with professionally designed project templates
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2 justify-center">
        {CATEGORIES.map((category) => {
          const Icon = category.icon;
          return (
            <Button
              key={category.id}
              variant={selectedCategory === category.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(category.id)}
              className="flex items-center gap-2"
            >
              <Icon className="h-4 w-4" />
              {category.name}
            </Button>
          );
        })}
      </div>

      {/* Templates Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredTemplates.map((template) => {
          const Icon = template.icon;
          return (
            <Card key={template.id} className="cursor-pointer hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icon className="h-5 w-5" />
                  {template.name}
                </CardTitle>
                <div className="flex gap-2">
                  {getComplexityBadge(template.complexity)}
                  <Badge variant="outline">{template.category}</Badge>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {template.description}
                </p>
                
                <div className="grid grid-cols-2 gap-2 text-sm sm:gap-4">
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {template.duration}
                  </div>
                  <div className="flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    {template.tasks} tasks
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {template.tags.slice(0, 3).map((tag, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                  {template.tags.length > 3 && (
                    <Badge variant="secondary" className="text-xs">
                      +{template.tags.length - 3}
                    </Badge>
                  )}
                </div>

                <Button 
                  className="w-full flex items-center gap-2"
                  onClick={() => handleTemplateSelect(template)}
                >
                  Use Template
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredTemplates.length === 0 && (
        <div className="text-center py-12">
          <BookOpen className="h-8 w-8 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium">No templates found</h3>
          <p className="text-muted-foreground">Try selecting a different category</p>
        </div>
      )}
    </div>
  );
}