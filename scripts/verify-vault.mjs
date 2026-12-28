/** Read only. Decode the actual transaction envelopes, then simulate list on the same owner. */
import assert from 'node:assert/strict';
import { Account, Address, BASE_FEE, Contract, Networks, TransactionBuilder, nativeToScVal, rpc, scValToNative } from '@stellar/stellar-sdk';

const owner = 'GAQ3VIECYEJ7NAFK7KAJPU3BDRQKONBK5CP5XV6JCLE5CSQHGGS7HDRM';
const contract = 'CCILSO3W3TLQHSCKO23IOR75WZUMI7ALKVVWF55ZIRI7PXABMOZHVT5G';
const steps = [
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
      nativeToScVal(0, {type:'u32'}), nativeToScVal(1, {type:'u32'}))).setTimeout(60).build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim) || !sim.result) throw new Error('Stellar RPC could not read vault 0.');
  const [v] = scValToNative(sim.result.retval);
  assert.equal(v.id, 0);
  assert.equal(v.plan.name, 'Tuition check');
  assert.equal(v.closed, true);
  assert.equal(v.total_saved, 70000000n);
  assert.equal(v.balance, 0n);
  console.log('Verified five transactions and vault 0. Closed with 7 test USDC saved and zero remaining.');
} catch (error) {
  console.error('Verification incomplete. Testnet may reset or expire. ' + error.message);
  process.exitCode = 1;
}
