/** Same key shape as T, values widened to `string`. A missing/extra key in `en` is a TS error. */
export type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
