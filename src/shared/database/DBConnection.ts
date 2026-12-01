import { Pool } from 'pg';

const connectionPool = new Pool({ connectionString: process.env.DATABASE_URL });
connectionPool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client', err);
  process.exit(-1);
});

export default connectionPool;