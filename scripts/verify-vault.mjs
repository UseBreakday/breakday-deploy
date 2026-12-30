/** Read only. Decode the actual transaction envelopes, then simulate list on the same owner. */
import assert from 'node:assert/strict';
import { Account, Address, BASE_FEE, Contract, Networks, TransactionBuilder, nativeToScVal, rpc, scValToNative } from '@stellar/stellar-sdk';

const review = process.argv[2] === '--review';
if (process.argv.length > (review ? 3 : 2)) throw new Error('Usage: node scripts/verify-vault.mjs [--review]');
const owner = review ? 'GARVZ5SCA2IQ22MS5RTYXPDYGUC5NIYSHTI5IUS3TOXJVNQ3CUTD63GI' : 'GAQ3VIECYEJ7NAFK7KAJPU3BDRQKONBK5CP5XV6JCLE5CSQHGGS7HDRM';
const contract = 'CCILSO3W3TLQHSCKO23IOR75WZUMI7ALKVVWF55ZIRI7PXABMOZHVT5G';
const steps = review ? [
  ['928ccba583d792a773a22e47238eda7c6682b5e26499c0446614262a032092d3', 6525233, 'fund', []],
  ['251c931e40c4fe809594e523fb62e82dcddc7397aaa664ef2f5ec6ea613b0ea1', 6525234, 'create', [owner, { kind: 4, name: 'Demo repair', open_at: 1799254630n, rule: ['Emergency', 25], target: 40000000n }, 40000000n]],
  ['b49703f9ef40e89c867f6a1642ae26b0eb360c5f20e460f31a67b5eb82f3a876', 6525235, 'ask_early', [owner, 0]],
  ['4b19c116c22658a915405ed92fa720b45378bbe3812c4a578c121bf6d9befdd9', 6525236, 'cancel_early', [owner, 0]],
  ['1d10d9bcea33df587ec2bf715bbcbf74f79ec53291a8b174b4974b48b01f9277', 6525237, 'take', [owner, 0, 10000000n]],
  ['a3dcb671ba4c4e8bdf30b5c0c7c34a97e3b3566768752a44a34de8aac786cea8', 6525238, 'create', [owner, { kind: 1, name: 'Demo tuition', open_at: 1798649939n, rule: ['Wait'], target: 70000000n }, 50000000n]],
  ['4bd11a1107c443a200c36d146eddc9ef2d6365bd5e76d77abbf4519ca6ea6d36', 6525239, 'deposit', [owner, 1, 20000000n]],
  ['81957c47ef6bd8331ae7c9732388e30e976c0e2618f8d700b6a8c4768e079682', 6525258, 'open', [owner, 1]],
] : [
  ['31d95d68792b00926352631f946cc281a80fdfd90195fe906d048c2fca48d0c0', 6471139, 'create', [owner, { kind: 0, name: 'Tuition check', open_at: 1798379495n, rule: ['Wait'], target: 70000000n }, 50000000n]],
  ['fb5e0f8424bcbded252dd87be44a3db6b835961b94150e63d7bb1ebe360cdd0f', 6471141, 'deposit', [owner, 0, 20000000n]],
  ['88ed55841682e9c49b1d5267e23cc8a8c48888a9cd10875727b7965e42683023', 6471144, 'ask_early', [owner, 0]],
  ['6c8ca49c4299dd1b8c02e3f7d0a3272374561d19e9301d4945d0f36396c73018', 6471146, 'cancel_early', [owner, 0]],
  ['70d05318c098d2b7fb10d902b5de499320310ff4ef8c3ee402564fa6b809faf6', 6471171, 'open', [owner, 0]],
];

async function verify([hash, ledger, name, args]) {
  const response = await fetch('https://horizon-testnet.stellar.org/transactions/' + hash,
    { signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error(name + ' unavailable, HTTP ' + response.status);
  const receipt = await response.json();
  assert.equal(receipt.successful, true);
  assert.equal(receipt.ledger, ledger);
  assert.equal(receipt.hash, hash);
  const tx = TransactionBuilder.fromXDR(receipt.envelope_xdr, Networks.TESTNET);
  assert.equal(Buffer.from(tx.hash()).toString('hex'), hash);
  assert.equal(tx.source, owner);
  if (name === 'fund') {
    assert.deepEqual(tx.operations.map(op => op.type), ['changeTrust', 'pathPaymentStrictReceive']);
    const [trust, payment] = tx.operations;
    assert.equal(payment.destination, owner);
    assert.equal(payment.destAsset.code, 'USDC');
    assert.equal(payment.destAsset.issuer, trust.line.issuer);
    assert.equal(Number(payment.destAmount), 50);
    return receipt.created_at + '  ' + ledger + '  ' + name;
  }
  assert.equal(tx.operations.length, 1);
  const call = tx.operations[0].func.invokeContract;
  assert.equal(Address.fromScAddress(call.contractAddress).toString(), contract);
  assert.equal(call.functionName.toString(), name);
  assert.deepEqual(call.args.map(a => scValToNative(a)), args);
  return receipt.created_at + '  ' + ledger + '  ' + name;
}

try {
  console.log((await Promise.all(steps.map(verify))).join('\n'));
  const server = new rpc.Server('https://soroban-testnet.stellar.org', { timeout: 30000 });
  const tx = new TransactionBuilder(new Account(owner, '0'), { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(new Contract(contract).call('list', Address.fromString(owner).toScVal(),
      nativeToScVal(0, {type:'u32'}), nativeToScVal(review ? 2 : 1, {type:'u32'}))).setTimeout(60).build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim) || !sim.result) throw new Error('Stellar RPC could not read vault state.');
  const vaults = scValToNative(sim.result.retval);
  const v = vaults.find(row => row.id === (review ? 1 : 0));
  assert.ok(v);
  assert.equal(v.plan.name, review ? 'Demo tuition' : 'Tuition check');
  assert.equal(v.closed, true);
  assert.equal(v.total_saved, 70000000n);
  assert.equal(v.balance, 0n);
  if (review) {
    const emergency = vaults.find(row => row.id === 0);
    assert.ok(emergency);
    assert.deepEqual(emergency.plan, steps[1][3][1]);
    assert.equal(emergency.closed, false);
    assert.equal(emergency.share_used, true);
    assert.ok(emergency.early_at == null);
    assert.equal(emergency.total_saved, 40000000n);
    assert.equal(emergency.balance, 30000000n);
    console.log('Verified eight transactions. Emergency share used, 3 remaining, no pending request. Wait closed with 7 saved and zero remaining.');
  } else {
    console.log('Verified five transactions and vault 0. Closed with 7 test USDC saved and zero remaining.');
  }
} catch (error) {
  console.error('Verification incomplete. Testnet may reset or expire. ' + error.message);
  process.exitCode = 1;
}
