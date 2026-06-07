const graphqlUrl = process.env.GRAPHQL_URL ?? 'http://127.0.0.1:5678/graphql';

async function gql(query) {
  const response = await fetch(graphqlUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  const payload = await response.json().catch(() => null);
  return { status: response.status, payload };
}

function summarize(name, result) {
  const nodes = result.payload?.data?.appApiAssetMyWallet?.nodes;
  return {
    name,
    status: result.status,
    count: Array.isArray(nodes) ? nodes.length : null,
    first: Array.isArray(nodes)
      ? nodes.slice(0, 4).map((node) => ({
          balance: node.balance,
          segment: node.segment?.code,
          currency: node.currency?.code,
        }))
      : null,
    errors: result.payload?.errors?.map((error) => error.message) ?? null,
  };
}

const introspection = await gql(`
  query {
    __schema {
      queryType {
        fields {
          name
          args { name }
        }
      }
    }
  }
`);

if (introspection.payload?.errors) {
  console.error(JSON.stringify({ introspection }, null, 2));
  process.exit(1);
}

const assetFields = introspection.payload.data.__schema.queryType.fields
  .filter((field) => field.name.toLowerCase().includes('wallet'))
  .map((field) => ({ name: field.name, args: field.args.map((arg) => arg.name) }));

const noFilter = await gql(`
  query {
    appApiAssetMyWallet {
      nodes {
        balance
        segment { code }
        currency { code }
      }
    }
  }
`);

const scalarFilter = await gql(`
  query {
    appApiAssetMyWallet(filter: { segmentId: { equalTo: 1 } }) {
      nodes {
        balance
        segment { code }
        currency { code }
      }
    }
  }
`);

const relationFilter = await gql(`
  query {
    appApiAssetMyWallet(filter: { segment: { code: { equalTo: "main" } } }) {
      nodes {
        balance
        segment { code }
        currency { code }
      }
    }
  }
`);

console.log(
  JSON.stringify(
    {
      assetFields,
      results: [
        summarize('noFilter', noFilter),
        summarize('scalarFilter', scalarFilter),
        summarize('relationFilter', relationFilter),
      ],
    },
    null,
    2,
  ),
);
