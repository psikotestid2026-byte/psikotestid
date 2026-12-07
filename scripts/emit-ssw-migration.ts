import { writeFileSync } from 'node:fs';
import { renderSswMigrationSql } from '@/db/sswSeedSql';

const target = new URL('../db/migrations/0024_ssw_interest.sql', import.meta.url);
writeFileSync(target, renderSswMigrationSql());
console.log(`wrote ${target.pathname}`);
