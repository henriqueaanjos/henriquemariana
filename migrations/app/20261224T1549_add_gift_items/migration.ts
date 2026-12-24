#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1f50517a7e7b3b3b34a0f8a43bab89e36d94d2de1e962333ab801943196e003f/contract';
import startContract from '../../snapshots/1f50517a7e7b3b3b34a0f8a43bab89e36d94d2de1e962333ab801943196e003f/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/eef79c77aef5e71756add88aedeb80a0695099d2578bb185b0cc83512ab73a7f/contract';
import endContract from '../../snapshots/eef79c77aef5e71756add88aedeb80a0695099d2578bb185b0cc83512ab73a7f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'GiftItem',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'character(36)', {
            notNull: true,
            codecRef: { codecId: 'sql/char@1', typeParams: { length: 36 } },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('reservedAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-string@1' } }),
          col('reservedBy', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('suggestedModel', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
