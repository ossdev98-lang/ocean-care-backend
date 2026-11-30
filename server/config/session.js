import session from 'express-session';
import pgSession from 'connect-pg-simple';
import { pool } from '../config/db.js';
import { config } from '../config/index.js';

const PostgreSQLStore = pgSession(session);

export function sessionMiddleware() {
  return session({
    store: new PostgreSQLStore({
      pool,
      tableName: 'sessions',
      createTableIfMissing: false,
    }),
    secret: config.session.secret,
    name: config.session.cookieName,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: config.nodeEnv === 'production',
      sameSite: config.nodeEnv === 'production' ? 'lax' : 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    },
  });
}

export default { sessionMiddleware };
