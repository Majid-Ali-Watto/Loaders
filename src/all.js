// "circle-loader/all": the Loader with every built-in variant ready to use by name.
// "circle-loader" alone is much smaller: the Loader and the default circle variant.
import { Loader } from "./core.js";
import { allVariants } from "./variants.js";

Loader.register(...allVariants);

export { Loader };
