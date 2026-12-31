# Breakday deploy

[![CI](https://github.com/UseBreakday/breakday-deploy/actions/workflows/ci.yml/badge.svg)](https://github.com/UseBreakday/breakday-deploy/actions/workflows/ci.yml)
![Render Blueprint](https://img.shields.io/badge/Render-Blueprint-6E46E7)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED)
![Playwright 1.66](https://img.shields.io/badge/Playwright-1.66-2EAD33)
![network Testnet](https://img.shields.io/badge/network-Testnet-007ACC)
[![license MIT](https://img.shields.io/badge/license-MIT-70A500)](LICENSE)

Runs all of Breakday on your computer, tests it from start to finish, and puts it online.

> **Testnet only.** It uses test money. The contracts haven't been audited, and nothing here can put it on the main network.

## For judges

**A student can undo a panic withdrawal of tuition money.** They ask for their savings early, find another way to pay, and cancel. The original date stands, and the contract enforces it even without our website.

**Approve once and Breakday saves for you, daily or weekly.** You approve the total up front, and the money can only go into your own vault. [Contract](https://github.com/UseBreakday/breakday-contract/tree/main/contracts/autosave) · [One saving on Testnet, start to finish](https://github.com/UseBreakday/breakday-contract/actions/workflows/autosave-testnet.yml). In the app, connect a wallet and open a vault to set it up.

**[Try it on Stellar Testnet](https://usedaybreak.org/judge/#live)**: one click, no wallet, about three minutes.

| Criterion | What to check | Proof |
| --- | --- | --- |
| Working product (30) | Create, request early, cancel, withdraw at maturity | [Live run](https://usedaybreak.org/judge/#live) · [App](https://usedaybreak.org) · [100-second demo](https://usedaybreak.org/full-orbit.mp4) |
| Innovation (25) | An early request waits up to 48 hours and can be taken back. The owner picks the rule before depositing | [Rules](#full-orbit-review) · [Contract](https://github.com/UseBreakday/breakday-contract/blob/a2c654fca54dd2a9775708ba3e08dbb41a5fc71a/contracts/vaults/src/lib.rs) |
| Market fit (25) | Students and renters who save for a fixed bill, starting with Nigeria and Ghana. Demand is not yet proven | [Why this, pilot numbers and next test](VERIFICATION.md#why-test-cancellation) |
| Code quality (20) | Contract tests, app tests, and a full Testnet journey in CI | [Contract](https://github.com/UseBreakday/breakday-contract/actions/workflows/ci.yml) · [Backend](https://github.com/UseBreakday/breakday-backend/actions/workflows/ci.yml) · [Frontend](https://github.com/UseBreakday/breakday-frontend/actions/workflows/ci.yml) · [Journey](https://github.com/UseBreakday/breakday-deploy/actions/workflows/ci.yml) |

### How it differs

| | If you want the money early | Who can receive it |
| --- | --- | --- |
| Fixed-date lock, such as PiggyVest SafeLock | [Not possible before maturity](https://piggyvest.com/faq) | The saver |
| Habit stake, such as [StakeHabit](https://github.com/chainsmt/stakehabit) | A different goal: money is staked on a daily habit | The player who wins |
| Breakday Wait vault | Ask, then wait up to 48 hours. Cancel any time while waiting | Only the owner |

Breakday runs on test money, pays no interest and has not been audited.

## Full Orbit review

**[Verification guide](VERIFICATION.md)** · [Run two vaults on Stellar Testnet](https://usedaybreak.org/judge/#live) · [Try cancellation locally](https://usedaybreak.org/judge/)

Breakday lets students and renters choose how they can access savings before they deposit. A tuition saver who requests money for a repair can change their mind and keep the original due date. Soroban enforces the rule even outside the website.

[Try the app](https://usedaybreak.org) · [100-second demo](https://usedaybreak.org/full-orbit.mp4) · [Captions](https://usedaybreak.org/full-orbit.srt) · [Verify the payout](https://usedaybreak.org/proof.html)

1. **Explore a sample.** Select Explore demo → School fees → Ask to open it early → Keep it shut. Confirm the date returns. This Emergency sample also permits a separate one-time share of up to 25%. Only the sample can skip time.
2. **Verify a different vault.** Select Verify on Stellar on the proof page. Five Horizon receipts cover the same Wait vault from creation to payout. A read-only Soroban simulation checks the final state. No wallet or keys needed. The short maturity tested a real ledger deadline, not a full 48-hour wait.
3. **Inspect the rules.** The [current Rust contract](https://github.com/UseBreakday/breakday-contract/blob/a2c654fca54dd2a9775708ba3e08dbb41a5fc71a/contracts/vaults/src/lib.rs) requires owner authorization for early requests, cancellation, withdrawals and opening. Friends can encourage or contribute without acquiring withdrawal rights. The [contract tests](https://github.com/UseBreakday/breakday-contract/blob/a2c654fca54dd2a9775708ba3e08dbb41a5fc71a/contracts/vaults/src/test.rs) cover signatures, cancellation just before release, single payout and balance conservation.

| Rule | Before the chosen date |
| --- | --- |
| Flexible | Withdraw immediately. |
| Wait | Request the balance. Cancel while pending or sign to withdraw when the earlier of 48 hours and maturity arrives. |
| Emergency | Use one predefined share of 10%, 25% or 50%, or request the full balance with a wait. |
| Strict | No early withdrawal. |

### How to run

With Git, Docker Compose v2 and OpenSSL installed, run the following in a new directory. The startup script generates the local configuration. Visit http://localhost:4173 and choose Explore demo.

```sh
git clone https://github.com/UseBreakday/breakday-deploy
cd breakday-deploy
./start.sh
```

To verify the public receipts independently with Node 22+, run `npm ci && node scripts/verify-vault.mjs` in this repo. The script checks the Testnet transaction hashes against decoded envelopes, source account, method, parameters, contract, success and ledger numbers. It then reads the closed vault. Nothing is signed or submitted. A reset or unavailable network can prevent verification.

### Evidence and limitations

- The [live pilot counter](https://usedaybreak.org/api/v1/founding) reports enrolled wallets. See the [dated pilot results](VERIFICATION.md#why-test-cancellation) for enrollment, top-ups and feedback. Multiple wallets can belong to one person. We have yet to establish retention or demand for cancellation. The team’s payout test is separate.
- Bank and Mobile Money flows are simulations. Only test USDC moves on Stellar. The CI phone tests use emulation. An independent audit remains outstanding. Vault names and amounts are public. Use generic names.
- Full Orbit work is traceable through [frontend history](https://github.com/UseBreakday/breakday-frontend/commits/main/), [backend history](https://github.com/UseBreakday/breakday-backend/commits/main/), [contract history](https://github.com/UseBreakday/breakday-contract/commits/a2c654fca54dd2a9775708ba3e08dbb41a5fc71a/) and [deployment history](https://github.com/UseBreakday/breakday-deploy/commits/main/). The Docker build uses the revisions in [versions.env](versions.env). AI assisted development, testing, documentation and narration.
- Check the latest [frontend tests](https://github.com/UseBreakday/breakday-frontend/actions/workflows/ci.yml), [backend tests](https://github.com/UseBreakday/breakday-backend/actions/runs/52343886313), [Rust tests](https://github.com/UseBreakday/breakday-contract/actions/runs/52115287224) and [Docker Testnet journey](https://github.com/UseBreakday/breakday-deploy/actions/workflows/ci.yml).

### Five-minute volunteer test

Use **Explore demo** at [usedaybreak.org](https://usedaybreak.org). No sign-up or personal funds are needed. Please try the tasks before reading the walkthrough below.

1. Imagine tuition is due next term. Find School fees and add a small sample deposit.
2. You need the entire balance sooner. Try requesting access. When would the full amount be available?
3. You found another way to cover the expense. Try keeping the money saved. What happened to the date?

[Email your observations](mailto:hello@usedaybreak.org?subject=Breakday%20usability%20feedback) to hello@usedaybreak.org. For each task, say whether you finished alone, needed help or got stuck. Include your answers, what confused you and whether you would use this for a real bill. Mention whether you used a phone or computer. Never include keys, wallet addresses, real balances or personal documents. Email reveals your sender address. Participation is voluntary and quoting you publicly requires separate permission.

### Verified payout from one waiting vault

27 December 2026 · Stellar Testnet · Direct contract calls with a disposable wallet. A short opening time allowed the test to run on the actual ledger clock. The public date picker was not used.

Contract `CCILSO3W3TLQHSCKO23IOR75WZUMI7ALKVVWF55ZIRI7PXABMOZHVT5G`  
Owner `GAQ3VIECYEJ7NAFK7KAJPU3BDRQKONBK5CP5XV6JCLE5CSQHGGS7HDRM` · Vault 0 · Scheduled opening 13:51:35 UTC

| UTC | Action in test USDC | Ledger |
| --- | --- | --- |
| 13:49:15 | [Create and deposit 5](https://stellar.expert/explorer/testnet/tx/31d95d68792b00926352631f946cc281a80fdfd90195fe906d048c2fca48d0c0) | 6471139 |
| 13:49:25 | [Deposit 2](https://stellar.expert/explorer/testnet/tx/fb5e0f8424bcbded252dd87be44a3db6b835961b94150e63d7bb1ebe360cdd0f) | 6471141 |
| 13:49:40 | [Request early access](https://stellar.expert/explorer/testnet/tx/88ed55841682e9c49b1d5267e23cc8a8c48888a9cd10875727b7965e42683023) | 6471144 |
| 13:49:50 | [Cancel request](https://stellar.expert/explorer/testnet/tx/6c8ca49c4299dd1b8c02e3f7d0a3272374561d19e9301d4945d0f36396c73018) | 6471146 |
| 13:51:55 | [Withdraw 7 at maturity](https://stellar.expert/explorer/testnet/tx/70d05318c098d2b7fb10d902b5de499320310ff4ef8c3ee402564fa6b809faf6) | 6471171 |

Before requesting access, an unsigned opening simulation returned StillShut (error 5). No failed transaction was broadcast. The request was capped at the original maturity because less than 48 hours remained. After cancellation, the pending request was empty and 7 remained locked. After payout the same vault was closed with zero balance. The owner’s test USDC balance went from 10 to 3 and back to 10. Testnet records may expire.

## Try a waiting vault

Open [Breakday](https://usedaybreak.org) and choose **Explore demo**. Open School fees, request early access and cancel with **Keep it shut**. The original opening date returns. Request again and skip two days to see the payout. Only the sample can skip time. Its emergency share is a separate feature.

[Follow the Testnet receipts](https://usedaybreak.org/proof.html) for the December 27 tuition example. The deposits, early request, cancellation and payout are five ledger entries for one Wait vault. The rejected opening was simulated. Testnet can reset.

| Component | Source |
| --- | --- |
| Wallet, weekly saving insights and UI | [Frontend](https://github.com/UseBreakday/breakday-frontend) |
| History and reminders | [Backend](https://github.com/UseBreakday/breakday-backend) |
| Withdrawal rules and authorization tests | [Contracts](https://github.com/UseBreakday/breakday-contract) |
| Local integration and contract IDs | [Pinned versions](versions.env) |

### Reproduce a full payout on Testnet

Use a new test wallet you can access again. Keep credentials off recordings. Create a waiting vault with the earliest supported future date. Record the contract ID, vault ID, owner, opening time and both deposit hashes. Confirm the displayed balance after reloading. Before maturity, verify that immediate opening is unavailable, request early access, refresh and cancel. Record the restored date. After maturity, sign the withdrawal once and check the same vault is closed, its balance is zero and the owner received the full amount. Record the payout hash. Never change the device clock to simulate ledger time.

### Usability study

Recruit consenting students and renters separately. Use sample funds first. Ask each person to save towards tuition or rent, explain when the money becomes available, request access, then decide whether to cancel. Avoid coaching until they finish. Ask what they expected, what surprised them and when a wait would be harmful.

Record anonymous task counts, time, help needed and comprehension. Separate sample sessions from signed Testnet sessions. Report cancellations out of requests and successful deposits out of attempts. Include sample size and dates. Never collect keys, identifiers or balances. Obtain separate consent before quoting anyone. A short usability study cannot establish long-term saving outcomes.

## Simulated transfers and the Founding 100

The website lets people try deposits and withdrawals shown in NGN, USD or GHS. No bank or Mobile Money payment happens, and only test USDC moves. People can also join the [Founding 100](https://usedaybreak.org/#founding), a group of early testers whose totals are public and carry no names.

## How the parts fit

```mermaid
flowchart LR
  P[Person] --> W[Website]
  P --> K[Their wallet app or passkey]
  K -->|approves| W
  W -->|save, open| C[Two contracts on Stellar]
  W -->|/api| B[Backend]
  B -->|reads only| C
  B --> D[(Database)]
  B -->|email| F[Friend]
  B -->|notifications| P
```

Savings only ever move between people's wallets and the contracts, and people can also send USDC to another wallet. They approve each one themselves. The backend can't touch any of it. If the backend stops, people can still save and open their vaults.

## Run it on your computer

You need [Docker](https://docs.docker.com/get-docker/), and Git.

```bash
git clone https://github.com/UseBreakday/breakday-deploy
cd breakday-deploy
./start.sh
```

Then open http://localhost:4173. The first start takes a few minutes. Emails are printed instead of sent:

```bash
./compose.sh logs --follow backend
./compose.sh down              # stop, and keep the data
./compose.sh down --volumes    # stop, and erase the data
```

`versions.env` holds the exact versions that were tested together.

## Put it online

The Testnet app is at **https://usedaybreak.org**. One [Render](https://render.com) account runs the website, the backend and the database. Never paste a key into a chat, an issue or a file in this repo.

1. **Start it.** In Render, choose **New**, then **Blueprint**, and pick this repo. It asks for `MAIL_API_KEY` and `MAIL_FROM`, and makes all the other keys itself. To start without emails, set `MAIL_PROVIDER` to `off` in `render.yaml` first and leave both empty: the website then says friends are coming soon.
2. **Check the addresses.** If Render gives the services other addresses than the ones in `render.yaml`, correct `WEB_URL` and the `/api/*` route there.
3. **Check it works.**

   ```bash
   npm ci
   npm run check -- https://usedaybreak.org
   ```

### Emails

1. In [Resend](https://resend.com), add a domain you own and follow its steps to verify it. Then make an API key that can only send. Without your own domain, Resend only delivers to your own address, which is enough for a first try.
2. In Render, open **breakday-backend**, then **Environment**, and fill in `MAIL_API_KEY` and `MAIL_FROM`, such as `Breakday <hello@yourdomain.com>`. Founding 100 feedback is sent to `FEEDBACK_EMAIL`, which `render.yaml` sets to `hello@usedaybreak.org`. Change it for your own copy.
3. Make sure `MAIL_PROVIDER` is `resend`. Friends and reminders appear on the website by themselves.

### Notifications

Render makes `PUSH_KEY` by itself, and there is nothing to sign up for. Keep it the same for good: a new key turns notifications off for everyone until they turn them on again. On the free plan they can be late, because the backend sleeps.

### Watch it

On a paid plan, add a repository variable on GitHub called `SITE_URL` with the website's address. The checks then run about every 30 minutes, and GitHub emails you when one fails. On the free plan, leave this off: it keeps the backend awake and uses up the free hours that all your services share.

### Vercel instead

The website also runs on [Vercel](https://vercel.com). Import `breakday-frontend`, then add this to its `vercel.json`, set `VITE_API_URL` to `/api`, and change `WEB_URL` in `render.yaml` to the Vercel address:

```json
"rewrites": [{ "source": "/api/:path*", "destination": "https://breakday-backend.onrender.com/:path*" }]
```

### Before people rely on it

`render.yaml` starts on Render's free plan, so trying it costs nothing. That plan has [limits](https://render.com/docs/free) that matter here:

- **The backend sleeps** after 15 minutes without visitors. While it sleeps, no emails go out. It catches up when someone next visits, so a friend could hear late.
- **The database expires** after 30 days, and is deleted unless you upgrade.

Move both to a paid plan before anyone depends on the emails.

Request limits count each visitor's address. `TRUSTED_PROXIES` is 3 because that was measured through the website on Render. Measure it again after moving to another host: `x-ratelimit-remaining` should fall by exactly one each time the same visitor asks. The limits are looser for anyone who calls the backend's own address directly, so the limits on invitations and messages are kept in the database instead.

### Turn on automatic saving

The backend pays the small network fee for each saving from its own Testnet account.

1. Make a new account for it in [Stellar Lab](https://lab.stellar.org/account/create): generate a keypair on Testnet and fund it with Friendbot. Never use one that has held real money.
2. In Render, open **breakday-backend**, then **Environment**. Put the secret key in `KEEPER_SECRET`, check that `AUTO_CONTRACT_ID` matches `render.yaml`, and save.

The Auto-save card appears on a vault's page once both are set.

## What the tests cover

`npm run journey` uses the real website, the real backend and the real contract, with a new throwaway wallet each time. It locks a vault, invites a friend, asks to open early, reads the friend's message, and keeps the vault shut. It also adds money, sets a saving plan, saves with a group, lets someone else add money, and gives a gift. Then it erases everything. To run it yourself:

```bash
WEB_MODE=test ./start.sh
npm ci && npx playwright install chromium
npm run journey
```

It doesn't cover real wallets, joining with a passkey, notifications or real email delivery. The website's own tests cover passkeys with a simulated device. Try all four by hand before inviting anyone.

## When something goes wrong

| What you see | What to do |
|---|---|
| The website works, but friends don't | Open `/api/readyz` on your site. Then read the backend's logs in Render |
| `ok` is `false` in `/readyz` | It's catching up with Stellar. Give it a few minutes |
| `gapBeforeLedger` has a number | It was off for too long, and some history is missing. Vaults and new messages aren't affected |
| The logs say Testnet may have been reset | Deploy a new contract, put its address in every repo, and start with an empty database |
| A new version broke something | In Render, open the last deploy that worked and roll back to it |
| A key may have leaked | Change it where it came from, then in Render. For `EMAIL_ENCRYPTION_KEY`, put the new one in front as `2:newkey,1:oldkey`, so old data still opens |

Back up `EMAIL_ENCRYPTION_KEY` in a password manager. Without it, saved emails and names can't be read again.

## Main network

Not yet, on purpose. The website and the backend refuse to start on it. Real money needs an outside audit of the contracts and the passkey wallet, legal advice, a trial with small limits, and a plan for problems.

## The other parts

- [breakday-contract](https://github.com/UseBreakday/breakday-contract): the lock
- [breakday-frontend](https://github.com/UseBreakday/breakday-frontend): the web app
- [breakday-backend](https://github.com/UseBreakday/breakday-backend): messages, reminders and history

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## Design

Breakday's UI was designed by [DesignByDami](https://github.com/DesignByDami).

## Research and testing

Research and testing by [zbpchocolate-ship-it](https://github.com/zbpchocolate-ship-it).

## Licence

[MIT](LICENSE)
