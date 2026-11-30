import { Pool } from 'pg';

let pool: Pool | undefined;

export function demoDatabase() {
  if (pool) return pool;

  const url = new URL(
    process.env.PORTFOLIO_DATABASE_URL ||
      'postgresql://demo:demo@127.0.0.1:55437/your_univ_demo',
  );
  if (
    url.protocol !== 'postgresql:' ||
    url.hostname !== '127.0.0.1' ||
    url.pathname !== '/your_univ_demo' ||
    url.search ||
    url.hash
  ) {
    throw new Error('시연 서버에는 루프백 PostgreSQL 샘플 DB가 필요합니다.');
  }

  pool = new Pool({
    connectionString: url.toString(),
    max: 4,
    connectionTimeoutMillis: 3000,
    statement_timeout: 15000,
    options: '-c default_transaction_read_only=on',
  });
  pool.on('error', (error) => {
    console.error('샘플 DB 연결 오류', error.name);
  });
  return pool;
}
