import { SetMetadata } from '@nestjs/common';

import { AUDIT_METADATA_KEY } from './constants/audit.constants';
import type { AuditMetadata } from './interfaces/audit.interface';

export const Audit = (config: AuditMetadata) => SetMetadata(AUDIT_METADATA_KEY, config);
