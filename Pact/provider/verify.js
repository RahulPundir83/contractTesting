/**
 * Provider verification
 *
 * - Without PACT_BROKER_BASE_URL: verifies using the pact JSON file in ../pacts/ (local file flow).
 * - With PACT_BROKER_BASE_URL: fetches the latest consumer pact(s) for this provider from the broker
 *   (CI / team workflow). Optional: publish verification results back to the broker.
 */

const path = require("path");
const { Verifier } = require("@pact-foundation/pact");
const { listen } = require("./server");

const PORT = Number(process.env.PROVIDER_PORT || 4010);
const PROVIDER_NAME = "UserService";

async function main() {
  const server = await listen(PORT);
  const baseUrl = `http://127.0.0.1:${PORT}`;
  const pactFile = path.resolve(__dirname, "..", "pacts", "WebApp-UserService.json");
  const brokerUrl = process.env.PACT_BROKER_BASE_URL;

  const verifierOpts = {
    provider: PROVIDER_NAME,
    providerBaseUrl: baseUrl,
    stateHandlers: {
      "user with id 1 exists": () => Promise.resolve(),
    },
    logLevel: "warn",
  };

  if (brokerUrl) {
    verifierOpts.pactBrokerUrl = brokerUrl;
    if (process.env.PACT_BROKER_TOKEN) {
      verifierOpts.pactBrokerToken = process.env.PACT_BROKER_TOKEN;
    }
    if (process.env.PACT_BROKER_USERNAME) {
      verifierOpts.pactBrokerUsername = process.env.PACT_BROKER_USERNAME;
    }
    if (process.env.PACT_BROKER_PASSWORD) {
      verifierOpts.pactBrokerPassword = process.env.PACT_BROKER_PASSWORD;
    }
    verifierOpts.consumerVersionSelectors = [{ latest: true }];
    verifierOpts.providerVersion =
      process.env.PROVIDER_VERSION || process.env.GITHUB_SHA || "local-dev";
    if (process.env.PACT_PUBLISH_VERIFICATION_RESULTS === "true") {
      verifierOpts.publishVerificationResult = true;
    }
  } else {
    verifierOpts.pactUrls = [pactFile];
  }

  try {
    await new Verifier(verifierOpts).verifyProvider();
    console.log("Pact verification succeeded.");
  } finally {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
