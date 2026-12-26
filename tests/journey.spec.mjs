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
  await page.exposeFunction('__sign', xdr => { const tx = TransactionBuilder.fromXDR(xdr, TESTNET); tx.sign(key); return tx.toXDR(); });
  const connect = () => page.evaluate(a => window.useWallet(a, x => window.__sign(x)), me);
  const hold = async id => { await page.locator(id).scrollIntoViewIfNeeded(); await page.locator(id).dispatchEvent('pointerdown', { pointerType: 'mouse', button: 0 }); };
  const side = page.locator('#vault-side'), sheet = page.locator('#sheet');
  let token = '';

  await test.step('gets test money and locks a vault', async () => {
    await page.goto('/#vaults');
    await connect();
    await page.locator('a.v.add').click();
    await page.getByRole('button', { name: 'Get 50 test USDC' }).click();
    await expect(page.getByRole('heading', { name: 'What’s it for?' })).toBeVisible(CONFIRMED);
    for (let i = 0; i < 3; i++) await page.locator('[data-do=next]').click();
    await hold('#shut-it');
    await expect(side.locator('h1')).toHaveText('Rent', CONFIRMED);
  });
  await test.step('signs in and invites a friend, who gets one email', async () => {
    await page.getByRole('button', { name: 'Sign in to choose a friend' }).click();
    await page.getByRole('button', { name: 'Sign in with your wallet' }).click();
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
    await page.reload();
    await connect();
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
    await page.reload();
    await connect();
    await expect(page.locator('.notes')).toContainText('Call me before');
    await expect(side).toContainText('Asked to open early');
    await page.getByRole('button', { name: 'Keep it shut' }).click();
    await expect(side).not.toContainText('Opens early', CONFIRMED);
    await expect.poll(mine, CONFIRMED).toContain('Ada is keeping their vault shut');
  });
  await test.step('erasing removes it all, and the friend’s link stops working', async () => {
    await page.locator('#nav-wallet').click();
    await page.getByRole('button', { name: 'Reminders and privacy' }).click();
    await page.getByRole('button', { name: 'Erase what' }).click();
    await page.getByRole('button', { name: 'Erase it', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Sign in to choose a friend' })).toBeVisible();
    await phone.reload();
    await expect(phone.getByRole('heading', { level: 1 })).toContainText('work any more');
    await expect(sheet).not.toBeVisible();
  });
  expect(problems).toEqual([]);
});
