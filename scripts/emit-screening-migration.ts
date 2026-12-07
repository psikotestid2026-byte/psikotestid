import { writeFileSync } from 'node:fs';
import { renderScreeningMigrationSql } from '@/db/screeningSeedSql';

const target = new URL('../db/migrations/0022_screening_instruments.sql', import.meta.url);
writeFileSync(target, renderScreeningMigrationSql());
console.log(`wrote ${target.pathname}`);
