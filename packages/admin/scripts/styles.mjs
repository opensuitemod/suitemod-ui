import { copyFileSync } from "node:fs";
import { buildStyles } from "../../../design/build-styles.mjs";

buildStyles();
for (const file of ["guidance.js", "guidance.d.ts"])
  copyFileSync("scripts/" + file, "lib/" + file);
