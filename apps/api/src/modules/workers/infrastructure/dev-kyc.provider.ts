import { Injectable } from '@nestjs/common';
import { KycKind, KycStatus } from '@prisma/client';
import { randomUUID } from 'crypto';
import { WorkerErrors } from '../workers.errors';
import { IKycProvider, KycResult } from '../application/ports';

/**
 * Dev KYC provider. Validates format and returns a masked reference — it NEVER
 * returns or persists the raw identifier (Aadhaar Act / DPDP). In production this
 * is replaced by an authorized AUA-KUA / DigiLocker adapter behind the same port.
 */
@Injectable()
export class DevKycProvider implements IKycProvider {
  async verify(kind: KycKind, value: string): Promise<KycResult> {
    const providerRef = `dev-${randomUUID()}`;
    const masked = maskTail(value);

    switch (kind) {
      case KycKind.AADHAAR:
        if (!/^\d{12}$/.test(value.trim())) {
          throw WorkerErrors.invalidKyc('Aadhaar must be 12 digits.');
        }
        return { status: KycStatus.VERIFIED, maskedValue: masked, providerRef };

      case KycKind.PAN:
        if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(value.trim().toUpperCase())) {
          throw WorkerErrors.invalidKyc('PAN must look like ABCDE1234F.');
        }
        return { status: KycStatus.VERIFIED, maskedValue: masked, providerRef };

      default:
        // POLICE / GST / SKILL — accepted as pending manual/async verification.
        return { status: KycStatus.PENDING, maskedValue: masked, providerRef };
    }
  }
}

function maskTail(value: string): string {
  const v = value.trim();
  if (v.length <= 4) {
    return v;
  }
  return 'X'.repeat(v.length - 4) + v.slice(-4);
}
