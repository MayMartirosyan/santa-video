import pg from 'pg';

export const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL || 'postgres://santa:santa@localhost:5432/santa_video',
});

export const query = (text, params) => pool.query(text, params);
