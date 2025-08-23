PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;
CREATE TABLE users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    , hourly_rate DECIMAL(10,2) DEFAULT 0.00, timezone TEXT DEFAULT 'UTC', preferences TEXT DEFAULT '{}');
INSERT INTO users VALUES('0198d60f-ed22-73be-8c01-5d57b25a32da','Admin User','admin@tada.monster','$2b$12$6heYTzOmpKSS6jU9.WttSuYZWBZq0C5RfH.Jlte2xhr9Lj4Dcpr.S','admin','2025-08-23 08:33:45','2025-08-23 08:33:45',0,'UTC','{}');
INSERT INTO users VALUES('0198d60f-ef39-7f30-bc91-fc1d663d7321','Regular User','user@tada.monster','$2b$12$YNQzMVKrIPHDZee80uoml.f6RJQD8ZwUV3Pgclp26upax8Afvko/e','user','2025-08-23 08:33:45','2025-08-23 08:33:45',0,'UTC','{}');
CREATE TABLE categories (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      color TEXT DEFAULT '#6b7280',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
INSERT INTO categories VALUES('0198d60f-ca12-7557-92f4-c8f2d5f0eba0','0198d598-8a8b-7c0b-a89f-a717e622acbe','Work','#3b82f6','2025-08-23 08:33:35');
INSERT INTO categories VALUES('0198d60f-ca12-7557-92f4-c8f3af6ea5fc','0198d598-8a8b-7c0b-a89f-a717e622acbe','Personal','#10b981','2025-08-23 08:33:35');
INSERT INTO categories VALUES('0198d60f-ca12-7557-92f4-c8f41cc73c53','0198d598-8a8b-7c0b-a89f-a717e622acbe','Urgent','#ef4444','2025-08-23 08:33:35');
INSERT INTO categories VALUES('0198d60f-ca12-7557-92f4-c8f537890c69','0198d598-8a8b-7c0b-a89f-a717e622acbe','Ideas','#8b5cf6','2025-08-23 08:33:35');
CREATE TABLE todos (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      parent_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      content TEXT, -- Rich JSON content
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
      priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      due_date DATETIME,
      completed_at DATETIME,
      position INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    , estimated_hours DECIMAL(10,2), hourly_rate DECIMAL(10,2), track_time BOOLEAN DEFAULT FALSE, tags TEXT DEFAULT '[]');
INSERT INTO todos VALUES('0198d610-af83-7a55-ad5c-4388265f0411','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Direct Test Task','Testing direct insert',NULL,'pending','medium',NULL,NULL,0,'2025-08-23 08:34:34','2025-08-23 08:34:34',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d610-af8e-75de-ad4d-a2bc90b46a99','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'TodoDB Test Task','Testing todoDb.create',NULL,'pending','medium',NULL,NULL,0,'2025-08-23 08:34:34','2025-08-23 08:34:34',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d610-b523-7c9f-b883-1892e74b67ae','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'MAKE DINNER','AI-estimated project with 7 subtasks. Total time: 5.3h',NULL,'pending','medium',NULL,NULL,0,'2025-08-23 08:34:35','2025-08-23 08:34:35',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d610-b5b1-7718-9b01-89750c29f0eb','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,'0198d610-b523-7c9f-b883-1892e74b67ae','Plan Menu','Decide on dishes, portion sizes, and dietary considerations for a 4‑person dinner.',NULL,'pending','high',NULL,NULL,0,'2025-08-23 08:34:36','2025-08-23 08:34:36',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d610-b638-7d31-ac94-e791229dc1ce','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,'0198d610-b523-7c9f-b883-1892e74b67ae','Grocery Shopping','Purchase all required ingredients and any needed kitchen supplies.',NULL,'pending','high',NULL,NULL,0,'2025-08-23 08:34:36','2025-08-23 08:34:36',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d610-b6d0-7998-b4cb-00b880c6bd00','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,'0198d610-b523-7c9f-b883-1892e74b67ae','Prep Ingredients','Wash, chop, marinate, and measure all ingredients before cooking.',NULL,'pending','medium',NULL,NULL,0,'2025-08-23 08:34:36','2025-08-23 08:34:36',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d610-b75d-7d9a-9b28-b75511786daa','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,'0198d610-b523-7c9f-b883-1892e74b67ae','Cook Main Dish','Prepare the primary protein or centerpiece of the dinner.',NULL,'pending','high',NULL,NULL,0,'2025-08-23 08:34:36','2025-08-23 08:34:36',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d610-b7d6-79b9-9df9-d3164eefd205','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,'0198d610-b523-7c9f-b883-1892e74b67ae','Cook Side Dish','Prepare complementary side(s) such as vegetables or starch.',NULL,'pending','medium',NULL,NULL,0,'2025-08-23 08:34:36','2025-08-23 08:34:36',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d610-b858-709d-a951-669a0726094b','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,'0198d610-b523-7c9f-b883-1892e74b67ae','Plate & Serve','Arrange food attractively on plates, garnish, and serve to guests.',NULL,'pending','high',NULL,NULL,0,'2025-08-23 08:34:36','2025-08-23 08:34:36',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d610-b8e5-7f46-a91e-471f0640fda2','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,'0198d610-b523-7c9f-b883-1892e74b67ae','Cleanup','Clear dishes, wash cookware, and tidy the kitchen.',NULL,'pending','low',NULL,NULL,0,'2025-08-23 08:34:36','2025-08-23 08:34:36',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d61e-7f74-735e-9ded-ccaadec927a4','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Define Preferences','Determine cuisine type, dietary restrictions, budget, and companions.',NULL,'pending','high',NULL,NULL,0,'2025-08-23 08:49:39','2025-08-23 08:49:39',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d61e-7fe2-77e6-a688-89d7b3950081','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Research Restaurants','Search for suitable restaurants, read reviews, compare menus and prices.',NULL,'pending','high',NULL,NULL,0,'2025-08-23 08:49:39','2025-08-23 08:49:39',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d61e-804c-7b29-93ef-6f35432cbbbb','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Make Reservation','Call or book online to secure a table for the desired time.',NULL,'pending','medium',NULL,NULL,0,'2025-08-23 08:49:39','2025-08-23 08:49:39',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d61e-80bc-77ea-b51b-7b495613cee7','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Arrange Transportation','Decide on driving, rideshare, public transit, and schedule departure.',NULL,'pending','medium',NULL,NULL,0,'2025-08-23 08:49:40','2025-08-23 08:49:40',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d61e-8123-7a54-80ee-770fa6098063','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Travel to Restaurant','Commute to the venue using the chosen transportation method.',NULL,'pending','high',NULL,NULL,0,'2025-08-23 08:49:40','2025-08-23 08:49:40',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d61e-8191-7e9f-80fc-9836ce3fffd6','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Enjoy Meal','Order food, dine, and socialize with companions.',NULL,'pending','high',NULL,NULL,0,'2025-08-23 08:49:40','2025-08-23 08:49:40',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d61e-820a-72ae-9014-1e35a6f80fc4','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Post‑Meal Review','Rate the experience, note any feedback, and possibly share on social media.',NULL,'pending','low',NULL,NULL,0,'2025-08-23 08:49:40','2025-08-23 08:49:40',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d627-6e8a-7e2c-8c1a-35da9225c6d5','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Select Book','Research and choose a book that aligns with the learning goal.',NULL,'pending','high',NULL,NULL,0,'2025-08-23 08:59:25','2025-08-23 08:59:25',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d627-6f09-7d42-877d-e2cb2e3093d1','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Create Reading Schedule','Break the book into daily reading blocks and allocate time.',NULL,'pending','medium',NULL,NULL,0,'2025-08-23 08:59:25','2025-08-23 08:59:25',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d627-6f84-7306-a6ee-c3cf361da38a','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Read Book','Read the entire book according to the schedule.',NULL,'pending','high',NULL,NULL,0,'2025-08-23 08:59:25','2025-08-23 08:59:25',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d627-7005-7052-b495-71bbe6980db0','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Take Notes & Summarize','Write chapter‑wise notes and a final summary of key concepts.',NULL,'pending','medium',NULL,NULL,0,'2025-08-23 08:59:25','2025-08-23 08:59:25',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d627-707c-70c0-a3da-1dab886f5e52','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Self‑Assessment Quiz','Answer a set of questions to test understanding of the material.',NULL,'pending','medium',NULL,NULL,0,'2025-08-23 08:59:25','2025-08-23 08:59:25',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d627-70e9-76f2-bf54-6e5914fca4e5','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Discuss Insights / Apply Knowledge','Share key takeaways with peers or apply concepts in a practical context.',NULL,'pending','low',NULL,NULL,0,'2025-08-23 08:59:25','2025-08-23 08:59:25',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d62a-6ef4-77ae-8a9e-8424ed4e2158','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'Define Objectives','Clarify the purpose of the walk (e.g., fitness, leisure, exploration) and set measurable goals.',NULL,'completed','high',NULL,'2025-08-20 10:00:00',0,'2025-08-23 09:02:41','2025-08-23 09:02:41',8,NULL,0,'[]');
INSERT INTO todos VALUES('0198d62a-6f64-792b-ab9f-2a38a45ab805','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'Plan Route','Select a safe, enjoyable route, check distance, elevation, and points of interest.',NULL,'in_progress','high',NULL,NULL,0,'2025-08-23 09:02:42','2025-08-23 09:02:42',6,NULL,0,'[]');
INSERT INTO todos VALUES('0198d62a-6fdb-7e20-83d6-52fadb147f12','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'Gather Gear','Prepare appropriate clothing, shoes, water, and any accessories needed for the walk.',NULL,'pending','medium',NULL,NULL,0,'2025-08-23 09:02:42','2025-08-23 09:02:42',4,NULL,0,'[]');
INSERT INTO todos VALUES('0198d62a-7054-7741-9b41-79003cb640dc','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'Execute Walk','Carry out the walk according to the planned route and objectives.',NULL,'completed','high',NULL,'2025-08-21 14:30:00',0,'2025-08-23 09:02:42','2025-08-23 09:02:42',12,NULL,0,'[]');
INSERT INTO todos VALUES('0198d62a-70d4-7b93-9171-f9b975862d20','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'Post-Walk Review','Record observations, assess goal achievement, and note improvements for future walks.',NULL,'pending','low',NULL,NULL,0,'2025-08-23 09:02:42','2025-08-23 09:02:42',3,NULL,0,'[]');
INSERT INTO todos VALUES('0198d829-1c90-7f8b-adb7-ee860e4f82fa','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Fix authentication bug in dashboard','Users are unable to authenticate properly after the recent security update. Need to investigate session handling.',NULL,'in_progress','high',NULL,NULL,0,'2025-08-23 18:20:29','2025-08-23 18:20:29',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d829-709b-7e7a-b6ce-5c166c8e0b8e','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d829-308a-7de4-a969-55a7415209e4',NULL,NULL,'Implement user authentication API','Create JWT-based authentication endpoints for user login/signup',NULL,'pending','high','2025-08-30T00:00:00.000Z',NULL,0,'2025-08-23 18:20:51','2025-08-23 18:20:51',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d829-7182-7bbc-83cf-b1c0522fbf81','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d829-308a-7de4-a969-55a7415209e4',NULL,NULL,'Set up product database schema','Design and implement product, category, and inventory tables',NULL,'completed','medium',NULL,NULL,0,'2025-08-23 18:20:51','2025-08-23 18:20:51',NULL,NULL,0,'[]');
INSERT INTO todos VALUES('0198d829-7268-791c-bf14-f6da13b8529b','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,NULL,'Review code quality standards','Establish linting rules and code review process for the team',NULL,'pending','low',NULL,NULL,0,'2025-08-23 18:20:51','2025-08-23 18:20:51',NULL,NULL,0,'[]');
CREATE TABLE todo_dependencies (
      id TEXT PRIMARY KEY,
      todo_id TEXT NOT NULL REFERENCES todos(id) ON DELETE CASCADE,
      depends_on_id TEXT NOT NULL REFERENCES todos(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(todo_id, depends_on_id)
    );
CREATE TABLE time_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      description TEXT,
      start_time DATETIME NOT NULL,
      end_time DATETIME,
      duration INTEGER, -- in seconds, calculated
      hourly_rate DECIMAL(10,2),
      billable BOOLEAN DEFAULT TRUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE running_timers (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      description TEXT,
      start_time DATETIME NOT NULL,
      hourly_rate DECIMAL(10,2),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id) -- one timer per user
    );
CREATE TABLE files (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      uploaded_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    , team_id TEXT REFERENCES teams(id) ON DELETE CASCADE);
CREATE TABLE teams (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      slug TEXT UNIQUE NOT NULL, -- URL-friendly identifier
      avatar_url TEXT,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      settings TEXT DEFAULT '{}', -- JSON settings
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
INSERT INTO teams VALUES('0198d607-3c0b-7381-a032-8e8f08c3cd1e','Engineering Team','Core development and technical discussions','engineering',NULL,'0198d598-8a8b-7c0b-a89f-a717e622acbe','{}','2025-08-23 08:24:15','2025-08-23 08:24:15');
INSERT INTO teams VALUES('0198d607-3c0d-7fb0-8d35-85b698182fe0','Marketing Squad','Brand, content, and growth initiatives','marketing',NULL,'0198d598-8a8b-7c0b-a89f-a717e622acbe','{}','2025-08-23 08:24:15','2025-08-23 08:24:15');
INSERT INTO teams VALUES('0198d607-3c0d-7fb0-8d35-85b774728df6','Design Studio','UI/UX design and creative projects','design',NULL,'0198d598-8a8b-7c0b-a89f-a717e622acbe','{}','2025-08-23 08:24:15','2025-08-23 08:24:15');
CREATE TABLE team_memberships (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
      permissions TEXT DEFAULT '[]', -- JSON array of specific permissions
      invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      invited_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      joined_at DATETIME,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'inactive')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(team_id, user_id)
    );
CREATE TABLE team_invitations (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      permissions TEXT DEFAULT '[]',
      invited_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE, -- invitation token
      expires_at DATETIME NOT NULL,
      accepted_at DATETIME,
      rejected_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(team_id, email)
    );
CREATE TABLE IF NOT EXISTS "projects" (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      parent_id TEXT REFERENCES projects(id) ON DELETE CASCADE, -- sub-projects
      name TEXT NOT NULL,
      description TEXT,
      slug TEXT, -- URL-friendly identifier (unique within team/user)
      color TEXT DEFAULT '#3b82f6',
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived', 'cancelled')),
      priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      due_date DATETIME,
      completed_at DATETIME,
      settings TEXT DEFAULT '{}', -- JSON settings
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
INSERT INTO projects VALUES('0198d61e-7ba2-7e91-a383-7873192ddaae','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,'Go Out to Eat','AI-estimated project with 7 tasks. Total time: 4.1h',NULL,'#3b82f6','active','medium',NULL,NULL,'{}','2025-08-23 08:49:38','2025-08-23 08:49:38');
INSERT INTO projects VALUES('0198d627-6a3a-7803-8b6f-20743e05497d','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,'Read a Book','AI-estimated project with 6 tasks. Total time: 15h',NULL,'#3b82f6','active','medium',NULL,NULL,'{}','2025-08-23 08:59:24','2025-08-23 08:59:24');
INSERT INTO projects VALUES('0198d62a-6e1a-7644-98eb-5876c639f5dd','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,'Take a Walk','AI-estimated project with 5 tasks. Total time: 1.5h',NULL,'#3b82f6','active','medium',NULL,NULL,'{}','2025-08-23 09:02:41','2025-08-23 09:02:41');
INSERT INTO projects VALUES('0198d829-308a-7de4-a969-55a7415209e4','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,NULL,'E-commerce Platform','Full-stack e-commerce solution with React and Node.js',NULL,'#3b82f6','active','high',NULL,NULL,'{}','2025-08-23 18:20:34','2025-08-23 18:20:34');
CREATE TABLE lists (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      parent_id TEXT REFERENCES lists(id) ON DELETE CASCADE, -- sub-lists
      name TEXT NOT NULL,
      description TEXT,
      color TEXT DEFAULT '#6b7280',
      position INTEGER DEFAULT 0,
      settings TEXT DEFAULT '{}', -- JSON settings
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
INSERT INTO lists VALUES('0198d61e-7da8-7fd5-9947-c233fa3359ee','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,'0198d61e-7ba2-7e91-a383-7873192ddaae',NULL,'Go Out to Eat Tasks','Tasks for Go Out to Eat project','#6b7280',0,'{}','2025-08-23 08:49:39','2025-08-23 08:49:39');
INSERT INTO lists VALUES('0198d627-6c56-71c2-8ef3-a60639fa04cc','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,'0198d627-6a3a-7803-8b6f-20743e05497d',NULL,'Read a Book Tasks','Tasks for Read a Book project','#6b7280',0,'{}','2025-08-23 08:59:24','2025-08-23 08:59:24');
INSERT INTO lists VALUES('0198d62a-6e85-75cf-873d-e377d36d3096','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,'0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,'Take a Walk Tasks','Tasks for Take a Walk project','#6b7280',0,'{}','2025-08-23 09:02:41','2025-08-23 09:02:41');
INSERT INTO lists VALUES('0198d829-4707-7b01-851f-c508f19747e0','0198d60f-ed22-73be-8c01-5d57b25a32da',NULL,'0198d829-308a-7de4-a969-55a7415209e4',NULL,'Backend Development','API and database tasks','#6b7280',0,'{}','2025-08-23 18:20:40','2025-08-23 18:20:40');
CREATE TABLE resource_permissions (
      id TEXT PRIMARY KEY,
      resource_type TEXT NOT NULL CHECK (resource_type IN ('project', 'list', 'todo', 'file')),
      resource_id TEXT NOT NULL,
      grantee_type TEXT NOT NULL CHECK (grantee_type IN ('user', 'team', 'role')),
      grantee_id TEXT NOT NULL, -- user_id, team_id, or role name
      permission_type TEXT NOT NULL CHECK (permission_type IN ('read', 'write', 'delete', 'admin', 'share')),
      granted_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      granted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME,
      UNIQUE(resource_type, resource_id, grantee_type, grantee_id, permission_type)
    );
CREATE TABLE activities (
      id TEXT PRIMARY KEY,
      actor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action_type TEXT NOT NULL, -- 'created', 'updated', 'deleted', 'completed', etc.
      resource_type TEXT NOT NULL CHECK (resource_type IN ('project', 'list', 'todo', 'file', 'team', 'timer')),
      resource_id TEXT NOT NULL,
      target_type TEXT CHECK (target_type IN ('project', 'list', 'todo', 'file', 'team', 'user')),
      target_id TEXT,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      metadata TEXT DEFAULT '{}', -- JSON metadata about the action
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
INSERT INTO activities VALUES('0198d610-b527-7aae-80f5-5e3bc9b63518','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d610-b523-7c9f-b883-1892e74b67ae',NULL,NULL,NULL,'{"title":"MAKE DINNER","status":"pending","priority":"medium"}','2025-08-23 08:34:35');
INSERT INTO activities VALUES('0198d610-b5b2-7b8a-8679-0745e9265315','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d610-b5b1-7718-9b01-89750c29f0eb',NULL,NULL,NULL,'{"title":"Plan Menu","status":"pending","priority":"high"}','2025-08-23 08:34:36');
INSERT INTO activities VALUES('0198d610-b639-7bff-82b0-568e0fcf21f5','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d610-b638-7d31-ac94-e791229dc1ce',NULL,NULL,NULL,'{"title":"Grocery Shopping","status":"pending","priority":"high"}','2025-08-23 08:34:36');
INSERT INTO activities VALUES('0198d610-b6d1-7141-aa7c-6903f434508f','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d610-b6d0-7998-b4cb-00b880c6bd00',NULL,NULL,NULL,'{"title":"Prep Ingredients","status":"pending","priority":"medium"}','2025-08-23 08:34:36');
INSERT INTO activities VALUES('0198d610-b75e-7497-ad61-d34b7ae401f0','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d610-b75d-7d9a-9b28-b75511786daa',NULL,NULL,NULL,'{"title":"Cook Main Dish","status":"pending","priority":"high"}','2025-08-23 08:34:36');
INSERT INTO activities VALUES('0198d610-b7d7-7194-b914-69082be5c893','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d610-b7d6-79b9-9df9-d3164eefd205',NULL,NULL,NULL,'{"title":"Cook Side Dish","status":"pending","priority":"medium"}','2025-08-23 08:34:36');
INSERT INTO activities VALUES('0198d610-b858-709d-a951-669baaa4d176','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d610-b858-709d-a951-669a0726094b',NULL,NULL,NULL,'{"title":"Plate & Serve","status":"pending","priority":"high"}','2025-08-23 08:34:36');
INSERT INTO activities VALUES('0198d610-b8e6-7864-8e4f-ae8d4e936b15','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d610-b8e5-7f46-a91e-471f0640fda2',NULL,NULL,NULL,'{"title":"Cleanup","status":"pending","priority":"low"}','2025-08-23 08:34:36');
INSERT INTO activities VALUES('0198d61e-7ba6-7627-a55f-5aa554d56565','0198d60f-ed22-73be-8c01-5d57b25a32da','created','project','0198d61e-7ba2-7e91-a383-7873192ddaae',NULL,NULL,NULL,'{"name":"Go Out to Eat","status":"active","priority":"medium"}','2025-08-23 08:49:38');
INSERT INTO activities VALUES('0198d61e-7f75-7e0b-9422-255ccf861770','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d61e-7f74-735e-9ded-ccaadec927a4',NULL,NULL,NULL,'{"title":"Define Preferences","status":"pending","priority":"high"}','2025-08-23 08:49:39');
INSERT INTO activities VALUES('0198d61e-7fe3-7db1-bdeb-314bb53ae0fc','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d61e-7fe2-77e6-a688-89d7b3950081',NULL,NULL,NULL,'{"title":"Research Restaurants","status":"pending","priority":"high"}','2025-08-23 08:49:39');
INSERT INTO activities VALUES('0198d61e-804d-7219-b62b-75679a90cdc4','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d61e-804c-7b29-93ef-6f35432cbbbb',NULL,NULL,NULL,'{"title":"Make Reservation","status":"pending","priority":"medium"}','2025-08-23 08:49:39');
INSERT INTO activities VALUES('0198d61e-80bc-77ea-b51b-7b4aa2055204','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d61e-80bc-77ea-b51b-7b495613cee7',NULL,NULL,NULL,'{"title":"Arrange Transportation","status":"pending","priority":"medium"}','2025-08-23 08:49:40');
INSERT INTO activities VALUES('0198d61e-8123-7a54-80ee-771026227514','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d61e-8123-7a54-80ee-770fa6098063',NULL,NULL,NULL,'{"title":"Travel to Restaurant","status":"pending","priority":"high"}','2025-08-23 08:49:40');
INSERT INTO activities VALUES('0198d61e-8191-7e9f-80fc-983774876209','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d61e-8191-7e9f-80fc-9836ce3fffd6',NULL,NULL,NULL,'{"title":"Enjoy Meal","status":"pending","priority":"high"}','2025-08-23 08:49:40');
INSERT INTO activities VALUES('0198d61e-820a-72ae-9014-1e36c3733a97','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d61e-820a-72ae-9014-1e35a6f80fc4',NULL,NULL,NULL,'{"title":"Post‑Meal Review","status":"pending","priority":"low"}','2025-08-23 08:49:40');
INSERT INTO activities VALUES('0198d627-6a42-7488-a771-afab094fc3a7','0198d60f-ed22-73be-8c01-5d57b25a32da','created','project','0198d627-6a3a-7803-8b6f-20743e05497d',NULL,NULL,NULL,'{"name":"Read a Book","status":"active","priority":"medium"}','2025-08-23 08:59:24');
INSERT INTO activities VALUES('0198d627-6e8b-7d77-9d70-e52af02304b8','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d627-6e8a-7e2c-8c1a-35da9225c6d5',NULL,NULL,NULL,'{"title":"Select Book","status":"pending","priority":"high"}','2025-08-23 08:59:25');
INSERT INTO activities VALUES('0198d627-6f09-7d42-877d-e2cc83ef76b1','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d627-6f09-7d42-877d-e2cb2e3093d1',NULL,NULL,NULL,'{"title":"Create Reading Schedule","status":"pending","priority":"medium"}','2025-08-23 08:59:25');
INSERT INTO activities VALUES('0198d627-6f85-78c8-9314-f2411e1824a9','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d627-6f84-7306-a6ee-c3cf361da38a',NULL,NULL,NULL,'{"title":"Read Book","status":"pending","priority":"high"}','2025-08-23 08:59:25');
INSERT INTO activities VALUES('0198d627-7006-7bcc-99c0-af6db0e3f616','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d627-7005-7052-b495-71bbe6980db0',NULL,NULL,NULL,'{"title":"Take Notes & Summarize","status":"pending","priority":"medium"}','2025-08-23 08:59:25');
INSERT INTO activities VALUES('0198d627-707c-70c0-a3da-1dace1244d1b','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d627-707c-70c0-a3da-1dab886f5e52',NULL,NULL,NULL,'{"title":"Self‑Assessment Quiz","status":"pending","priority":"medium"}','2025-08-23 08:59:25');
INSERT INTO activities VALUES('0198d627-70e9-76f2-bf54-6e5aa3e72e49','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d627-70e9-76f2-bf54-6e5914fca4e5',NULL,NULL,NULL,'{"title":"Discuss Insights / Apply Knowledge","status":"pending","priority":"low"}','2025-08-23 08:59:25');
INSERT INTO activities VALUES('0198d62a-6e1c-700a-85f6-f777ddbfd025','0198d60f-ed22-73be-8c01-5d57b25a32da','created','project','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,NULL,'{"name":"Take a Walk","status":"active","priority":"medium"}','2025-08-23 09:02:41');
INSERT INTO activities VALUES('0198d62a-6ef5-701d-bd05-5f46ca3885e6','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d62a-6ef4-77ae-8a9e-8424ed4e2158',NULL,NULL,NULL,'{"title":"Define Objectives","status":"pending","priority":"high"}','2025-08-23 09:02:41');
INSERT INTO activities VALUES('0198d62a-6f65-79f5-a6a3-6dada1d82d6f','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d62a-6f64-792b-ab9f-2a38a45ab805',NULL,NULL,NULL,'{"title":"Plan Route","status":"pending","priority":"high"}','2025-08-23 09:02:42');
INSERT INTO activities VALUES('0198d62a-6fdc-770b-8e86-0ec2e53620bd','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d62a-6fdb-7e20-83d6-52fadb147f12',NULL,NULL,NULL,'{"title":"Gather Gear","status":"pending","priority":"medium"}','2025-08-23 09:02:42');
INSERT INTO activities VALUES('0198d62a-7054-7741-9b41-7901ab8f159b','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d62a-7054-7741-9b41-79003cb640dc',NULL,NULL,NULL,'{"title":"Execute Walk","status":"pending","priority":"high"}','2025-08-23 09:02:42');
INSERT INTO activities VALUES('0198d62a-70d5-717e-a217-579e398e6d7c','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d62a-70d4-7b93-9171-f9b975862d20',NULL,NULL,NULL,'{"title":"Post-Walk Review","status":"pending","priority":"low"}','2025-08-23 09:02:42');
INSERT INTO activities VALUES('0198d829-1c91-742b-a6e7-66223c34e303','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d829-1c90-7f8b-adb7-ee860e4f82fa',NULL,NULL,NULL,'{"title":"Fix authentication bug in dashboard","status":"in_progress","priority":"high"}','2025-08-23 18:20:29');
INSERT INTO activities VALUES('0198d829-308f-70a4-88de-d8a9be781629','0198d60f-ed22-73be-8c01-5d57b25a32da','created','project','0198d829-308a-7de4-a969-55a7415209e4',NULL,NULL,NULL,'{"name":"E-commerce Platform","status":"active","priority":"high"}','2025-08-23 18:20:34');
INSERT INTO activities VALUES('0198d829-709c-7e6a-9065-352d82cfb484','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d829-709b-7e7a-b6ce-5c166c8e0b8e',NULL,NULL,NULL,'{"title":"Implement user authentication API","status":"pending","priority":"high"}','2025-08-23 18:20:51');
INSERT INTO activities VALUES('0198d829-7182-7bbc-83cf-b1c1bd405857','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d829-7182-7bbc-83cf-b1c0522fbf81',NULL,NULL,NULL,'{"title":"Set up product database schema","status":"completed","priority":"medium"}','2025-08-23 18:20:51');
INSERT INTO activities VALUES('0198d829-7269-7cd1-8ded-edea3f4a7ae5','0198d60f-ed22-73be-8c01-5d57b25a32da','created','todo','0198d829-7268-791c-bf14-f6da13b8529b',NULL,NULL,NULL,'{"title":"Review code quality standards","status":"pending","priority":"low"}','2025-08-23 18:20:51');
CREATE TABLE notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_id TEXT REFERENCES activities(id) ON DELETE CASCADE,
      type TEXT NOT NULL, -- 'mention', 'assignment', 'due_date', 'team_invite', etc.
      title TEXT NOT NULL,
      message TEXT,
      read_at DATETIME,
      action_url TEXT, -- deep link to relevant resource
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE channels (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      type TEXT NOT NULL DEFAULT 'text' CHECK (type IN ('text', 'voice', 'announcement', 'private')),
      created_by TEXT NOT NULL REFERENCES users(id) ON DELETE SET NULL,
      position INTEGER DEFAULT 0,
      archived BOOLEAN DEFAULT FALSE,
      settings TEXT DEFAULT '{}', -- JSON settings for permissions, etc.
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(team_id, name)
    );
INSERT INTO channels VALUES('0198d607-3c15-73eb-867a-7e67a964818a','0198d607-3c0b-7381-a032-8e8f08c3cd1e','general','General team discussions','text','0198d598-8a8b-7c0b-a89f-a717e622acbe',0,0,'{}','2025-08-23 08:24:15','2025-08-23 08:24:15');
INSERT INTO channels VALUES('0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d607-3c0b-7381-a032-8e8f08c3cd1e','code-reviews','Code review discussions and feedback','text','0198d598-8a8b-7c0b-a89f-a717e622acbe',0,0,'{}','2025-08-23 08:24:15','2025-08-23 08:24:15');
INSERT INTO channels VALUES('0198d607-3c15-73eb-867a-7e69beeb0674','0198d607-3c0b-7381-a032-8e8f08c3cd1e','announcements','Important team announcements','announcement','0198d598-8a8b-7c0b-a89f-a717e622acbe',0,0,'{}','2025-08-23 08:24:15','2025-08-23 08:24:15');
INSERT INTO channels VALUES('0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d607-3c0d-7fb0-8d35-85b698182fe0','general','Marketing team discussions','text','0198d598-8a8b-7c0b-a89f-a717e622acbe',0,0,'{}','2025-08-23 08:24:15','2025-08-23 08:24:15');
INSERT INTO channels VALUES('0198d607-3c15-73eb-867a-7e6b55b21efb','0198d607-3c0d-7fb0-8d35-85b698182fe0','campaigns','Campaign planning and execution','text','0198d598-8a8b-7c0b-a89f-a717e622acbe',0,0,'{}','2025-08-23 08:24:15','2025-08-23 08:24:15');
INSERT INTO channels VALUES('0198d607-3c15-73eb-867a-7e6cf499c46f','0198d607-3c0d-7fb0-8d35-85b774728df6','general','Design discussions and feedback','text','0198d598-8a8b-7c0b-a89f-a717e622acbe',0,0,'{}','2025-08-23 08:24:15','2025-08-23 08:24:15');
INSERT INTO channels VALUES('0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d607-3c0d-7fb0-8d35-85b774728df6','inspiration','Design inspiration and references','text','0198d598-8a8b-7c0b-a89f-a717e622acbe',0,0,'{}','2025-08-23 08:24:15','2025-08-23 08:24:15');
CREATE TABLE messages (
      id TEXT PRIMARY KEY,
      channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'file', 'image', 'system', 'reaction')),
      parent_id TEXT REFERENCES messages(id) ON DELETE CASCADE, -- for threads
      edited_at DATETIME,
      deleted_at DATETIME,
      metadata TEXT DEFAULT '{}', -- JSON for file info, reactions, etc.
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
INSERT INTO messages VALUES('0198d607-3c18-79f4-a66f-b21b405beccb','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','The API integration is working perfectly now','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c18-79f4-a66f-b21c03eae96e','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','Can someone review my PR when you get a chance?','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c19-7808-82cf-29aa5b280bf7','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','Anyone free for a quick brainstorming session?','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c1a-7246-ba34-8aeec8dfe698','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','Coffee break anyone? ☕','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c1b-72b8-b4d7-a85e359b880f','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','Let''s ship this feature by Friday 🚀','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c1b-72b8-b4d7-a860815198ef','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','New design system components are ready for review','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c1c-7899-9bad-cd65639147e4','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','New design system components are ready for review','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c1d-75da-86aa-c0734fd0ec28','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','I love the new design mockups! 🎨','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c1d-75da-86aa-c0754599f9ee','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','New design system components are ready for review','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c1e-707a-ad39-4132c381c1a3','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','The client feedback was very positive!','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c1e-707a-ad39-413469ee148a','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Can someone review my PR when you get a chance?','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c1f-7e42-96bc-846e38b5a085','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Let''s ship this feature by Friday 🚀','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c1f-7e42-96bc-846f3c21b729','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Just pushed the latest changes to the main branch','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c20-760d-9f0b-bc4908271381','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Let''s ship this feature by Friday 🚀','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c20-760d-9f0b-bc4a767d65d0','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','The API integration is working perfectly now','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c21-7973-a656-9bef78e78f34','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Anyone free for a quick brainstorming session?','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c21-7973-a656-9bf0ad57498c','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Performance improvements deployed successfully','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c22-7edb-a5f7-d31700a67713','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Hey everyone! 👋 Welcome to the team channel','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c22-7edb-a5f7-d3190f96eaad','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','I love the new design mockups! 🎨','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c23-7daa-8cd6-e559a399b1a6','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','Found a bug in the payment processing, investigating now','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c23-7daa-8cd6-e55a9d67fa58','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','The client feedback was very positive!','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c23-7daa-8cd6-e55c3e872e8b','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','I love the new design mockups! 🎨','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c24-74ab-872e-807f564a30fb','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','Can someone review my PR when you get a chance?','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c24-74ab-872e-80808b56f40e','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','Coffee break anyone? ☕','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c24-74ab-872e-8081a6a438b8','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','I love the new design mockups! 🎨','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c24-74ab-872e-80820befa3e4','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','Hey everyone! 👋 Welcome to the team channel','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c25-79ad-ada3-0e557094897d','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','The client feedback was very positive!','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c26-7eea-a069-63a5d98ad40f','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','Meeting at 3 PM today to discuss the project roadmap','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c27-7550-a0ff-bd13bb365485','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Just pushed the latest changes to the main branch','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c27-7550-a0ff-bd151dcda0eb','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Anyone free for a quick brainstorming session?','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c27-7550-a0ff-bd17ca5b34bf','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Meeting at 3 PM today to discuss the project roadmap','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c28-72cf-926c-3cfbf28777bc','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Can someone review my PR when you get a chance?','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c28-72cf-926c-3cfd475c5dc2','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Hey everyone! 👋 Welcome to the team channel','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d607-3c29-7232-9823-3095f1f207a6','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Hey everyone! 👋 Welcome to the team channel','text',NULL,NULL,NULL,'{}','2025-08-23 08:24:15');
INSERT INTO messages VALUES('0198d608-bad1-74b3-86e1-a80b70f8d64b','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','Great work on the user interface improvements!','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bad3-78ba-b2be-0828c0ca5ed4','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','Anyone free for a quick brainstorming session?','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bad4-7ef8-a1e3-63b6a6d3db4a','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','Anyone free for a quick brainstorming session?','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bad5-7d86-b4d5-f9d75c6101d3','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','I love the new design mockups! 🎨','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bad6-7d49-b059-751817e2b409','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','The client feedback was very positive!','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bad7-71c3-a7a3-dcf5dc4bb73a','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','The API integration is working perfectly now','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bad7-71c3-a7a3-dcf6bf35515d','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','The client feedback was very positive!','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bad8-7c48-b784-6ea16a44763c','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','New design system components are ready for review','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bad8-7c48-b784-6ea268aa6a00','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','Coffee break anyone? ☕','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bad9-7f8a-a23e-61d90f7db3f7','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','Found a bug in the payment processing, investigating now','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bad9-7f8a-a23e-61dac7f2bca8','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Just pushed the latest changes to the main branch','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bada-75ab-8b5f-a9b385340abb','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Meeting at 3 PM today to discuss the project roadmap','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-badd-70c8-ba5a-9404bebf059f','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','New design system components are ready for review','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-badd-70c8-ba5a-9405d751ee7d','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Found a bug in the payment processing, investigating now','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-badd-70c8-ba5a-94061110648d','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Found a bug in the payment processing, investigating now','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-badf-7e26-ad51-e6be1ac8bfa3','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Anyone free for a quick brainstorming session?','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-badf-7e26-ad51-e6bfdfe39844','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Hey everyone! 👋 Welcome to the team channel','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-badf-7e26-ad51-e6c0f78328d4','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','I love the new design mockups! 🎨','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae0-7ab1-b4d2-5f3c4a650037','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Great work on the user interface improvements!','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae1-7514-a99a-362e8b8d55a0','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Meeting at 3 PM today to discuss the project roadmap','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae1-7514-a99a-362f846b8b5c','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Let''s ship this feature by Friday 🚀','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae2-7d4d-a239-0106866c00c1','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','The API integration is working perfectly now','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae2-7d4d-a239-010745c949f3','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','The API integration is working perfectly now','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae3-7c94-9f3f-44aa0f95537a','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','The API integration is working perfectly now','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae3-7c94-9f3f-44abfd454ed0','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Anyone free for a quick brainstorming session?','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae4-7e12-a762-cb4ba5fa15eb','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Meeting at 3 PM today to discuss the project roadmap','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae4-7e12-a762-cb4cf020e1e1','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','The API integration is working perfectly now','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae5-78d5-9811-61fc76d6cdf6','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','Hey everyone! 👋 Welcome to the team channel','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae6-7ab1-9e19-e1a7791c823d','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','Can someone review my PR when you get a chance?','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae7-70b3-834c-ee39facbbb75','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','Found a bug in the payment processing, investigating now','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae7-70b3-834c-ee3a2b9a0c01','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','New design system components are ready for review','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae8-7423-83fa-0f0fabd19cbd','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','Performance improvements deployed successfully','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae8-7423-83fa-0f10e426833f','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','Performance improvements deployed successfully','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-bae9-79db-9995-dd0ebb471dbc','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','Can someone review my PR when you get a chance?','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-baea-75d1-b37a-c26a72054d92','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','Hey everyone! 👋 Welcome to the team channel','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-baeb-7db3-94d4-318861ffbf84','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','The API integration is working perfectly now','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-baeb-7db3-94d4-31891ff44869','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','Let''s ship this feature by Friday 🚀','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-baec-7fdd-8d40-cf26ebb8bf61','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Can someone review my PR when you get a chance?','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-baed-7125-9fa7-3ab7312cfe72','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Let''s ship this feature by Friday 🚀','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-baed-7125-9fa7-3ab8abd12da0','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Found a bug in the payment processing, investigating now','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d608-baee-7c91-a8fc-e75ec971eb25','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','I love the new design mockups! 🎨','text',NULL,NULL,NULL,'{}','2025-08-23 08:25:53');
INSERT INTO messages VALUES('0198d60f-ca20-721c-b914-22c7dbbd99d3','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','I love the new design mockups! 🎨','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca21-7afc-bd09-16daa7749287','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','Coffee break anyone? ☕','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca22-782e-8491-b1769e548d8f','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','Great work on the user interface improvements!','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca22-782e-8491-b17713f97c02','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','Meeting at 3 PM today to discuss the project roadmap','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca23-75e6-89a3-4f3045a130df','0198d607-3c15-73eb-867a-7e67a964818a','0198d598-8a8b-7c0b-a89f-a717e622acbe','Great work on the user interface improvements!','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca23-75e6-89a3-4f314d0c6a5b','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','Found a bug in the payment processing, investigating now','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca24-7e21-9b6a-7d082ad23f54','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','Hey everyone! 👋 Welcome to the team channel','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca25-7bc1-9688-8478108828a2','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','Coffee break anyone? ☕','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca26-7847-adf5-366a4921acb5','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','The API integration is working perfectly now','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca26-7847-adf5-366b3d515519','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','Don''t forget about tomorrow''s standup meeting','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca27-794c-a92a-068a20528ec7','0198d607-3c15-73eb-867a-7e68e2f25ec6','0198d598-8a8b-7c0b-a89f-a717e622acbe','Great work on the user interface improvements!','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca28-7599-8534-4f594c1dae0c','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Performance improvements deployed successfully','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca2c-78f7-98e5-c82202b7c428','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Anyone free for a quick brainstorming session?','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca2c-78f7-98e5-c82305fe79ce','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Hey everyone! 👋 Welcome to the team channel','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca2d-78bd-a14f-1f267a349d3a','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','Performance improvements deployed successfully','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca2e-7fcb-8d8b-fb343bac8d80','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','The client feedback was very positive!','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca2e-7fcb-8d8b-fb35dcb92457','0198d607-3c15-73eb-867a-7e69beeb0674','0198d598-8a8b-7c0b-a89f-a717e622acbe','The API integration is working perfectly now','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca2f-70aa-a43f-cb43a69d8ed6','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','New design system components are ready for review','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca30-7975-844a-645902e44df5','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','New design system components are ready for review','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca30-7975-844a-645b0fd069ff','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Hey everyone! 👋 Welcome to the team channel','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca31-7529-a81a-658a528e9707','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','Performance improvements deployed successfully','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca32-74a3-b123-dd37bcedb718','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','I love the new design mockups! 🎨','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca33-7253-b96d-d857ea9aa9a7','0198d607-3c15-73eb-867a-7e6a7df8bfe4','0198d598-8a8b-7c0b-a89f-a717e622acbe','The client feedback was very positive!','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca33-7253-b96d-d858fb4bd4da','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','New design system components are ready for review','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca33-7253-b96d-d859a7c2a68a','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','Let''s ship this feature by Friday 🚀','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca34-7aa6-966b-4ac9d54c4014','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','Great work on the user interface improvements!','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca34-7aa6-966b-4aca9ae776e1','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','Found a bug in the payment processing, investigating now','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca35-7678-8bbd-c853cf1ab8ec','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','The client feedback was very positive!','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca35-7678-8bbd-c855689e4380','0198d607-3c15-73eb-867a-7e6b55b21efb','0198d598-8a8b-7c0b-a89f-a717e622acbe','Performance improvements deployed successfully','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca36-78b6-879d-5dc24ec1774b','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','I love the new design mockups! 🎨','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca37-7a66-a885-8f38174814b3','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','Meeting at 3 PM today to discuss the project roadmap','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca37-7a66-a885-8f39a6620ce5','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','I love the new design mockups! 🎨','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca37-7a66-a885-8f3a1236d8ef','0198d607-3c15-73eb-867a-7e6cf499c46f','0198d598-8a8b-7c0b-a89f-a717e622acbe','Meeting at 3 PM today to discuss the project roadmap','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca38-71ef-96c9-22cf6c112c19','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Anyone free for a quick brainstorming session?','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca38-71ef-96c9-22d047b17084','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Performance improvements deployed successfully','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca39-79fa-8c5a-7e0001a8f3b1','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Let''s ship this feature by Friday 🚀','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
INSERT INTO messages VALUES('0198d60f-ca3a-700e-bb4b-76b78578d977','0198d607-3c15-73eb-867a-7e6d0d3d772d','0198d598-8a8b-7c0b-a89f-a717e622acbe','Anyone free for a quick brainstorming session?','text',NULL,NULL,NULL,'{}','2025-08-23 08:33:35');
CREATE TABLE message_reactions (
      id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      emoji TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(message_id, user_id, emoji)
    );
INSERT INTO message_reactions VALUES('0198d607-3c19-7808-82cf-29abb5a0be59','0198d607-3c19-7808-82cf-29aa5b280bf7','0198d598-8a8b-7c0b-a89f-a717e622acbe','❤️','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c1a-7246-ba34-8aef960a1474','0198d607-3c1a-7246-ba34-8aeec8dfe698','0198d598-8a8b-7c0b-a89f-a717e622acbe','🎉','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c1b-72b8-b4d7-a85fcfa6662f','0198d607-3c1b-72b8-b4d7-a85e359b880f','0198d598-8a8b-7c0b-a89f-a717e622acbe','👍','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c1c-7899-9bad-cd6478fb3d6c','0198d607-3c1b-72b8-b4d7-a860815198ef','0198d598-8a8b-7c0b-a89f-a717e622acbe','🚀','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c1d-75da-86aa-c0741ef89f0b','0198d607-3c1d-75da-86aa-c0734fd0ec28','0198d598-8a8b-7c0b-a89f-a717e622acbe','👍','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c1e-707a-ad39-4131f35b0228','0198d607-3c1d-75da-86aa-c0754599f9ee','0198d598-8a8b-7c0b-a89f-a717e622acbe','👏','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c1e-707a-ad39-413383aacbe1','0198d607-3c1e-707a-ad39-4132c381c1a3','0198d598-8a8b-7c0b-a89f-a717e622acbe','❤️','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c1f-7e42-96bc-846d7f920221','0198d607-3c1e-707a-ad39-413469ee148a','0198d598-8a8b-7c0b-a89f-a717e622acbe','👍','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c20-760d-9f0b-bc4bb02afffa','0198d607-3c20-760d-9f0b-bc4a767d65d0','0198d598-8a8b-7c0b-a89f-a717e622acbe','🚀','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c22-7edb-a5f7-d3181f534f60','0198d607-3c22-7edb-a5f7-d31700a67713','0198d598-8a8b-7c0b-a89f-a717e622acbe','🚀','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c23-7daa-8cd6-e55bd22ae839','0198d607-3c23-7daa-8cd6-e55a9d67fa58','0198d598-8a8b-7c0b-a89f-a717e622acbe','🚀','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c25-79ad-ada3-0e54712c2bdb','0198d607-3c24-74ab-872e-80820befa3e4','0198d598-8a8b-7c0b-a89f-a717e622acbe','🎉','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c25-79ad-ada3-0e5692f909d9','0198d607-3c25-79ad-ada3-0e557094897d','0198d598-8a8b-7c0b-a89f-a717e622acbe','🎉','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c27-7550-a0ff-bd14624bc5c7','0198d607-3c27-7550-a0ff-bd13bb365485','0198d598-8a8b-7c0b-a89f-a717e622acbe','🚀','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c27-7550-a0ff-bd164f438a3c','0198d607-3c27-7550-a0ff-bd151dcda0eb','0198d598-8a8b-7c0b-a89f-a717e622acbe','👏','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d607-3c28-72cf-926c-3cfc50fb1eda','0198d607-3c28-72cf-926c-3cfbf28777bc','0198d598-8a8b-7c0b-a89f-a717e622acbe','🎉','2025-08-23 08:24:15');
INSERT INTO message_reactions VALUES('0198d608-bad2-7860-96c3-2a28ca134ee3','0198d608-bad1-74b3-86e1-a80b70f8d64b','0198d598-8a8b-7c0b-a89f-a717e622acbe','❤️','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bad3-78ba-b2be-08297bd0f225','0198d608-bad3-78ba-b2be-0828c0ca5ed4','0198d598-8a8b-7c0b-a89f-a717e622acbe','👍','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bad4-7ef8-a1e3-63b778cd0d20','0198d608-bad4-7ef8-a1e3-63b6a6d3db4a','0198d598-8a8b-7c0b-a89f-a717e622acbe','👏','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bad5-7d86-b4d5-f9d80c86e731','0198d608-bad5-7d86-b4d5-f9d75c6101d3','0198d598-8a8b-7c0b-a89f-a717e622acbe','😂','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bad6-7d49-b059-751997e1093a','0198d608-bad6-7d49-b059-751817e2b409','0198d598-8a8b-7c0b-a89f-a717e622acbe','🎉','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bad9-7f8a-a23e-61d812a3e111','0198d608-bad8-7c48-b784-6ea268aa6a00','0198d598-8a8b-7c0b-a89f-a717e622acbe','❤️','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bada-75ab-8b5f-a9b2cc1558fd','0198d608-bad9-7f8a-a23e-61dac7f2bca8','0198d598-8a8b-7c0b-a89f-a717e622acbe','🚀','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bade-720a-ba88-6b8cfbb696ae','0198d608-badd-70c8-ba5a-94061110648d','0198d598-8a8b-7c0b-a89f-a717e622acbe','👏','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bae0-7ab1-b4d2-5f3b98fb23a4','0198d608-badf-7e26-ad51-e6c0f78328d4','0198d598-8a8b-7c0b-a89f-a717e622acbe','👏','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bae5-78d5-9811-61fb03550238','0198d608-bae4-7e12-a762-cb4cf020e1e1','0198d598-8a8b-7c0b-a89f-a717e622acbe','🚀','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bae6-7ab1-9e19-e1a862c595b7','0198d608-bae6-7ab1-9e19-e1a7791c823d','0198d598-8a8b-7c0b-a89f-a717e622acbe','👏','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bae7-70b3-834c-ee3b00ba527c','0198d608-bae7-70b3-834c-ee3a2b9a0c01','0198d598-8a8b-7c0b-a89f-a717e622acbe','👏','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-bae9-79db-9995-dd0ddf529029','0198d608-bae8-7423-83fa-0f10e426833f','0198d598-8a8b-7c0b-a89f-a717e622acbe','👏','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-baea-75d1-b37a-c26be3c133f4','0198d608-baea-75d1-b37a-c26a72054d92','0198d598-8a8b-7c0b-a89f-a717e622acbe','😂','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d608-baec-7fdd-8d40-cf25c39699b7','0198d608-baeb-7db3-94d4-31891ff44869','0198d598-8a8b-7c0b-a89f-a717e622acbe','🚀','2025-08-23 08:25:53');
INSERT INTO message_reactions VALUES('0198d60f-ca21-7afc-bd09-16d9ce54a83a','0198d60f-ca20-721c-b914-22c7dbbd99d3','0198d598-8a8b-7c0b-a89f-a717e622acbe','❤️','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca22-782e-8491-b175decce686','0198d60f-ca21-7afc-bd09-16daa7749287','0198d598-8a8b-7c0b-a89f-a717e622acbe','🚀','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca24-7e21-9b6a-7d09ab237c60','0198d60f-ca24-7e21-9b6a-7d082ad23f54','0198d598-8a8b-7c0b-a89f-a717e622acbe','👍','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca25-7bc1-9688-84796593b418','0198d60f-ca25-7bc1-9688-8478108828a2','0198d598-8a8b-7c0b-a89f-a717e622acbe','👏','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca27-794c-a92a-0689cb9eb6b1','0198d60f-ca26-7847-adf5-366b3d515519','0198d598-8a8b-7c0b-a89f-a717e622acbe','👍','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca28-7599-8534-4f588b37aaca','0198d60f-ca27-794c-a92a-068a20528ec7','0198d598-8a8b-7c0b-a89f-a717e622acbe','👍','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca2b-7a35-8f18-334f76a806db','0198d60f-ca28-7599-8534-4f594c1dae0c','0198d598-8a8b-7c0b-a89f-a717e622acbe','👏','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca2e-7fcb-8d8b-fb36ebb21af5','0198d60f-ca2e-7fcb-8d8b-fb35dcb92457','0198d598-8a8b-7c0b-a89f-a717e622acbe','🚀','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca2f-70aa-a43f-cb44a8b4d1b0','0198d60f-ca2f-70aa-a43f-cb43a69d8ed6','0198d598-8a8b-7c0b-a89f-a717e622acbe','🎉','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca30-7975-844a-645adcb85b68','0198d60f-ca30-7975-844a-645902e44df5','0198d598-8a8b-7c0b-a89f-a717e622acbe','🎉','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca31-7529-a81a-6589c775d163','0198d60f-ca30-7975-844a-645b0fd069ff','0198d598-8a8b-7c0b-a89f-a717e622acbe','🎉','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca35-7678-8bbd-c854f23e98ff','0198d60f-ca35-7678-8bbd-c853cf1ab8ec','0198d598-8a8b-7c0b-a89f-a717e622acbe','❤️','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca36-78b6-879d-5dc3424c0a3c','0198d60f-ca36-78b6-879d-5dc24ec1774b','0198d598-8a8b-7c0b-a89f-a717e622acbe','🚀','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca39-79fa-8c5a-7e0149522535','0198d60f-ca39-79fa-8c5a-7e0001a8f3b1','0198d598-8a8b-7c0b-a89f-a717e622acbe','🎉','2025-08-23 08:33:35');
INSERT INTO message_reactions VALUES('0198d60f-ca3a-700e-bb4b-76b8ae062587','0198d60f-ca3a-700e-bb4b-76b78578d977','0198d598-8a8b-7c0b-a89f-a717e622acbe','❤️','2025-08-23 08:33:35');
CREATE TABLE channel_members (
      id TEXT PRIMARY KEY,
      channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(channel_id, user_id)
    );
CREATE TABLE clipboard_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT,
      content TEXT NOT NULL,
      content_type TEXT DEFAULT 'text' CHECK (content_type IN ('text', 'url', 'code', 'snippet')),
      tags TEXT DEFAULT '[]', -- JSON array of tags
      is_favorite BOOLEAN DEFAULT FALSE,
      usage_count INTEGER DEFAULT 0,
      last_used_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE webhooks (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      secret TEXT, -- for webhook signature verification
      events TEXT NOT NULL DEFAULT '[]', -- JSON array of event types
      filters TEXT DEFAULT '{}', -- JSON filters for events
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'failed')),
      last_triggered_at DATETIME,
      failure_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE swot_analysis (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK (category IN ('strength', 'weakness', 'opportunity', 'threat')),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      details TEXT, -- Additional details/context
      impact_level TEXT DEFAULT 'medium' CHECK (impact_level IN ('low', 'medium', 'high')),
      priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted')),
      ai_generated BOOLEAN DEFAULT FALSE,
      source TEXT DEFAULT 'manual', -- manual, ai_estimation, import, etc.
      metadata TEXT DEFAULT '{}', -- JSON for additional context
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
INSERT INTO swot_analysis VALUES('0198d627-72f8-77a0-bdec-7ae64693a4cb','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d627-6a3a-7803-8b6f-20743e05497d',NULL,NULL,'strength','Clear, single‑focus objective','Clear, single‑focus objective',NULL,'medium','high','active',1,'ai_estimation','{"originalIndex":0,"category":"strength"}','2025-08-23 08:59:26','2025-08-23 08:59:26');
INSERT INTO swot_analysis VALUES('0198d627-72fa-785d-8df0-dd10cd032f36','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d627-6a3a-7803-8b6f-20743e05497d',NULL,NULL,'strength','Low technical complexity','Low technical complexity',NULL,'medium','medium','active',1,'ai_estimation','{"originalIndex":1,"category":"strength"}','2025-08-23 08:59:26','2025-08-23 08:59:26');
INSERT INTO swot_analysis VALUES('0198d627-72fa-785d-8df0-dd110281a8ec','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d627-6a3a-7803-8b6f-20743e05497d',NULL,NULL,'strength','Flexible schedule','Flexible schedule',NULL,'medium','low','active',1,'ai_estimation','{"originalIndex":2,"category":"strength"}','2025-08-23 08:59:26','2025-08-23 08:59:26');
INSERT INTO swot_analysis VALUES('0198d627-72fb-7d1b-b0de-771800d38f72','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d627-6a3a-7803-8b6f-20743e05497d',NULL,NULL,'weakness','Depends heavily on personal discipline','Depends heavily on personal discipline',NULL,'medium','high','active',1,'ai_estimation','{"originalIndex":0,"category":"weakness"}','2025-08-23 08:59:26','2025-08-23 08:59:26');
INSERT INTO swot_analysis VALUES('0198d627-72fc-77c8-b079-41c69302a98d','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d627-6a3a-7803-8b6f-20743e05497d',NULL,NULL,'weakness','Limited measurable milestones','Limited measurable milestones',NULL,'medium','medium','active',1,'ai_estimation','{"originalIndex":1,"category":"weakness"}','2025-08-23 08:59:26','2025-08-23 08:59:26');
INSERT INTO swot_analysis VALUES('0198d627-72fc-77c8-b079-41c7d3ea2c25','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d627-6a3a-7803-8b6f-20743e05497d',NULL,NULL,'opportunity','Gain new knowledge that can be applied professionally','Gain new knowledge that can be applied professionally',NULL,'medium','high','active',1,'ai_estimation','{"originalIndex":0,"category":"opportunity"}','2025-08-23 08:59:26','2025-08-23 08:59:26');
INSERT INTO swot_analysis VALUES('0198d627-72fd-79b1-a37d-4dc601113cca','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d627-6a3a-7803-8b6f-20743e05497d',NULL,NULL,'opportunity','Develop a habit of continuous learning','Develop a habit of continuous learning',NULL,'medium','medium','active',1,'ai_estimation','{"originalIndex":1,"category":"opportunity"}','2025-08-23 08:59:26','2025-08-23 08:59:26');
INSERT INTO swot_analysis VALUES('0198d627-72fe-73d0-b2e4-6ef7ac8a922d','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d627-6a3a-7803-8b6f-20743e05497d',NULL,NULL,'threat','Competing priorities may delay progress','Competing priorities may delay progress',NULL,'medium','high','active',1,'ai_estimation','{"originalIndex":0,"category":"threat"}','2025-08-23 08:59:26','2025-08-23 08:59:26');
INSERT INTO swot_analysis VALUES('0198d627-72fe-73d0-b2e4-6ef8d4f88c0e','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d627-6a3a-7803-8b6f-20743e05497d',NULL,NULL,'threat','Potential for information overload without proper note‑taking','Potential for information overload without proper note‑taking',NULL,'medium','medium','active',1,'ai_estimation','{"originalIndex":1,"category":"threat"}','2025-08-23 08:59:26','2025-08-23 08:59:26');
INSERT INTO swot_analysis VALUES('0198d62a-715f-7011-a670-c63426be20d9','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'strength','Low cost and minimal equipment required.','Low cost and minimal equipment required.',NULL,'medium','high','active',1,'ai_estimation','{"originalIndex":0,"category":"strength"}','2025-08-23 09:02:42','2025-08-23 09:02:42');
INSERT INTO swot_analysis VALUES('0198d62a-7161-7159-8d4b-f4f7a5516f89','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'strength','Promotes health and mental well‑being.','Promotes health and mental well‑being.',NULL,'medium','medium','active',1,'ai_estimation','{"originalIndex":1,"category":"strength"}','2025-08-23 09:02:42','2025-08-23 09:02:42');
INSERT INTO swot_analysis VALUES('0198d62a-7164-704b-a99b-2a1b626f27b8','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'strength','Flexible scheduling.','Flexible scheduling.',NULL,'medium','low','active',1,'ai_estimation','{"originalIndex":2,"category":"strength"}','2025-08-23 09:02:42','2025-08-23 09:02:42');
INSERT INTO swot_analysis VALUES('0198d62a-7166-7325-ac0d-d40191c2832b','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'weakness','Highly dependent on weather conditions.','Highly dependent on weather conditions.',NULL,'medium','high','active',1,'ai_estimation','{"originalIndex":0,"category":"weakness"}','2025-08-23 09:02:42','2025-08-23 09:02:42');
INSERT INTO swot_analysis VALUES('0198d62a-7169-770d-9f6d-913b7398803e','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'weakness','Limited impact if goals are not clearly defined.','Limited impact if goals are not clearly defined.',NULL,'medium','medium','active',1,'ai_estimation','{"originalIndex":1,"category":"weakness"}','2025-08-23 09:02:42','2025-08-23 09:02:42');
INSERT INTO swot_analysis VALUES('0198d62a-716b-7b82-bf1b-c7087b460726','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'opportunity','Explore new neighborhoods or trails.','Explore new neighborhoods or trails.',NULL,'medium','high','active',1,'ai_estimation','{"originalIndex":0,"category":"opportunity"}','2025-08-23 09:02:42','2025-08-23 09:02:42');
INSERT INTO swot_analysis VALUES('0198d62a-716d-7574-b755-34cdb03c17c8','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'opportunity','Potential to turn into a regular social activity.','Potential to turn into a regular social activity.',NULL,'medium','medium','active',1,'ai_estimation','{"originalIndex":1,"category":"opportunity"}','2025-08-23 09:02:42','2025-08-23 09:02:42');
INSERT INTO swot_analysis VALUES('0198d62a-716f-7d46-bfd5-8e6872d0e840','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'opportunity','Gather data for future fitness tracking.','Gather data for future fitness tracking.',NULL,'medium','low','active',1,'ai_estimation','{"originalIndex":2,"category":"opportunity"}','2025-08-23 09:02:42','2025-08-23 09:02:42');
INSERT INTO swot_analysis VALUES('0198d62a-7171-71ff-bb67-587d44264b17','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'threat','Risk of injury or overexertion.','Risk of injury or overexertion.',NULL,'medium','high','active',1,'ai_estimation','{"originalIndex":0,"category":"threat"}','2025-08-23 09:02:42','2025-08-23 09:02:42');
INSERT INTO swot_analysis VALUES('0198d62a-7173-7e5e-a55d-eddfa1437fac','0198d60f-ed22-73be-8c01-5d57b25a32da','0198d62a-6e1a-7644-98eb-5876c639f5dd',NULL,NULL,'threat','Safety concerns in poorly lit or isolated areas.','Safety concerns in poorly lit or isolated areas.',NULL,'medium','medium','active',1,'ai_estimation','{"originalIndex":1,"category":"threat"}','2025-08-23 09:02:42','2025-08-23 09:02:42');
CREATE TABLE task_dependencies (
  id TEXT PRIMARY KEY,
  blocking_task_id TEXT NOT NULL,
  blocked_task_id TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT NOT NULL,
  FOREIGN KEY (blocking_task_id) REFERENCES todos(id) ON DELETE CASCADE,
  FOREIGN KEY (blocked_task_id) REFERENCES todos(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id),
  UNIQUE(blocking_task_id, blocked_task_id)
);
CREATE TABLE project_phases (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  project_id TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  start_date DATETIME,
  end_date DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  position INTEGER DEFAULT 0,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);
CREATE INDEX idx_todos_user_id ON todos(user_id);
CREATE INDEX idx_todos_project_id ON todos(project_id);
CREATE INDEX idx_todos_status ON todos(status);
CREATE INDEX idx_todos_parent_id ON todos(parent_id);
CREATE INDEX idx_categories_user_id ON categories(user_id);
CREATE INDEX idx_time_sessions_user_id ON time_sessions(user_id);
CREATE INDEX idx_time_sessions_todo_id ON time_sessions(todo_id);
CREATE INDEX idx_time_sessions_start_time ON time_sessions(start_time);
CREATE INDEX idx_running_timers_user_id ON running_timers(user_id);
CREATE INDEX idx_files_todo_id ON files(todo_id);
CREATE INDEX idx_files_uploaded_by ON files(uploaded_by);
CREATE INDEX idx_teams_owner ON teams(owner_user_id);
CREATE INDEX idx_teams_slug ON teams(slug);
CREATE INDEX idx_team_memberships_team ON team_memberships(team_id);
CREATE INDEX idx_team_memberships_user ON team_memberships(user_id);
CREATE INDEX idx_team_invitations_team ON team_invitations(team_id);
CREATE INDEX idx_team_invitations_token ON team_invitations(token);
CREATE INDEX idx_projects_owner ON projects(owner_user_id);
CREATE INDEX idx_projects_team ON projects(team_id);
CREATE INDEX idx_projects_parent ON projects(parent_id);
CREATE INDEX idx_lists_owner ON lists(owner_user_id);
CREATE INDEX idx_lists_team ON lists(team_id);
CREATE INDEX idx_lists_project ON lists(project_id);
CREATE INDEX idx_resource_permissions_resource ON resource_permissions(resource_type, resource_id);
CREATE INDEX idx_resource_permissions_grantee ON resource_permissions(grantee_type, grantee_id);
CREATE INDEX idx_activities_actor ON activities(actor_user_id);
CREATE INDEX idx_activities_resource ON activities(resource_type, resource_id);
CREATE INDEX idx_activities_team ON activities(team_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, read_at);
CREATE INDEX idx_webhooks_owner ON webhooks(owner_user_id);
CREATE INDEX idx_webhooks_team ON webhooks(team_id);
CREATE INDEX idx_channels_team ON channels(team_id);
CREATE INDEX idx_messages_channel ON messages(channel_id);
CREATE INDEX idx_messages_user ON messages(user_id);
CREATE INDEX idx_messages_created ON messages(created_at);
CREATE INDEX idx_message_reactions_message ON message_reactions(message_id);
CREATE INDEX idx_channel_members_channel ON channel_members(channel_id);
CREATE INDEX idx_channel_members_user ON channel_members(user_id);
CREATE INDEX idx_swot_user_id ON swot_analysis(user_id);
CREATE INDEX idx_swot_project_id ON swot_analysis(project_id);
CREATE INDEX idx_swot_todo_id ON swot_analysis(todo_id);
CREATE INDEX idx_swot_team_id ON swot_analysis(team_id);
CREATE INDEX idx_swot_category ON swot_analysis(category);
CREATE INDEX idx_swot_status ON swot_analysis(status);
COMMIT;
