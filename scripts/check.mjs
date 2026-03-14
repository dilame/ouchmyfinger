const query = {
  query: `query { __schema { queryType { fields { name args { name } } } types { name } } }`,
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

const fields = Object.fromEntries(
  payload.data.__schema.queryType.fields.map((field) => [field.name, field.args.map((arg) => arg.name)]),
);
const types = new Set(payload.data.__schema.types.map((type) => type.name));

console.log(JSON.stringify({
  catalogCategories: fields.catalogCategories ?? null,
  allCatalogCategories: fields.allCatalogCategories ?? null,
  catalogCategoryFilterExists: types.has('CatalogCategoryFilter'),
  offerCampaignFilterExists: types.has('OfferCampaignFilter'),
}, null, 2));
