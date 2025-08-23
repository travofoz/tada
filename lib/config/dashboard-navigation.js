import { 
  Home, 
  CheckSquare, 
  Calendar, 
  Tag, 
  Settings, 
  User,
  Plus,
  Archive,
  Star,
  Shield,
  Users,
  FolderOpen,
  Webhook,
  Clipboard,
  Clock,
  BarChart3,
  Zap,
  Brain
} from "lucide-react"

export const dashboardNavigation = {
  main: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: Home,
      description: "Overview and stats"
    },
    {
      title: "Tasks",
      url: "/tasks",
      icon: CheckSquare,
      description: "Manage your todos"
    },
    {
      title: "Calendar", 
      url: "/dashboard/calendar",
      icon: Calendar,
      description: "Due dates and schedule"
    },
    {
      title: "Projects",
      url: "/projects", 
      icon: FolderOpen,
      description: "Manage your projects"
    },
    {
      title: "Teams",
      url: "/teams",
      icon: Users,
      description: "Team collaboration"
    },
    {
      title: "Time Tracking",
      url: "/time",
      icon: Clock,
      description: "Track time and productivity"
    },
    {
      title: "AI Estimation",
      url: "/ai/estimation",
      icon: Brain,
      description: "AI-powered project estimation"
    },
    {
      title: "Templates",
      url: "/templates",
      icon: Zap,
      description: "Project templates & quick-start"
    }
  ],
  secondary: [
    {
      title: "Clipboard",
      url: "/clipboard",
      icon: Clipboard,
      description: "Cloud clipboard & snippets"
    },
    {
      title: "Webhooks",
      url: "/webhooks",
      icon: Webhook,
      description: "Automation & integrations"
    },
    {
      title: "Archive",
      url: "/dashboard/archive",
      icon: Archive,
      description: "Completed tasks"
    }
  ],
  settings: [
    {
      title: "Settings",
      url: "/dashboard/settings",
      icon: Settings,
      description: "App preferences"
    },
    {
      title: "Profile",
      url: "/dashboard/profile", 
      icon: User,
      description: "Account settings"
    }
  ],
  admin: [
    {
      title: "Admin Panel",
      url: "/admin",
      icon: Shield,
      description: "User management",
      requiresAdmin: true
    }
  ]
}