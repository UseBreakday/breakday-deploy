# Breakday deploy

[![CI](https://github.com/UseBreakday/breakday-deploy/actions/workflows/ci.yml/badge.svg)](https://github.com/UseBreakday/breakday-deploy/actions/workflows/ci.yml)
![Render Blueprint](https://img.shields.io/badge/Render-Blueprint-6E46E7)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED)
![Playwright 1.66](https://img.shields.io/badge/Playwright-1.66-2EAD33)
![network Testnet](https://img.shields.io/badge/network-Testnet-007ACC)
[![license MIT](https://img.shields.io/badge/license-MIT-70A500)](LICENSE)

Runs all of Breakday on your computer, tests it from start to finish, and puts it online.

> **Testnet only.** It uses test money. The contracts haven't been audited, and nothing here can put it on the main network.

## Try a waiting vault

Open [Breakday](https://usedaybreak.org) and choose **Try demo**. Open School fees, request early access and cancel with **Keep it shut**. The original opening date returns. Request again and skip two days to see the payout. Only the sample can skip time. Its emergency share is a separate feature.

[Follow the Testnet receipts](https://usedaybreak.org/proof.html) for the December 27 tuition example. The two deposits, early request and cancellation are ledger entries. The rejection was simulated. The older payout is from a different vault. Testnet can reset.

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
2. In Render, open **breakday-backend**, then **Environment**, and fill in `MAIL_API_KEY` and `MAIL_FROM`, such as `Breakday <hello@yourdomain.com>`.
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

## Licence

[MIT](LICENSE)
