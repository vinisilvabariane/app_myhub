// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';
import m0000 from './0000_init.sql';
import m0003 from './0003_naive_invaders.sql';
import m0004 from './0004_pretty_shape.sql';
import m0005 from './0005_notes_and_reviews.sql';
import m0006 from './0006_remove_reviews.sql';

export default {
  journal,
  migrations: {
    m0000,
    m0003,
    m0004,
    m0005,
    m0006
  }
};
