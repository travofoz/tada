# Database Management

This project uses SQLite with a simplified migration approach.

## Files

- `schema.sql` - Complete database schema (tables, indexes, constraints)
- `seed-data.sql` - Default user accounts (admin@tada.monster, user@tada.monster)
- `reset-database.js` - Script to reset database to clean state
- `tada.db` - SQLite database file (auto-created)

## Database Reset

To completely reset the database to a clean state:

```bash
node reset-database.js
```

This will:
1. Delete the existing database file
2. Create a new database with the current schema
3. Insert default user accounts
4. Enable proper foreign key constraints

## Default Accounts

After reset, you can login with:

- **Admin**: `admin@tada.monster` / `admin999`
- **User**: `user@tada.monster` / `admin999`

## Schema Updates

When updating the database schema:

1. Modify the schema in `lib/database/db.js` 
2. Update `schema.sql` with the new schema:
   ```bash
   sqlite3 tada.db ".schema" > schema.sql
   ```
3. Test the reset script to ensure it works
4. Commit both files

## Migration Strategy

Instead of complex migrations, this project uses:
- **Development**: Reset database as needed with `reset-database.js`
- **Production**: Schema changes require careful planning and manual migration scripts

This approach works well for small applications and early development phases.