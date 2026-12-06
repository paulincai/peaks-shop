// ESM shim for the CommonJS `lodash` package.
//
// The template mock files use `import { uniq } from "lodash"`, which bundlers
// resolve through CommonJS interop but Node cannot statically analyse. Re-export
// the CJS default's members as real named exports for the seed script. Loading
// via createRequire keeps this off the ESM resolve hook, which maps "lodash" to
// this very module.
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const lodash = require("lodash");

export const { uniq } = lodash;
export default lodash;
