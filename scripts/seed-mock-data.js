const { database, teamDb, chatDb, clipboardDb, activityDb, projectDb } = require('../lib/database/db');
const { uuidv7 } = require('uuidv7');

async function seedMockData() {
  console.log('🌱 Seeding mock data...');

  try {
    // Get existing users
    const users = database.select('SELECT * FROM users LIMIT 10');
    if (users.length === 0) {
      console.log('❌ No users found. Please create users first.');
      return;
    }

    console.log(`👥 Found ${users.length} users`);
    const adminUser = users.find(u => u.email === 'admin@tada.monster') || users[0];
    const regularUser = users.find(u => u.email === 'user@tada.monster') || users[1] || users[0];

    // 1. CREATE TEAMS
    console.log('🏢 Creating teams...');
    const teams = [
      {
        id: uuidv7(),
        name: 'Engineering Team',
        description: 'Core development and technical discussions',
        slug: 'engineering',
        ownerUserId: adminUser.id
      },
      {
        id: uuidv7(),
        name: 'Marketing Squad',
        description: 'Brand, content, and growth initiatives',
        slug: 'marketing',
        ownerUserId: adminUser.id
      },
      {
        id: uuidv7(),
        name: 'Design Studio',
        description: 'UI/UX design and creative projects',
        slug: 'design',
        ownerUserId: regularUser.id
      }
    ];

    // Check if teams already exist
    const existingTeams = database.select('SELECT * FROM teams');
    const existingTeamSlugs = existingTeams.map(t => t.slug);
    
    for (const team of teams) {
      if (!existingTeamSlugs.includes(team.slug)) {
        teamDb.create(team);
        console.log(`  Created team: ${team.name}`);
        
        // Add team memberships
        teamDb.addMember({
          id: uuidv7(),
          teamId: team.id,
          userId: team.ownerUserId,
          role: 'owner',
          invitedBy: team.ownerUserId
        });

        // Add other users as members
        const otherUsers = users.filter(u => u.id !== team.ownerUserId);
        for (const user of otherUsers.slice(0, 2)) {
          teamDb.addMember({
            id: uuidv7(),
            teamId: team.id,
            userId: user.id,
            role: Math.random() > 0.7 ? 'admin' : 'member',
            invitedBy: team.ownerUserId
          });
        }
      } else {
        console.log(`  Team ${team.name} already exists, skipping...`);
      }
    }
    
    // Use existing teams for further processing
    const allTeams = database.select('SELECT * FROM teams');

    // 1.5. CREATE CATEGORIES
    console.log('🏷️ Creating categories...');
    const categories = [
      {
        id: uuidv7(),
        userId: adminUser.id,
        name: 'Work',
        color: '#3b82f6'
      },
      {
        id: uuidv7(),
        userId: adminUser.id,
        name: 'Personal',
        color: '#10b981'
      },
      {
        id: uuidv7(),
        userId: regularUser.id,
        name: 'Urgent',
        color: '#ef4444'
      },
      {
        id: uuidv7(),
        userId: regularUser.id,
        name: 'Ideas',
        color: '#8b5cf6'
      }
    ];

    // Check if categories already exist
    const existingCategories = database.select('SELECT name, user_id FROM categories');
    const existingCategoryKeys = existingCategories.map(c => `${c.user_id}-${c.name}`);
    
    for (const category of categories) {
      const categoryKey = `${category.userId}-${category.name}`;
      if (!existingCategoryKeys.includes(categoryKey)) {
        database.insert(
          'INSERT INTO categories (id, user_id, name, color) VALUES (@id, @userId, @name, @color)',
          { id: category.id, userId: category.userId, name: category.name, color: category.color }
        );
        console.log(`  Created category: ${category.name}`);
      } else {
        console.log(`  Category ${category.name} already exists, skipping...`);
      }
    }

    // 2. CREATE PROJECTS
    console.log('📁 Creating projects...');
    const projects = [
      {
        id: uuidv7(),
        name: 'Website Redesign',
        description: 'Complete overhaul of the company website with modern design',
        teamId: allTeams[0].id,
        ownerUserId: adminUser.id,
        status: 'active'
      },
      {
        id: uuidv7(),
        name: 'Mobile App MVP',
        description: 'First version of our mobile application',
        teamId: allTeams[0].id,
        ownerUserId: adminUser.id,
        status: 'active'
      },
      {
        id: uuidv7(),
        name: 'Brand Guidelines',
        description: 'Establish consistent brand identity and guidelines',
        teamId: allTeams[1].id,
        ownerUserId: regularUser.id,
        status: 'completed'
      }
    ];

    for (const project of projects) {
      projectDb.create(project);
    }

    // 3. CREATE CHANNELS
    console.log('📺 Creating channels...');
    const channels = [
      // Engineering Team Channels
      {
        id: uuidv7(),
        teamId: allTeams[0].id,
        name: 'general',
        description: 'General team discussions',
        type: 'text',
        createdBy: adminUser.id
      },
      {
        id: uuidv7(),
        teamId: allTeams[0].id,
        name: 'code-reviews',
        description: 'Code review discussions and feedback',
        type: 'text',
        createdBy: adminUser.id
      },
      {
        id: uuidv7(),
        teamId: allTeams[0].id,
        name: 'announcements',
        description: 'Important team announcements',
        type: 'announcement',
        createdBy: adminUser.id
      },
      // Marketing Team Channels
      {
        id: uuidv7(),
        teamId: allTeams[1].id,
        name: 'general',
        description: 'Marketing team discussions',
        type: 'text',
        createdBy: adminUser.id
      },
      {
        id: uuidv7(),
        teamId: allTeams[1].id,
        name: 'campaigns',
        description: 'Campaign planning and execution',
        type: 'text',
        createdBy: adminUser.id
      },
      // Design Studio Channels
      {
        id: uuidv7(),
        teamId: allTeams[2].id,
        name: 'general',
        description: 'Design discussions and feedback',
        type: 'text',
        createdBy: regularUser.id
      },
      {
        id: uuidv7(),
        teamId: allTeams[2].id,
        name: 'inspiration',
        description: 'Design inspiration and references',
        type: 'text',
        createdBy: regularUser.id
      }
    ];

    // Check if channels already exist
    const existingChannels = database.select('SELECT team_id, name FROM channels');
    const existingChannelKeys = existingChannels.map(c => `${c.team_id}-${c.name}`);
    
    for (const channel of channels) {
      const channelKey = `${channel.teamId}-${channel.name}`;
      if (!existingChannelKeys.includes(channelKey)) {
        chatDb.createChannel(channel);
        console.log(`  Created channel: ${channel.name}`);
      } else {
        console.log(`  Channel ${channel.name} already exists, skipping...`);
      }
    }
    
    // Get all channels for message creation
    const allChannels = database.select('SELECT * FROM channels');

    // 4. CREATE MESSAGES
    console.log('💬 Creating messages...');
    const messages = [
      'Hey everyone! 👋 Welcome to the team channel',
      'Just pushed the latest changes to the main branch',
      'Can someone review my PR when you get a chance?',
      'Great work on the user interface improvements!',
      'Meeting at 3 PM today to discuss the project roadmap',
      'I love the new design mockups! 🎨',
      'Found a bug in the payment processing, investigating now',
      'Coffee break anyone? ☕',
      'The client feedback was very positive!',
      'Let\'s ship this feature by Friday 🚀',
      'New design system components are ready for review',
      'Performance improvements deployed successfully',
      'Anyone free for a quick brainstorming session?',
      'The API integration is working perfectly now',
      'Don\'t forget about tomorrow\'s standup meeting'
    ];

    for (const channel of allChannels) {
      // Create 3-8 messages per channel
      const messageCount = 3 + Math.floor(Math.random() * 6);
      for (let i = 0; i < messageCount; i++) {
        const randomUser = users[Math.floor(Math.random() * Math.min(3, users.length))];
        const messageContent = messages[Math.floor(Math.random() * messages.length)];
        
        chatDb.sendMessage({
          id: uuidv7(),
          channelId: channel.id,
          userId: randomUser.id,
          content: messageContent,
          messageType: 'text',
          parentId: null,
          metadata: {}
        });

        // Add some reactions randomly
        if (Math.random() > 0.6) {
          const emojis = ['👍', '❤️', '😂', '🚀', '🎉', '👏'];
          const emoji = emojis[Math.floor(Math.random() * emojis.length)];
          const reactingUser = users[Math.floor(Math.random() * Math.min(3, users.length))];
          
          chatDb.addReaction({
            id: uuidv7(),
            messageId: database.selectOne('SELECT id FROM messages ORDER BY created_at DESC LIMIT 1').id,
            userId: reactingUser.id,
            emoji
          });
        }
      }
    }

    // 5. CREATE CLIPBOARD ITEMS
    console.log('📋 Creating clipboard items...');
    const clipboardItems = [
      {
        title: 'API Base URL',
        content: 'https://api.example.com/v1',
        contentType: 'url',
        tags: ['api', 'development']
      },
      {
        title: 'JWT Secret',
        content: 'super_secret_jwt_key_for_development_only',
        contentType: 'snippet',
        tags: ['auth', 'development', 'secret']
      },
      {
        title: 'Docker Run Command',
        content: 'docker run -d --name myapp -p 3000:3000 -e NODE_ENV=production myapp:latest',
        contentType: 'code',
        tags: ['docker', 'deployment']
      },
      {
        title: 'Color Palette',
        content: 'Primary: #3B82F6\\nSecondary: #8B5CF6\\nAccent: #10B981\\nDanger: #EF4444',
        contentType: 'text',
        tags: ['design', 'colors']
      },
      {
        title: 'GitHub Repo',
        content: 'https://github.com/company/awesome-project',
        contentType: 'url',
        tags: ['github', 'repository']
      },
      {
        title: 'SQL Query',
        content: 'SELECT u.name, COUNT(t.id) as task_count FROM users u LEFT JOIN tasks t ON u.id = t.user_id GROUP BY u.id;',
        contentType: 'code',
        tags: ['sql', 'database']
      },
      {
        title: 'Meeting Notes Template',
        content: '## Meeting Notes\\n\\n**Date:** \\n**Attendees:** \\n**Agenda:** \\n\\n### Discussion Points\\n- \\n\\n### Action Items\\n- [ ] \\n\\n### Next Steps\\n- ',
        contentType: 'text',
        tags: ['templates', 'meetings']
      }
    ];

    for (let i = 0; i < users.length && i < clipboardItems.length; i++) {
      const user = users[i];
      const items = clipboardItems.slice(i, i + 3); // Give each user 3 items
      
      for (const item of items) {
        clipboardDb.create({
          id: uuidv7(),
          userId: user.id,
          title: item.title,
          content: item.content,
          contentType: item.contentType,
          tags: item.tags
        });

        // Simulate some usage
        if (Math.random() > 0.5) {
          const usageCount = 1 + Math.floor(Math.random() * 5);
          for (let j = 0; j < usageCount; j++) {
            clipboardDb.recordUsage(database.selectOne('SELECT id FROM clipboard_items ORDER BY created_at DESC LIMIT 1').id, user.id);
          }
        }
      }
    }

    // 6. CREATE ACTIVITIES
    console.log('📊 Creating activity logs...');
    const activityTypes = [
      { action: 'created', resource: 'todo', description: 'created a new task' },
      { action: 'completed', resource: 'todo', description: 'completed a task' },
      { action: 'joined', resource: 'team', description: 'joined the team' },
      { action: 'created', resource: 'project', description: 'created a new project' },
      { action: 'updated', resource: 'project', description: 'updated project details' },
      { action: 'created', resource: 'file', description: 'uploaded a file' },
      { action: 'started', resource: 'timer', description: 'started a timer' }
    ];

    for (let i = 0; i < 20; i++) {
      const randomUser = users[Math.floor(Math.random() * users.length)];
      const randomTeam = allTeams[Math.floor(Math.random() * allTeams.length)];
      const activity = activityTypes[Math.floor(Math.random() * activityTypes.length)];
      
      activityDb.create({
        id: uuidv7(),
        actorUserId: randomUser.id,
        actionType: activity.action,
        resourceType: activity.resource,
        resourceId: uuidv7(), // Mock resource ID
        teamId: randomTeam.id,
        metadata: { description: activity.description }
      });
    }

    console.log('✅ Mock data seeding completed successfully!');
    console.log('📈 Created:');
    console.log(`  - ${allTeams.length} teams`);
    console.log(`  - ${projects.length} projects`);
    console.log(`  - ${allChannels.length} channels`);
    console.log(`  - ${messages.length * allChannels.length / 2} messages (average)`);
    console.log(`  - ${clipboardItems.length} clipboard items`);
    console.log('  - 20+ activity logs');
    
  } catch (error) {
    console.error('❌ Error seeding mock data:', error);
  }
}

// Run if called directly
if (require.main === module) {
  seedMockData().then(() => process.exit(0));
}

module.exports = { seedMockData };