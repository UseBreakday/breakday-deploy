import { execFileSync } from 'node:child_process';
import { devices, expect, test } from '@playwright/test';
import { Keypair, TransactionBuilder } from '@stellar/stellar-sdk';

const TESTNET = 'Test SDF Network ; September 2015', CONFIRMED = { timeout: 90_000 };
const letters = () => execFileSync('./compose.sh', ['logs', '--no-log-prefix', '--no-color', 'backend'], { encoding: 'utf8', maxBuffer: 1 << 26 });

test('a saver, their friend, and a vault on Testnet', async ({ page, browser }) => {
  const key = Keypair.random(), me = key.publicKey(), friend = `t${Date.now()}@example.com`, problems = [];
  const mine = () => letters().split('--- Email to ').filter(e => e.startsWith(friend)).join('');
  const tab = async options => { const p = await (await browser.newContext(options)).newPage(); p.on('pageerror', e => problems.push(e.message)); return p; };
  page.on('pageerror', e => problems.push(e.message));
  // Stands in for a wallet. The page only ever gets signatures, never the key.
  // Someone who has already seen the welcome, so the vaults open without the sign-in screen in front.
  await page.addInitScript(() => { localStorage.setItem('breakday.welcomed', '1'); if (!localStorage.getItem('breakday-settings')) localStorage.setItem('breakday-settings', JSON.stringify({ toured: true, currency: 'NGN' })); });
  await page.exposeFunction('__sign', xdr => { const tx = TransactionBuilder.fromXDR(xdr, TESTNET); tx.sign(key); return tx.toXDR(); });
  const connect = () => page.evaluate(a => window.useWallet(a, x => window.__sign(x)), me);
  const side = page.locator('#vault-side'), sheet = page.locator('#sheet');
  let token = '';
  // New vaults are in the second contract, which the app numbers from here.
  const VAULT = '#vault-1000000000';
  const again = async () => { await page.reload(); await connect(); await page.evaluate(h => { location.hash = h; }, VAULT); };
  // Plans, friends and sharing are folded away on a vault until they are wanted.
  const more = async () => { const d = side.locator('details.more'); if (!(await d.evaluate(e => e.open))) await d.locator('> summary').click(); };
  // A new badge can turn up at any moment.
  await page.addLocatorHandler(page.getByRole('button', { name: 'Lovely' }), b => b.click());

  await test.step('plans first, then gets test money and locks a vault', async () => {
    await page.goto('/#vaults');
    await connect();
    await page.locator('#v-vaults a[href="#new"]').first().click();
    await page.locator('.goal-card[data-offset="0"]').click();
    for (let i = 0; i < 2; i++) await page.locator('[data-do=next]').click();
    await expect(page.locator('#new-low h1')).toHaveText('Can you take it out early?');
    await page.getByRole('radio', { name: /Emergency/ }).click();
    await page.locator('[data-do=next]').click();
    await page.getByLabel('Deposit currency').selectOption('USD');
    await page.getByLabel('Or type the amount in dollars').fill('6.50');
    await page.locator('[data-do=next]').click();
    await page.locator('#new-low').getByRole('button', { name: 'Get test money' }).click();
    await page.getByRole('button', { name: 'Get 50 test USDC' }).click();
    await expect(page.locator('#shut-it')).toBeVisible(CONFIRMED);
    await page.locator('#shut-it').click();
    await sheet.getByRole('button', {name: 'Confirm lock'}).click();
    await expect(side.locator('h1')).toHaveText('Rent', CONFIRMED);
  });
  await test.step('signs in and invites a friend, who gets one email', async () => {
    await more();
    await page.getByRole('button', { name: 'Sign in to choose a friend' }).click();
    await page.getByRole('button', { name: 'Sign in with your wallet' }).click();
    await page.getByRole('button', { name: 'Invite by email' }).click();
    await page.getByLabel('Their first name').fill('Tobi');
    await page.getByLabel('Their email').fill(friend);
    await page.getByLabel(/^Your first name/).fill('Ada');
    await page.getByRole('button', { name: 'Send the invitation' }).click();
    await expect(side).toContainText('We’ve asked Tobi.');
    await expect.poll(() => (token = /#friend-([\w-]{32})/.exec(mine())?.[1] ?? ''), CONFIRMED).not.toBe('');
  });
  const phone = await tab(devices['Pixel 7']);
  await test.step('the friend says yes', async () => {
    await phone.goto(`/#friend-${token}`);
    await phone.getByRole('button', { name: 'Yes, I’m in' }).click();
    await expect(phone.getByText('You’re their one friend.')).toBeVisible();
  });
  await test.step('asking early tells the friend, who writes back', async () => {
    await again();
    await expect(side).toContainText('Tobi said yes.');
    await page.getByRole('button', { name: 'Ask to open it early' }).click();
    await page.getByRole('button', { name: 'Ask to open it', exact: true }).click();
    await expect(side).toContainText('Opens early', CONFIRMED);
    await expect.poll(mine, CONFIRMED).toContain('Ada wants to open their vault early');
    await phone.reload();
    await phone.getByRole('button', { name: 'Call me before you do anything.' }).click();
    await phone.getByRole('button', { name: 'Send it to them' }).click();
    await expect(phone.getByText('Sent.')).toBeVisible();
  });
  await test.step('the saver reads it and keeps the vault shut', async () => {
    await again();
    await expect(page.locator('.notes')).toContainText('Call me before');
    await expect(side).toContainText('Asked to open early');
    await page.getByRole('button', { name: 'Keep it shut' }).click();
    await expect(side).not.toContainText('Opens early', CONFIRMED);
    await expect.poll(mine, CONFIRMED).toContain('Ada is keeping their vault shut');
  });
  await test.step('adding money from the dashboard reaches the history, the charts and the notices', async () => {
    const vaults = page.locator('#v-vaults');
    await page.goto('/#vaults');
    await vaults.getByRole('button', { name: 'Add money' }).click();
    await sheet.getByText('Save from my wallet').click();
    await sheet.getByLabel('How much, in dollars?').fill('3.25');
    await page.getByRole('button', { name: 'Add it' }).click();
    await expect(vaults.locator('.summary-panel small').first()).toContainText('$9.75 in test USDC', CONFIRMED);
    await expect(vaults.locator('h1')).toContainText('₦');
    await expect(vaults.locator('.added')).toContainText('added in the last 30 days', CONFIRMED);
    await page.goto('/#profile');
    await page.locator('[data-panel=display] summary').click();
    await page.locator('[data-pref=currency]').selectOption('USD');
    await page.goto('/#vaults');
    await expect(vaults.locator('h1')).toHaveText('$9.75', CONFIRMED);
    await page.goto('/#insights');
    await expect(page.locator('#v-insights .market-sum')).toContainText('+$9.75', CONFIRMED);
    await page.goto('/#notices');
    await expect(page.locator('#v-notices')).toContainText('Tobi wrote: “Call me before');
  });
  await test.step('a saving plan and unspent money are kept, and only count what Stellar confirmed', async () => {
    await page.goto(`/${VAULT}`);
    await expect(side).toContainText('Put in $3.25', CONFIRMED);
    await more();
    await side.getByRole('button', { name: 'Set a plan' }).click();
    await page.getByLabel('How much each time, in dollars?').fill('2');
    await page.getByRole('button', { name: 'Save the plan' }).click();
    await expect(side).toContainText('$2 every week');
    await page.goto('/#vaults');
    await page.locator('#v-vaults').getByText('Explore', {exact: true}).click();
    await page.locator('#v-explore [data-act=skip]').click();
    await page.getByLabel('How much, in dollars?').fill('1.50');
    await page.getByRole('button', { name: 'Add it' }).click();
    await page.goto('/#explore');
    await expect(page.locator('#v-explore .unspent')).toContainText('$1.50', CONFIRMED);
    await page.goto('/#vaults');
    await expect(page.locator('#v-vaults h1')).toHaveText('$11.25');
    await again();
    await expect(side).toContainText('$2 every week');
  });
  await test.step('settings come back from the account on a new device', async () => {
    await page.goto('/#profile');
    await page.locator('[data-panel=edit] summary').click();
    await page.getByLabel('What should we call you?').fill('Ada');
    const stored = page.waitForResponse(r => r.url().endsWith('/v1/me/settings') && r.request().method() === 'PUT' && r.ok());
    await page.getByLabel('What should we call you?').blur();
    await stored;
    await page.evaluate(() => localStorage.removeItem('breakday-settings'));
    await page.reload();
    await connect();
    await expect(page.locator('#v-profile h1')).toHaveText('Ada');
  });
  await test.step('the friend sees progress only once it is allowed', async () => {
    await phone.reload();
    await expect(phone.getByRole('button', { name: 'Send it to them' })).toBeVisible();
    await expect(phone.locator('#friend-low')).not.toContainText('% of the way');
    await page.goto(`/${VAULT}`);
    await more();
    await page.locator('[data-share=progress]').check();
    await expect(page.locator('#toast')).toContainText('Saved');
    await phone.reload();
    await expect(phone.locator('#friend-low')).toContainText('% of the way');
    await expect(phone.locator('#friend-low')).not.toContainText('There’s $');
  });
  await test.step('a group adds up confirmed savings, and its link shows only the goal', async () => {
    await page.goto('/#groups');
    await page.getByRole('button', { name: 'Start a group' }).click();
    await page.getByLabel('What’s it for?').fill('December');
    await page.getByLabel('Your name in the group').fill('Ada');
    await page.getByRole('button', { name: 'Start it' }).click();
    await expect(page.locator('#v-group h1')).toHaveText('December');
    await expect(page.locator('#v-group .answer b')).toHaveText('$11.25');
    await page.getByRole('button', { name: 'Invite people' }).click();
    const link = new URL(await sheet.locator('[data-copy]').getAttribute('data-copy'));
    await page.keyboard.press('Escape');
    await phone.goto(`/${link.hash}`);
    await expect(phone.getByRole('heading', { level: 1 })).toHaveText('Join “December”?');
    await expect(phone.locator('#friend-low')).not.toContainText('11.25');
    await phone.goto(`/#friend-${token}`);
  });
  await test.step('someone else adds money with a message, and gets a gift back', async () => {
    const other = Keypair.random(), tobi = await tab({}), box = tobi.locator('#sheet');
    await tobi.exposeFunction('__sign', xdr => { const tx = TransactionBuilder.fromXDR(xdr, TESTNET); tx.sign(other); return tx.toXDR(); });
    await page.goto(`/${VAULT}`);
    await more();
    await side.getByRole('button', { name: 'Turn it on' }).click();
    await sheet.getByRole('button', { name: 'Turn it on' }).click();
    await sheet.getByRole('button', { name: 'Make the link' }).click(CONFIRMED);
    const link = new URL(await sheet.locator('[data-copy]').getAttribute('data-copy', CONFIRMED));
    await page.keyboard.press('Escape');
    await tobi.goto(`/${link.hash}`);
    await expect(tobi.locator('#friend-low')).toContainText('you can’t take it back');
    await tobi.evaluate(a => window.useWallet(a, x => window.__sign(x)), other.publicKey());
    await tobi.getByLabel(/^Or type an amount/).fill('2');
    await tobi.getByLabel(/^Your name/).fill('Uncle T');
    await tobi.getByRole('button', { name: 'Add it' }).click();
    await box.getByRole('button', { name: 'Get 50 test USDC' }).click();
    await box.getByRole('button', { name: 'Add $2' }).click(CONFIRMED);
    await box.getByRole('button', { name: 'Sign in with your wallet' }).click(CONFIRMED);
    await expect(tobi.locator('#toast')).toContainText('Your message is there too', CONFIRMED);
    await expect(async () => { await again(); await expect(side).toContainText('Uncle T added $2', { timeout: 8000 }); }).toPass(CONFIRMED);
    await side.getByRole('button', { name: 'Withdraw' }).click();
    await expect(sheet).toContainText('uses your one emergency allowance');
    await sheet.locator('#fx-amount').fill('1');
    await sheet.getByRole('button', { name: 'Continue' }).click();
    await sheet.getByRole('button', { name: 'Confirm withdrawal' }).click();
    await sheet.getByRole('button', { name: 'Done' }).click(CONFIRMED);
    await expect(side).toContainText('You used your emergency withdrawal', CONFIRMED);

    await page.goto(`/#give-${other.publicKey()}`);
    await sheet.getByLabel(/^How much/).fill('1');
    await sheet.getByRole('button', { name: 'Next' }).click();
    await sheet.getByRole('button', { name: 'Lock the gift' }).click(CONFIRMED);
    await expect(sheet).toContainText('Send them the card', CONFIRMED);
    const card = new URL(await sheet.locator('[data-copy]').getAttribute('data-copy'));
    await sheet.getByRole('button', { name: 'Done' }).click();
    await tobi.evaluate(h => { location.hash = h; }, card.hash);
    await tobi.getByRole('button', { name: 'Accept it' }).click(CONFIRMED);
    await expect(tobi.locator('#vault-side')).toContainText('A gift from', CONFIRMED);
  });
  await test.step('erasing removes it all, and the friend’s link stops working', async () => {
    await page.goto('/#profile');
    await page.locator('[data-panel=privacy] summary').click();
    await page.locator('#v-profile').getByRole('button', { name: 'Erase what' }).click();
    await sheet.getByRole('button', { name: 'Erase it', exact: true }).click();
    await expect(page.locator('#v-profile h1')).toHaveText('You');
    await expect(page.locator('#v-profile')).toContainText('Saved on this device');
    await phone.reload();
    await expect(phone.getByRole('heading', { level: 1 })).toContainText('work any more');
    await expect(sheet).not.toBeVisible();
  });
  expect(problems).toEqual([]);
});
