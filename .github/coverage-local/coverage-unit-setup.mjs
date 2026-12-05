import { afterAll } from 'vitest';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
afterAll(()=>{writeFileSync(join(process.env.KATA_COVERAGE_DIR,'unit-'+randomUUID()+'.json'),JSON.stringify(globalThis.__coverage__??{}));});
