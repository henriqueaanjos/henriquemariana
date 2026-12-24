#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/ecf46f8950068088d8188890ad60d041492f45619a7883a9b0753012ae264db9/contract';
import endContract from '../../snapshots/ecf46f8950068088d8188890ad60d041492f45619a7883a9b0753012ae264db9/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/eef79c77aef5e71756add88aedeb80a0695099d2578bb185b0cc83512ab73a7f/contract';
import startContract from '../../snapshots/eef79c77aef5e71756add88aedeb80a0695099d2578bb185b0cc83512ab73a7f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'SeatingSettings',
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
          col('maxGuestsPerTable', 'int4', {
            notNull: true,
            default: lit(10),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'SeatingTable',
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
          col('number', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('positionX', 'float8', {
            notNull: true,
            default: lit(50),
            codecRef: { codecId: 'pg/float8@1' },
          }),
          col('positionY', 'float8', {
            notNull: true,
            default: lit(50),
            codecRef: { codecId: 'pg/float8@1' },
          }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'FamilyMember',
        column: col('NumMesa', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'SeatingTable',
        constraint: 'SeatingTable_number_key',
        columns: ['number'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
