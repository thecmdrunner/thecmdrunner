import { slidesgpt } from "./shoal.js";
import { mirzapur } from "./wreck.js";
import { copverse } from "./copverse.js";
import { namma } from "./namma.js";
import { pipeline } from "./pipeline.js";
import { dark } from "./dark.js";
import { government } from "./government.js";
import { machines, workstation, pi, hetzner, seabedCable } from "./seabed.js";
import { june } from "./june.js";
import { write } from "./write.js";

const surface = (ctx) => ({ act() { ctx.boat.toggle(); ctx.sound.clunk(!ctx.boat.closed); } });

export const SETS = { surface, slidesgpt, mirzapur, copverse, namma, pipeline, dark, government, machines, workstation, pi, hetzner, june, write, seabedCable };
