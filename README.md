# SMOLDOT Demo

This demo project demonstrates smoldot

## Prerequisites

- Node.js (version 16 or higher)
- npm or yarn

## Installation

Install the project dependencies:

```bash
npm install
```

## Available Scripts

### Run the Proof of Concept
```bash
npm run poc
```

This runs the main smoldot proof-of-concept that:
- Connects to the Polkadot network using the Westend chain specification
- Establishes a `chainHead_v1_follow` subscription to monitor blockchain events
- Automatically restarts the subscription if it gets stopped by the server
- Displays real-time blockchain events including:
  - New blocks
  - Best block changes
  - Finalized blocks
  - Retracted blocks

References
[json-rpc-interface-spec](https://github.com/paritytech/json-rpc-interface-spec)
[json-rpc-docs](https://paritytech.github.io/json-rpc-interface-spec/)
