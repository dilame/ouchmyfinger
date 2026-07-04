import 'graphile-config';
import { makePgService } from '@dataplan/pg/adaptors/pg';
import { PgManyToManyPreset } from '@graphile-contrib/pg-many-to-many';
import { makeJSONPgSmartTagsPlugin } from 'postgraphile/utils';
import { PostGraphileAmberPreset } from 'postgraphile/presets/amber';

const mode = process.env['REPRO_MODE'] ?? 'bad';

const polymorphismTags = makeJSONPgSmartTagsPlugin({
  version: 1,
  config: {
    class: {
      'app.event': {
        tags: {
          interface: 'mode:relational type:code',
          type: ['created references:event__created'],
        },
      },
      ...(mode === 'good'
        ? {
            'app.session': {
              constraint: {
                session_current_event_id_fkey: {
                  tags: {
                    // Keeps session.currentEvent; suppresses only the backward
                    // event -> session relation for many-to-many discovery.
                    backwardBehavior: '-manyToMany',
                  },
                },
              },
            },
          }
        : {}),
    },
  },
});

const preset: GraphileConfig.Preset = {
  extends: [PostGraphileAmberPreset, PgManyToManyPreset],
  plugins: [polymorphismTags],
  pgServices: [
    makePgService({
      connectionString:
        process.env['DATABASE_URL'] ??
        'postgres://postgres@127.0.0.1:5432/ouchmyfinger_repro',
      schemas: ['app'],
    }),
  ],
  schema: {
    defaultBehavior: '-mutationField -queryField +select',
  },
  grafserv: {
    host: process.env['HOST'] ?? '127.0.0.1',
    port: Number(process.env['PORT'] ?? 5678),
    allowUnpersistedOperation: true,
    watch: false,
  },
};

export default preset;
