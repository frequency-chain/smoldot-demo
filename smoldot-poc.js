import * as smoldot from "smoldot";
import { readFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const chainSpec = readFileSync(
  join(__dirname, "chain-specs/westend.json"),
  "utf8"
);
const client = smoldot.start({ maxLogLevel: 2, enableCurrentTask: true });
const chain = await client.addChain({ 
  chainSpec, 
  disableJsonRpc: false,
  potentialRelayChains: []
});

const followReqId = 1001;

chain.sendJsonRpc(
  JSON.stringify({ jsonrpc: "2.0", id: 2, method: "system_health", params: [] })
);

chain.sendJsonRpc(
  JSON.stringify({
    jsonrpc: "2.0",
    id: followReqId,
    method: "chainHead_v1_follow",
    params: [false ],
  })
);

let subId = null;

let running = true;

while (running) {
  const response = await chain.nextJsonRpcResponse();
  let msg = null;

  try {
    msg = JSON.parse(response);
    console.log("   Response:", msg);

    if (msg.id === 2) {
      console.log("health:", msg.result); 
    }
  } catch (error) {
    console.log("   Unexpected response:", response);
    continue;
  }

  if ((msg.id === followReqId || msg.id === 1003) && msg.result && !subId) {
    subId = msg.result;
    console.log("✅ follow subscription:", subId);
    continue;
  }

  if ((msg.method == "chainHead_v1_followEvent" && msg.params)) {
    const { subscription, result } = msg.params;
    if (subscription !== subId) continue;

    console.log("   Result:", result);

    switch (result.event) {
      case "initialized":
        console.log("finalizedBlockHashes at", result.finalizedBlockHashes);
        break;
      case "newBlock":
        console.log(
          "🧱 newBlock:",
          result.blockHash,
          "parent:",
          result.parentBlockHash
        );
        break;
      case "bestBlockChanged":
        console.log("bestBlockChanged:", result.bestBlockHash);
        break;
      case "finalized":
        console.log("finalized:", result.finalizedBlockHashes);
        console.log("prunedBlockHashes", result.prunedBlockHashes);
        break;
      case "retracted":
        console.log("↩retracted:", result.blockHash);
        break;
      case "stop":
        console.warn("🛑 subscription stopped by server");
        console.log("Attempting to restart subscription...");
        
        // Try to restart the subscription
        const restartReqId = 1003;
        chain.sendJsonRpc(
          JSON.stringify({
            jsonrpc: "2.0",
            id: restartReqId,
            method: "chainHead_v1_follow",
            params: [false],
          })
        );
        
        // Reset subId to wait for new subscription
        subId = null;
        break;
      default:
        console.log("📨 event:", result.event, result);
    }
  }
}

process.on("SIGINT", async () => {
  console.log("\n🛑 Ctrl+C");
  running = false;

  if (subId) {
    const unfollowReqId = 1002;

    chain.sendJsonRpc(
      JSON.stringify({
        jsonrpc: "2.0",
        id: unfollowReqId,
        method: "chainHead_v1_unfollow",
        params: [subId],
      })
    );

    try {
      const response = await chain.nextJsonRpcResponse();
      const msg = JSON.parse(response);

      if (msg.id === unfollowReqId) {
        console.log("Unfollow successful:", msg.result);
      }
    } catch (error) {
      console.log("   Unfollow failed:", error.message);
    }
  }

  client.terminate();
  console.log("Test complete - shutting down");
});
