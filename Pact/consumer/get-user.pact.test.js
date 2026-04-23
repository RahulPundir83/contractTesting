/**
 * Consumer pact test (Step 2)
 *
 * Flow in plain language:
 * 1. We describe one HTTP call we care about (GET /users/1) and the response we expect.
 * 2. Pact starts a temporary mock server that behaves exactly that way.
 * 3. Our code calls that mock (with Axios), like a real API client would.
 * 4. If the call matches what we described, Pact writes a JSON contract under ../pacts/.
 */

const path = require("path");
const assert = require("assert");
const axios = require("axios");
const { PactV3, MatchersV3 } = require("@pact-foundation/pact");

// Names appear inside the generated pact file — they label who is calling whom.
const consumer = "WebApp";
const provider = "UserService";

describe("User API — consumer contract", () => {
  it("GET /users/1 returns a user", async () => {
    const pact = new PactV3({
      dir: path.resolve(__dirname, "..", "pacts"),
      consumer,
      provider,
    });

    await pact
      .given("user with id 1 exists")
      .uponReceiving("a request for user 1")
      .withRequest({
        method: "GET",
        path: "/users/1",
        headers: { Accept: "application/json" },
      })
      .willRespondWith({
        status: 200,
        headers: { "Content-Type": "application/json" },
        body: {
          id: MatchersV3.like(1),
          name: MatchersV3.like("Ada"),
        },
      })
      .executeTest(async (mockServer) => {
        const res = await axios.get(`${mockServer.url}/users/1`, {
          headers: { Accept: "application/json" },
          validateStatus: () => true,
        });

        assert.strictEqual(res.status, 200, `expected status 200, got ${res.status}`);
        assert.strictEqual(res.data.id, 1);
        assert.strictEqual(res.data.name, "Ada");
      });
  });
});
