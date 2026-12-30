# Verify Breakday on Stellar

**Can a saver undo a decision to spend tuition money?** A student needs a laptop repair. They request their savings, find a cheaper solution the next day and cancel. The original tuition date should still hold, even if they bypass the website.

| Time | Try it | What you can verify |
|---|---|---|
| 45 seconds | [Practice without a wallet](https://usedaybreak.org/judge/) | Create a Two-day wait vault → request early access → cancel → advance 48 hours → withdraw. The withdrawal stays blocked. Go to the goal date and withdraw again. This is a local model. |
| 100 seconds | [Watch the walkthrough](https://usedaybreak.org/full-orbit.mp4) · [Captions](https://usedaybreak.org/full-orbit.srt) | See the app and the recorded evidence. |
| About 3 minutes | [Start a live Testnet run](https://usedaybreak.org/judge/#live) | Click once and keep the tab open. A disposable account signs test transactions. No personal wallet or real money is needed. |
| Read only | [Verify five recorded receipts](https://usedaybreak.org/proof.html) | Check a separate vault from creation through payout. Use the command below to inspect its decoded calls. |

## What to look for in the live run

**Emergency vault.** Save 4 test USDC for seven days. Requesting the full balance moves eligibility to about 48 hours away. Cancelling restores the seven-day date. Immediate full withdrawal fails. A separate one-time 25% withdrawal pays 1 and leaves 3 locked. A second attempt fails.

**Wait vault.** Save 5 and add 2. Withdrawal before the 90-second maturity fails. After the deadline the owner receives 7, the vault closes and a second payout fails. This exercises a real deadline. The first vault checks the 48-hour timestamp without waiting two days.

### Team run · 30 December 2026

Each link opens a successful transaction on Stellar Testnet. All eight share a source account. The emergency opening date moved from 6 January to 1 January UTC and back to 6 January.

| Action | Ledger | UTC |
|---|---:|---|
| [Fund test USDC](https://stellar.expert/explorer/testnet/tx/928ccba583d792a773a22e47238eda7c6682b5e26499c0446614262a032092d3) | 6525233 | 16:57:07 |
| [Create Emergency](https://stellar.expert/explorer/testnet/tx/251c931e40c4fe809594e523fb62e82dcddc7397aaa664ef2f5ec6ea613b0ea1) | 6525234 | 16:57:12 |
| [Request early access](https://stellar.expert/explorer/testnet/tx/b49703f9ef40e89c867f6a1642ae26b0eb360c5f20e460f31a67b5eb82f3a876) | 6525235 | 16:57:17 |
| [Cancel](https://stellar.expert/explorer/testnet/tx/4b19c116c22658a915405ed92fa720b45378bbe3812c4a578c121bf6d9befdd9) | 6525236 | 16:57:22 |
| [Take 1](https://stellar.expert/explorer/testnet/tx/1d10d9bcea33df587ec2bf715bbcbf74f79ec53291a8b174b4974b48b01f9277) | 6525237 | 16:57:27 |
| [Create Wait](https://stellar.expert/explorer/testnet/tx/a3dcb671ba4c4e8bdf30b5c0c7c34a97e3b3566768752a44a34de8aac786cea8) | 6525238 | 16:57:32 |
| [Add 2](https://stellar.expert/explorer/testnet/tx/4bd11a1107c443a200c36d146eddc9ef2d6365bd5e76d77abbf4519ca6ea6d36) | 6525239 | 16:57:37 |
| [Withdraw 7](https://stellar.expert/explorer/testnet/tx/81957c47ef6bd8331ae7c9732388e30e976c0e2618f8d700b6a8c4768e079682) | 6525258 | 16:59:12 |

The four blocked calls are **unsigned Soroban simulations**. The [runner](https://github.com/UseBreakday/breakday-frontend/blob/main/src/live-run.ts) checks the contract errors in order. It expects #5 after cancellation, #14 for a second share, #5 before maturity and #7 after closure. A connection failure cannot satisfy these checks. Simulations have no transaction hash.

Friendbot, a test USDC quote, an accurate device clock and Stellar services are required. A retry uses a new account. The temporary key stays in memory and remaining test funds are abandoned. Testnet resets or history limits may make old receipts unavailable. No run enrolls a participant in Founding 100.

## Where the rules live

```mermaid
flowchart TD
  A["Saver or demo signer"] -->|"authorizes"| B["Frontend · vault actions"]
  B -->|"signed calls via Stellar RPC"| C["Soroban · vault contract"]
  C -->|"holds and transfers"| D["Test USDC"]
  C -->|"public events"| E["Backend · index and pilot counters"]
  E -->|"history and participation"| B
  F["Deploy · pinned revisions and CI"] -.-> B
  F -.-> E
  F -.->|"checks deployed code"| C
```

- [Frontend](https://github.com/UseBreakday/breakday-frontend/blob/main/src/chain.ts) builds transactions and reads vault state. The live runner uses the same adapter.
- [Rust contract](https://github.com/UseBreakday/breakday-contract/blob/a2c654fca54dd2a9775708ba3e08dbb41a5fc71a/contracts/vaults/src/lib.rs#L386-L490) checks authority, ledger time and remaining balance. A friend can contribute without gaining withdrawal rights. The backend cannot approve a payout.
- [Backend](https://github.com/UseBreakday/breakday-backend/blob/main/src/founding.ts) aggregates campaign activity. [Deployment pins](versions.env) identify the app revisions, contract addresses and expected Wasm hashes.
- [Contract tests](https://github.com/UseBreakday/breakday-contract/blob/main/contracts/vaults/src/test.rs) cover the two-day wait, last-second cancellation, Strict access, one-time emergency share and single payout.

## Reproduce the checks

With Git and Node 22+, verify both recordings without a wallet. The first command after installation checks the eight receipts above and reads both vaults. The second checks the separate 27 December Wait vault.

```sh
git clone https://github.com/UseBreakday/breakday-deploy
cd breakday-deploy
npm ci
node scripts/verify-vault.mjs --review
node scripts/verify-vault.mjs
```

For 27 December, expect this sequence. create → deposit → ask_early → cancel_early → open. The [verifier](scripts/verify-vault.mjs) decodes transaction envelopes, checks the source, contract, arguments, hashes and ledgers, then reads vault 0. Expect 7 test USDC saved, zero remaining and closed. Its short maturity alone cannot demonstrate a two-day shift.

With Docker Compose v2 and OpenSSL, run `./start.sh` here, open [localhost](http://localhost:4173/judge/) and stop with `./compose.sh down`. For the opt-in browser test, run these commands from a separate directory:

```sh
git clone https://github.com/UseBreakday/breakday-frontend
cd breakday-frontend
npm ci
npx playwright install chromium
BREAKDAY_LIVE_RUN=1 npx playwright test testnet-review --project=computer -g 'optional live'
```

### Test evidence

| Suite | Reproducible baseline | Latest |
|---|---|---|
| Frontend | [97 unit and 176 browser cases before the live runner](https://github.com/UseBreakday/breakday-frontend/actions/runs/52563496112) | [CI](https://github.com/UseBreakday/breakday-frontend/actions/workflows/ci.yml) |
| Backend | [117 standard tests](https://github.com/UseBreakday/breakday-backend/actions/runs/52343886313), excluding the separately invoked live tests | [CI](https://github.com/UseBreakday/breakday-backend/actions) |
| Soroban | [43 Rust tests across two contracts](https://github.com/UseBreakday/breakday-contract/actions/runs/52115287224) | [CI](https://github.com/UseBreakday/breakday-contract/actions) |
| Deployment | [Docker journey with Testnet signing and contract checks](https://github.com/UseBreakday/breakday-deploy/actions/runs/52536206810) | [CI](https://github.com/UseBreakday/breakday-deploy/actions) |

Browser counts include desktop and phone emulation. The new [review tests](https://github.com/UseBreakday/breakday-frontend/blob/main/tests/e2e/testnet-review.spec.ts) cover failed network access and voluntary feedback on both. The live two-vault run is opt-in and separate from normal CI.

## Why test cancellation?

In a [study of withdrawal restrictions](https://www.nber.org/papers/w21474), participants allocated more to the most restrictive commitment account when rates were equal. [Research summarized by J-PAL](https://www.povertyactionlab.org/sites/default/files/publication/FORUM2.pdf#page=18) also examined separate accounts for goals such as education in Ghana. These findings motivate testing a named goal with a rule the saver chooses. Whether a reversible 48-hour pause works for tuition and rent is still an open question.

[PiggyVest SafeLock](https://www.piggyvest.com/safelock) illustrates saving to a fixed date. [Cowrywise](https://help.cowrywise.com/en/articles/1624208-types-of-savings-plans-on-cowrywise) describes separate regular and emergency plans. Breakday asks whether a student or renter could keep one goal intact by choosing the rules up front. A saver can reserve a limited emergency share and still have time to reconsider a full withdrawal. Soroban enforces those choices on the same vault.

[Founding 100 counters](https://usedaybreak.org/api/v1/founding) on 30 December 2026 showed 13 enrolled wallets, 7 active, 2 with multiple vaults, 1 with a top-up and 2 feedback responses. No enrolled wallet had requested early access, cancelled or finished. Wallets cannot establish unique people, country or retention. Team demonstrations are separate. No public testimonials are claimed.

**Next test in Nigeria and Ghana.** Ask volunteers to request and cancel without coaching, then explain the opening date. Record how many tried, how many restored the date unaided and how many predicted it correctly. Count failed attempts too. Private email is voluntary and separate from the wallet counters. Request explicit permission before publishing any quote.

**Limits.** Testnet only. Bank and Mobile Money screens simulate fiat transfers. Vault names and amounts are public. Use generic names. No independent audit, production readiness or investment return is claimed. AI assisted implementation, tests, documentation and narration.
