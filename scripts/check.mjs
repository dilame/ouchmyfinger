const query = {
  query: `query { __schema { queryType { fields { name args { name } } } types { name } } }`,
};

const response = await fetch(process.env.GRAPHQL_URL ?? 'http://127.0.0.1:5678/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(query),
});

const payload = await response.json();
if (!response.ok || payload.errors) {
  console.error(JSON.stringify(payload, null, 2));
  process.exit(1);
}

const fields = Object.fromEntries(
  payload.data.__schema.queryType.fields.map((field) => [field.name, field.args.map((arg) => arg.name)]),
);
const types = new Set(payload.data.__schema.types.map((type) => type.name));

console.log(JSON.stringify({
  inventoryCategories: fields.inventoryCategories ?? null,
  allInventoryCategories: fields.allInventoryCategories ?? null,
  inventoryCategoryFilterExists: types.has('InventoryCategoryFilter'),
  campaignFilterExists: types.has('CampaignFilter'),
}, null, 2));
