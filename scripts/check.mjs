const query = {
  query: `query {
    __schema {
      types {
        kind
        name
        fields { name }
      }
    }
  }`,
};

const response = await fetch(process.env.GRAPHQL_URL ?? 'http://127.0.0.1:5678/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(query),
});

const payload = await response.json().catch(() => null);
if (!response.ok || payload?.errors) {
  console.error(JSON.stringify({ status: response.status, payload }, null, 2));
  process.exit(1);
}

const typeByName = Object.fromEntries(payload.data.__schema.types.map((type) => [type.name, type]));
const event = typeByName.Event;
const eventCreated = typeByName.EventCreated;

console.log(JSON.stringify({
  eventKind: event?.kind ?? null,
  eventFields: event?.fields?.map((field) => field.name).sort() ?? null,
  eventCreatedFields: eventCreated?.fields?.map((field) => field.name).sort() ?? null,
  hasManyToManyLeakOnInterface: Boolean(
    event?.fields?.some((field) => field.name.includes('BySessionCurrentEventIdAnd')),
  ),
}, null, 2));
