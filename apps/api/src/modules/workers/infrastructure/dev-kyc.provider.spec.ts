import { KycKind, KycStatus } from '@prisma/client';
import { DevKycProvider } from './dev-kyc.provider';

describe('DevKycProvider', () => {
  const provider = new DevKycProvider();

  it('verifies a valid Aadhaar and returns ONLY a masked value (never the raw number)', async () => {
    const result = await provider.verify(KycKind.AADHAAR, '123456789012');
    expect(result.status).toBe(KycStatus.VERIFIED);
    expect(result.maskedValue).toBe('XXXXXXXX9012');
    expect(result.maskedValue).not.toContain('12345678'); // raw prefix never leaks
    expect(result.providerRef).toMatch(/^dev-/);
  });

  it('rejects a malformed Aadhaar', async () => {
    await expect(provider.verify(KycKind.AADHAAR, '12ab')).rejects.toMatchObject({ status: 422 });
  });

  it('verifies a valid PAN and masks it', async () => {
    const result = await provider.verify(KycKind.PAN, 'ABCDE1234F');
    expect(result.status).toBe(KycStatus.VERIFIED);
    expect(result.maskedValue).toBe('XXXXXX234F');
  });

  it('marks other document kinds as pending manual verification', async () => {
    const result = await provider.verify(KycKind.GST, '22AAAAA0000A1Z5');
    expect(result.status).toBe(KycStatus.PENDING);
  });
});
