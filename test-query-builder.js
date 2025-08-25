// Test the query builder directly
import { tadaDb } from './lib/database/tada-db.js';

console.log('Testing query builder...');

try {
  const user = tadaDb.system.selectOne('users', { where: { email: 'admin@tada' } });
  console.log('Query result:', user);
} catch (error) {
  console.error('Query error:', error);
}