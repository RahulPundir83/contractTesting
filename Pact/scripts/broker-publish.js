/**
 * Publishes ./pacts/*.json to the Pact Broker.
 * Uses env PACT_BROKER_BASE_URL (default http://127.0.0.1:9292 for local Docker broker).
 * PactFlow / secured brokers: set PACT_BROKER_TOKEN or username/password env vars.
 */

const { spawnSync } = require("child_process");
const path = require("path");

const root = path.resolve(__dirname, "..");
const brokerBaseUrl = process.env.PACT_BROKER_BASE_URL || "http://127.0.0.1:9292";
const pactBrokerBin = path.join(root, "node_modules", ".bin", "pact-broker");

const args = [
  "publish",
  path.join(root, "pacts"),
  "--broker-base-url",
  brokerBaseUrl,
];

if (process.env.GITHUB_ACTIONS === "true") {
  args.push("--auto-detect-version-properties", "--tag", "ci");
} else {
  args.push(
    "--consumer-app-version",
    process.env.CONSUMER_VERSION || "local-dev",
    "--tag",
    process.env.PACT_CONSUMER_TAG || "dev",
  );
}

if (process.env.PACT_BROKER_TOKEN) {
  args.push("--broker-token", process.env.PACT_BROKER_TOKEN);
}
if (process.env.PACT_BROKER_USERNAME) {
  args.push("--broker-username", process.env.PACT_BROKER_USERNAME);
}
if (process.env.PACT_BROKER_PASSWORD) {
  args.push("--broker-password", process.env.PACT_BROKER_PASSWORD);
}

const result = spawnSync(pactBrokerBin, args, {
  stdio: "inherit",
  env: process.env,
  shell: process.platform === "win32",
});

process.exit(result.status === null ? 1 : result.status);
