import { beforeAll, expect, it } from 'vitest';
import { initStore, Vault } from '../src/core/vault';
import { sampleData } from '../src/core/sample';

beforeAll(async () => { expect(await initStore()).toBe(false); }); // node has no IndexedDB: memory store

it('round-trips, rejects a wrong passphrase, and backs up encrypted', async () => {
  const v = await Vault.create('correct horse', sampleData());
  expect((await v.load()).profiles).toHaveLength(4);
  await v.putFile('f', { bytes: new Uint8Array([1, 2, 3]), type: 'x/y' });
  await expect(Vault.unlock('wrong horse')).rejects.toThrow();

  const d = await v.load(); d.profiles[0].name = 'First'; v.save(structuredClone(d)); d.profiles[0].name = 'Second'; await v.save(d);
  expect((await (await Vault.unlock('correct horse')).load()).profiles[0].name).toBe('Second');

  const backup = await Vault.exportBackup();
  expect(backup).not.toMatch(/Second|Metformin|penicillin/);
  await expect(Vault.importBackup(backup, 'nope nope')).rejects.toThrow();
  expect(await Vault.exists()).toBe(true); // a failed restore leaves the device alone
  await Vault.erase(); expect(await Vault.exists()).toBe(false);
  const r = await Vault.importBackup(backup, 'correct horse');
  expect((await r.load()).profiles[0].name).toBe('Second');
  expect([...(await r.getFile('f'))!.bytes]).toEqual([1, 2, 3]);
}, 30000);
