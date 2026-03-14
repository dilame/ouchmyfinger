import express from 'express';
import { grafserv } from 'postgraphile/grafserv/express/v4';
import { postgraphile } from 'postgraphile';
import preset from './graphile.config.ts';

const app = express();
const pgl = postgraphile(preset);
const resolvedPreset = pgl.getResolvedPreset();
const serv = pgl.createServ(grafserv);
const port = resolvedPreset.grafserv?.port ?? 5678;
const host = resolvedPreset.grafserv?.host ?? '127.0.0.1';
const server = app.listen(port, host, () => {
  console.log(`Server running on http://${host}:${port}/`);
});
serv.addTo(app, server);
