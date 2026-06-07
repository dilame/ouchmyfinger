import 'graphile-config';
import { makePgService } from '@dataplan/pg/adaptors/pg';
import { PostGraphileAmberPreset } from 'postgraphile/presets/amber';
import { PostGraphileConnectionFilterPreset } from 'postgraphile-plugin-connection-filter';
import { PgAggregatesPreset } from '@graphile/pg-aggregates';
import { PgManyToManyPreset } from '@graphile-contrib/pg-many-to-many';
import { PgOmitArchivedPlugin } from '@graphile-contrib/pg-omit-archived';
import PersistedPlugin from '@grafserv/persisted';
import { PgSimplifyInflectionPreset } from '@graphile/simplify-inflection';
import { makeJSONPgSmartTagsPlugin } from 'postgraphile/utils';

const assetGraphileTags = makeJSONPgSmartTagsPlugin({
  version: 1,
  config: {
    procedure: {
      'app_api.asset__my_wallet': {
        tags: {
          behavior: ['+queryField', '+order', '+resource:connection:backwards'],
        },
      },
    },
  },
});

const preset: GraphileConfig.Preset = {
  extends: [
    PostGraphileAmberPreset,
    PgSimplifyInflectionPreset,
    PostGraphileConnectionFilterPreset,
    PgAggregatesPreset,
    PgManyToManyPreset,
  ],
  plugins: [PersistedPlugin.default, PgOmitArchivedPlugin, assetGraphileTags],
  pgServices: [
    makePgService({
      connectionString: process.env['DATABASE_URL'] ?? 'postgres://postgres@127.0.0.1:5432/ouchmyfinger_repro',
      superuserConnectionString:
        process.env['SUPERUSER_DATABASE_URL'] ?? process.env['DATABASE_URL'] ?? 'postgres://postgres@127.0.0.1:5432/ouchmyfinger_repro',
      schemas: ['app', 'asset', 'app_api'],
    }),
  ],
  schema: {
    defaultBehavior: '-mutationField -queryField',
    connectionFilterAllowNullInput: true,
    connectionFilterAllowEmptyObjectInput: true,
  },
  grafserv: {
    host: process.env['HOST'] ?? '127.0.0.1',
    port: Number(process.env['PORT'] ?? 5678),
    allowUnpersistedOperation: true,
    watch: false,
  },
};

export default preset;
