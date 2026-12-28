// A rugby move drawn on a canvas. Every frame is a pure function of the time in the loop.
// Ground positions are (x along the pitch, depth), where depth is also the drawing scale: 1 is close to us.

const SPEED = 470;
const PASSES = [1.6, 3.1, 4.6, 6.0];
const FLIGHT = 0.42;
const CAUGHT = PASSES[3] + FLIGHT;
const DIVE = 10.5;
const TRY = 10.95;
const WIPE = 13.6;
export const LOOP = 14.1;
const STRIDE = 330;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (v, a, b) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const mixPose = (a, b, k) => {
  const pose = {};
  for (const key in a) pose[key] = lerp(a[key], b[key], k);
  return pose;
};

/* ---------- Poses: limb angles are measured from straight down, positive is forward ---------- */

const THIGH = 48;
const SHIN = 46;

function runLeg(phase) {
  const thigh = 0.3 + 0.85 * Math.sin(phase);
  const bend = 0.28 + 1.55 * Math.max(0, Math.cos(phase - 0.15)) ** 1.3;
  return [thigh, thigh - bend];
}

function run(phase, lean = 0.3) {
  const [thighN, shinN] = runLeg(phase);
  const [thighF, shinF] = runLeg(phase + Math.PI);
  const reach = (thigh, shin) => THIGH * Math.cos(thigh) + SHIN * Math.cos(shin);
  const swing = 0.85 * Math.sin(phase);
  return {
    lean,
    height: Math.max(reach(thighN, shinN), reach(thighF, shinF)) + 8 + 5 * Math.abs(Math.cos(phase)),
    thighN,
    shinN,
    thighF,
    shinF,
    armN: -0.1 - swing,
    foreN: 1.4 - swing,
    armF: -0.1 + swing,
    foreF: 1.4 + swing,
  };
}

const arms = (pose, armN, foreN, armF = armN, foreF = foreN) => ({ ...pose, armN, foreN, armF, foreF });
const CARRY = [0.15, 1.75, 0.35, 1.7];
const REACH = [1.0, 1.75, 1.2, 1.9];
const RELEASE = [-0.75, -0.35, -0.35, 0.1];

const STAND = { lean: 0.05, height: 101, thighN: 0.16, shinN: 0.06, thighF: -0.14, shinF: -0.2, armN: -0.1, foreN: 0.3, armF: 0.2, foreF: 0.5 };
const FLYING = { lean: 1.3, height: 62, thighN: -1.0, shinN: -1.7, thighF: -1.35, shinF: -1.5, armN: 1.75, foreN: 1.7, armF: 1.6, foreF: 1.6 };
const GROUNDED = { lean: 1.5, height: 15, thighN: -1.45, shinN: -1.75, thighF: -1.55, shinF: -1.6, armN: 1.6, foreN: 1.5, armF: 1.65, foreF: 1.6 };
const TUMBLED = { lean: 1.62, height: 17, thighN: -1.1, shinN: -2.1, thighF: -1.6, shinF: -1.8, armN: 0.9, foreN: 1.9, armF: 1.3, foreF: 2.1 };

const CROUCH = { lean: 0.75, height: 58, thighN: 1.35, shinN: -0.55, thighF: 0.5, shinF: -1.35, armN: 0.5, foreN: 0.9, armF: 0.4, foreF: 1.2 };

/* ---------- The move ---------- */

const ATTACK_DEPTH = [0.67, 0.75, 0.83, 0.9, 0.97];
const GAP = 140;
const BOOST = 0.24;

const lineX = (i, t) => SPEED * t - GAP * i;
const heroX = (t) => lineX(4, t) + Math.max(0, t - CAUGHT) * SPEED * BOOST;
const TRY_LINE = heroX(DIVE) + 175;

/** Distance run by someone who slows to a stop from `stop` onwards. */
const slowing = (t, stop, settle = 0.35) => (t < stop ? t : stop + settle * (1 - Math.exp(-(t - stop) / settle)));

function attacker(i, t) {
  const passed = PASSES[i];
  const tackled = i === 0 || i === 2;
  const hit = tackled ? passed + 0.3 : DIVE + 0.35 + i * 0.12;
  const x = lineX(i, slowing(t, hit, tackled ? 0.28 : 0.4));
  let pose = run((x / STRIDE) * Math.PI * 2 + i * 2.1);

  if (i > 0) pose = mixPose(pose, arms(pose, ...REACH), ease(t, PASSES[i - 1] - 0.3, PASSES[i - 1] + 0.1));
  const holds = t < passed && (i === 0 || t >= PASSES[i - 1] + FLIGHT);
  if (holds) pose = mixPose(pose, arms(pose, ...CARRY), i === 0 ? 1 : ease(t, PASSES[i - 1] + FLIGHT, PASSES[i - 1] + FLIGHT + 0.2));
  if (t > passed - 0.22) {
    const free = run((x / STRIDE) * Math.PI * 2 + i * 2.1);
    pose = mixPose(pose, arms(pose, ...RELEASE), ease(t, passed - 0.22, passed));
    pose = mixPose(pose, free, ease(t, passed + 0.12, passed + 0.4));
  }
  if (tackled) {
    pose = mixPose(pose, TUMBLED, ease(t, hit, hit + 0.42));
  } else if (t > hit) {
    // Whoever is still on their feet celebrates.
    const jump = Math.abs(Math.sin((t - hit) * 6 + i));
    const cheer = { ...STAND, height: 101 + jump * 26, thighN: 0.2 + jump * 0.5, shinN: -jump * 0.7, armN: 2.7, foreN: 3.0, armF: 2.9, foreF: 3.3 };
    pose = mixPose(pose, cheer, ease(t, hit + 0.1, hit + 0.6));
  }
  return { x, depth: ATTACK_DEPTH[i], pose, kit: "home", look: i, holds };
}

const FEND = 8.05;
const STEP = 9.35;

function hero(t) {
  const x = t < DIVE ? heroX(t) : heroX(DIVE) + 175 * ease(t, DIVE - 0.45, TRY + 0.15);
  let pose = run((x / STRIDE) * Math.PI * 2, 0.34);
  pose = mixPose(pose, arms(pose, ...REACH), ease(t, PASSES[3] - 0.3, PASSES[3] + 0.1));
  // One arm keeps the ball tucked in, the other pumps.
  const tucked = { ...run((x / STRIDE) * Math.PI * 2, 0.34), armF: -0.15, foreF: 1.55 };
  pose = mixPose(pose, tucked, ease(t, CAUGHT, CAUGHT + 0.35));
  const fend = ease(t, FEND - 0.4, FEND - 0.12) * (1 - ease(t, FEND + 0.12, FEND + 0.4));
  pose = mixPose(pose, { ...pose, armN: 1.45, foreN: 1.6, lean: 0.2 }, fend);
  const step = Math.sin(Math.PI * ease(t, STEP - 0.5, STEP + 0.5));
  pose = mixPose(pose, { ...pose, lean: 0.05 }, step);
  if (t > DIVE - 0.1) {
    pose = mixPose(pose, FLYING, ease(t, DIVE - 0.1, DIVE + 0.22));
    pose = mixPose(pose, GROUNDED, ease(t, DIVE + 0.22, TRY));
    // Back up through a crouch, then the ball goes up.
    pose = mixPose(pose, CROUCH, ease(t, TRY + 0.45, TRY + 0.8));
    const bounce = Math.abs(Math.sin((t - TRY) * 6)) * ease(t, TRY + 1.1, TRY + 1.3);
    pose = mixPose(pose, { ...STAND, height: 101 + bounce * 22, shinN: 0.06 - bounce * 0.7, armN: 2.5, foreN: 2.8, armF: 2.8, foreF: 3.1 }, ease(t, TRY + 0.8, TRY + 1.15));
  }
  return { x, depth: 0.97 + 0.06 * ease(t, STEP - 0.45, STEP), pose, kit: "home", look: 4, holds: t >= CAUGHT, hero: true };
}

/** Runs in from the right, launches at `meet` and stays down. */
function defender({ meet, x, depth, look, short = 0 }, t) {
  const launch = meet - 0.3;
  const flight = clamp((t - launch) / 0.5);
  const at = t < launch ? x + 70 + (launch - t) * 330 : x + 70 - short - 120 * (1 - (1 - flight) ** 2) + short;
  let pose = run((-at / STRIDE) * Math.PI * 2 + look, 0.42);
  pose = mixPose(pose, FLYING, ease(t, launch, launch + 0.22));
  pose = mixPose(pose, GROUNDED, ease(t, launch + 0.22, launch + 0.55));
  return { x: at, depth, pose, kit: "away", look, left: true };
}

const DEFENDERS = [
  { meet: PASSES[0] + 0.35, x: lineX(0, PASSES[0] + 0.35), depth: ATTACK_DEPTH[0] + 0.005, look: 1 },
  { meet: PASSES[1] + 0.75, x: lineX(1, PASSES[1] + 0.75), depth: ATTACK_DEPTH[1] - 0.045, look: 3 },
  { meet: PASSES[2] + 0.35, x: lineX(2, PASSES[2] + 0.35), depth: ATTACK_DEPTH[2] + 0.005, look: 2 },
  { meet: PASSES[3] + 0.8, x: lineX(3, PASSES[3] + 0.8), depth: ATTACK_DEPTH[3] - 0.04, look: 0 },
  { meet: FEND + 0.14, x: heroX(FEND) + 40, depth: 0.965, look: 5 },
  { meet: STEP + 0.05, x: heroX(STEP), depth: 0.955, look: 6 },
];

/** Defenders who turned and chase the hero without catching him. */
function chaser(i, t) {
  const x = heroX(slowing(t, DIVE + 0.1 + i * 0.1, 0.3)) - 300 - i * 130 + (t - CAUGHT) * 14;
  const pose = mixPose(run((x / STRIDE) * Math.PI * 2 + i * 1.7, 0.36), { ...STAND, lean: 0.55, armN: 0.5, foreN: 0.25, armF: 0.6, foreF: 0.3 }, ease(t, DIVE + 0.3, DIVE + 1));
  return { x, depth: [0.88, 0.94][i], pose, kit: "away", look: 4 + i };
}

function referee(t) {
  const x = SPEED * 1.04 * slowing(t, TRY, 0.4) - 330;
  const pose = mixPose(run((x / STRIDE) * Math.PI * 2 + 1, 0.2), { ...STAND, armN: 3.0, foreN: 3.1 }, ease(t, TRY + 0.1, TRY + 0.6));
  return { x, depth: 0.63, pose, kit: "referee", look: 3 };
}

/** What the camera looks at: the ball carrier, moving smoothly from player to player. */
function focus(t) {
  let x = SPEED * Math.min(t, DIVE);
  PASSES.forEach((pass) => (x -= GAP * ease(t, pass - 0.1, pass + 0.9)));
  x += SPEED * BOOST * Math.max(0, Math.min(t, DIVE) - CAUGHT);
  return x + 60 + 120 * ease(t, DIVE - 0.5, DIVE + 0.9);
}

const IMPACTS = [
  [PASSES[0] + 0.62, lineX(0, PASSES[0] + 0.5) + 70, ATTACK_DEPTH[0]],
  [PASSES[1] + 1, lineX(1, PASSES[1] + 0.75) - 40, ATTACK_DEPTH[1] - 0.045],
  [PASSES[2] + 0.62, lineX(2, PASSES[2] + 0.5) + 70, ATTACK_DEPTH[2]],
  [PASSES[3] + 1.05, lineX(3, PASSES[3] + 0.8) - 40, ATTACK_DEPTH[3] - 0.04],
  [FEND + 0.4, heroX(FEND), 0.965],
  [STEP + 0.3, heroX(STEP) - 40, 0.955],
  [TRY - 0.05, TRY_LINE + 40, 1.03],
  [TRY + 0.02, TRY_LINE - 20, 1.03],
];

/* ---------- Drawing ---------- */

const THEMES = {
  night: {
    sky: ["#0b1524", "#16304a"],
    stand: "#0e1c2e",
    standEdge: "#23405e",
    crowd: ["#2b4a6b", "#3a5e84", "#1f3853", "#56789c", "#ff6a2b"],
    grass: ["#1d6b43", "#1a613c"],
    line: "#eaf5ec",
    board: "#0a1420",
    boardText: "#f6efe0",
    lamp: "#fff6d8",
    mast: "#2a4562",
    beam: 0.16,
    shadow: "rgb(4 20 14 / 0.4)",
  },
  day: {
    sky: ["#f7f0df", "#fbdcb4"],
    stand: "#e9d9ba",
    standEdge: "#cdb78e",
    crowd: ["#c9a878", "#b98f5e", "#dcc49c", "#8fa3a0", "#ff6a2b"],
    grass: ["#4bab5f", "#43a057"],
    line: "#ffffff",
    board: "#17263a",
    boardText: "#f7f0df",
    lamp: "#ffffff",
    mast: "#bfa97f",
    beam: 0,
    shadow: "rgb(20 60 30 / 0.3)",
  },
};

const KITS = {
  home: { shirt: "#ff5b1f", band: "#fff3df", shorts: "#17263a", sock: "#ff5b1f", boot: "#fff3df" },
  away: { shirt: "#3f6fd1", band: "#dfe9ff", shorts: "#f1f4fb", sock: "#28488f", boot: "#111a2b" },
  referee: { shirt: "#ffd23f", band: "#ffd23f", shorts: "#22262e", sock: "#22262e", boot: "#111" },
};

const LOOKS = [
  { skin: "#8d5a3a", hair: "#1b1311", style: "short" },
  { skin: "#e0ac84", hair: "#5a3420", style: "short" },
  { skin: "#5f3a26", hair: "#120d0c", style: "cap" },
  { skin: "#c98d62", hair: "#2a1a13", style: "bun" },
  { skin: "#a86f48", hair: "#17100e", style: "short" },
  { skin: "#e8bb95", hair: "#a86a32", style: "short" },
  { skin: "#74472e", hair: "#17100e", style: "bald" },
];

const darker = (hex, k = 0.8) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join(" ")})`;
const along = ([x, y], angle, length) => [x + Math.sin(angle) * length, y + Math.cos(angle) * length];
const between = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

/** Tapered limb: the hull of two circles. */
function limb(ctx, [x1, y1], r1, [x2, y2], r2, fill) {
  const d = Math.hypot(x2 - x1, y2 - y1) || 0.01;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const b = Math.acos(clamp((r1 - r2) / d, -1, 1));
  ctx.beginPath();
  ctx.arc(x1, y1, r1, a + b, a - b + Math.PI * 2);
  ctx.arc(x2, y2, r2, a - b, a + b);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A stripe across a limb. */
function cuff(ctx, a, b, k, radius, stroke) {
  const [x, y] = between(a, b, k);
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = (-(b[1] - a[1]) / d) * radius;
  const ny = ((b[0] - a[0]) / d) * radius;
  ctx.beginPath();
  ctx.moveTo(x - nx, y - ny);
  ctx.lineTo(x + nx, y + ny);
  ctx.lineCap = "butt";
  ctx.lineWidth = 5;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function drawBall(ctx, [x, y], angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 10.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#fffaf0";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#17263a";
  ctx.fillRect(-17, -12, 7, 24);
  ctx.fillRect(10, -12, 7, 24);
  ctx.restore();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#17263a";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-5, -4);
  ctx.lineTo(5, -4);
  ctx.stroke();
  ctx.restore();
}

function skeleton(pose) {
  const hip = [0, -pose.height];
  const chest = [Math.sin(pose.lean) * 55, -pose.height - Math.cos(pose.lean) * 55];
  // The neck straightens part of the way so that the eyes stay up.
  const tilt = pose.lean * 0.72;
  const head = [chest[0] + Math.sin(tilt) * 27, chest[1] - Math.cos(tilt) * 27];
  const arm = (upper, fore, side) => {
    const shoulder = [chest[0] + side, chest[1] + 7];
    const elbow = along(shoulder, upper, 31);
    return [shoulder, elbow, along(elbow, fore, 29)];
  };
  const leg = (thigh, shin) => {
    const knee = along(hip, thigh, THIGH);
    return [hip, knee, along(knee, shin, SHIN)];
  };
  return {
    hip,
    chest,
    head,
    tilt,
    armN: arm(pose.armN, pose.foreN, -2),
    armF: arm(pose.armF, pose.foreF, 5),
    legN: leg(pose.thighN, pose.shinN),
    legF: leg(pose.thighF, pose.shinF),
  };
}

const ballSpot = ({ pose, hero }) => {
  const { armN, armF, chest } = skeleton(pose);
  return hero && pose.lean < 0.8
    ? [armF[2][0] + 1, armF[2][1] - 6]
    : hero
      ? [armN[2][0] + 8, armN[2][1] - 2]
      : [(armN[2][0] + armF[2][0]) / 2 + 5, Math.max(chest[1], (armN[2][1] + armF[2][1]) / 2 - 4)];
};

function drawPlayer(ctx, player) {
  const { pose, holds } = player;
  const kit = KITS[player.kit];
  const look = LOOKS[player.look];
  const bones = skeleton(pose);

  const leg = ([hip, knee, ankle], shin, far) => {
    const tone = far ? (c) => darker(c) : (c) => c;
    limb(ctx, hip, 14, knee, 9.5, tone(look.skin));
    limb(ctx, knee, 9.5, ankle, 5.5, tone(look.skin));
    limb(ctx, between(knee, ankle, 0.35), 9.2, ankle, 6, tone(kit.sock));
    cuff(ctx, knee, ankle, 0.42, 8.6, tone(kit.band));
    limb(ctx, hip, 16, between(hip, knee, 0.62), 13.5, tone(kit.shorts));
    limb(ctx, along(ankle, shin, 4), 6.5, along(along(ankle, shin, 6), shin + 1.45, 15), 4.2, tone(kit.boot));
  };
  const arm = ([shoulder, elbow, hand], far) => {
    const tone = far ? (c) => darker(c) : (c) => c;
    limb(ctx, shoulder, 9.5, elbow, 6.8, tone(look.skin));
    limb(ctx, elbow, 6.8, hand, 4.8, tone(look.skin));
    limb(ctx, hand, 5.6, hand, 5.6, tone(look.skin));
    limb(ctx, shoulder, 11.5, between(shoulder, elbow, 0.55), 9.6, tone(kit.shirt));
    cuff(ctx, shoulder, elbow, 0.72, 9.6, tone(kit.band));
  };

  arm(bones.armF, true);
  leg(bones.legF, pose.shinF, true);
  if (holds && player.hero && pose.lean < 0.8) drawBall(ctx, ballSpot(player), -0.5);
  leg(bones.legN, pose.shinN, false);

  // Neck, shirt with a chest band, shorts.
  limb(ctx, bones.chest, 8.5, between(bones.chest, bones.head, 0.6), 7.5, darker(look.skin, 0.86));
  limb(ctx, bones.hip, 15.5, along(bones.hip, 0, 4), 15, kit.shorts);
  const belly = between(bones.hip, bones.chest, 0.12);
  const upper = between(bones.hip, bones.chest, 0.94);
  limb(ctx, belly, 14.5, upper, 18.5, kit.shirt);
  ctx.save();
  ctx.clip();
  const [ux, uy] = [Math.sin(pose.lean), -Math.cos(pose.lean)];
  const stripe = (k, width) => {
    const [x, y] = between(bones.hip, bones.chest, k);
    ctx.beginPath();
    ctx.moveTo(x - uy * 26, y + ux * 26);
    ctx.lineTo(x + uy * 26, y - ux * 26);
    ctx.lineWidth = width;
    ctx.strokeStyle = kit.band;
    ctx.stroke();
  };
  stripe(0.62, 11);
  ctx.restore();

  // Head in profile.
  ctx.save();
  ctx.translate(...bones.head);
  ctx.rotate(bones.tilt * 0.8);
  ctx.fillStyle = look.skin;
  ctx.beginPath();
  ctx.moveTo(-11, -4);
  ctx.quadraticCurveTo(-10, -15, 2, -15);
  ctx.quadraticCurveTo(12, -14, 12, -4);
  ctx.lineTo(16, 2);
  ctx.lineTo(12, 4);
  ctx.quadraticCurveTo(13, 14, 4, 14);
  ctx.quadraticCurveTo(-9, 12, -11, -4);
  ctx.fill();
  ctx.fillStyle = look.hair;
  if (look.style !== "bald") {
    ctx.beginPath();
    ctx.moveTo(11, -9);
    ctx.quadraticCurveTo(9, -19, -2, -18);
    ctx.quadraticCurveTo(-15, -17, -13, -1);
    ctx.quadraticCurveTo(-11, 5, -7, 5);
    ctx.quadraticCurveTo(-6, -3, -2, -7);
    ctx.quadraticCurveTo(4, -10, 11, -9);
    ctx.fill();
  }
  if (look.style === "bun") {
    ctx.beginPath();
    ctx.arc(-14, -12, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (look.style === "cap") {
    // Scrum cap
    ctx.fillStyle = kit.band;
    ctx.beginPath();
    ctx.moveTo(12, -8);
    ctx.quadraticCurveTo(8, -20, -3, -19);
    ctx.quadraticCurveTo(-16, -17, -13, 2);
    ctx.lineTo(-3, 9);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#14110f";
  ctx.beginPath();
  ctx.arc(8, -2, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#14110f";
  ctx.beginPath();
  ctx.moveTo(5, -6.5);
  ctx.lineTo(11, -6);
  ctx.moveTo(7, 7.5);
  ctx.lineTo(12, 7);
  ctx.stroke();
  ctx.restore();

  if (holds && !(player.hero && pose.lean < 0.8)) drawBall(ctx, ballSpot(player), player.hero ? 0.1 : -0.35);
  arm(bones.armN, false);
}

/** A strip of spectators, drawn once and repeated along the stand. */
function crowdStrip(colors, height, parity) {
  const strip = document.createElement("canvas");
  strip.width = 1200;
  strip.height = Math.max(1, Math.ceil(height));
  const ctx = strip.getContext("2d");
  let seed = 7 + parity;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const row = height / 7;
  for (let r = 0; r < 7; r++) {
    for (let x = 0; x < 1200; x += row * 0.86) {
      const pick = random();
      if ((Math.floor(pick * 1000) % 2 === 0) !== (parity === 0) || pick < 0.08) continue;
      const color = random() < 0.09 ? colors[4] : colors[Math.floor(random() * 4)];
      const px = x + random() * 3;
      const py = (r + 0.55) * row;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py - row * 0.12, row * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py + row * 0.52, row * 0.4, Math.PI, 0);
      ctx.fill();
    }
  }
  return strip;
}

export function createMatch(ctx) {
  let width = 0;
  let height = 0;
  let unit = 1;
  let theme = THEMES.night;
  let strips = [];

  const makeStrips = () => (strips = height ? [0, 1].map((parity) => crowdStrip(theme.crowd, height * 0.15, parity)) : []);
  const groundY = (depth) => height * (0.168 + 0.763 * depth);

  function draw(time) {
    if (!width) return;
    const t = time % LOOP;
    const camera = focus(t);
    const toX = (x, depth) => width / 2 + (x - camera) * depth * unit;
    const cheer = ease(t, TRY, TRY + 0.3);
    const top = height * 0.455;
    const bottom = height * 0.61;

    const sky = ctx.createLinearGradient(0, 0, 0, bottom);
    sky.addColorStop(0, theme.sky[0]);
    sky.addColorStop(1, theme.sky[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Floodlights
    const spacing = Math.max(420, width * 0.42);
    const drift = camera * 0.1 * unit;
    for (let i = Math.floor(drift / spacing) - 1; i * spacing - drift < width + spacing; i++) {
      const x = i * spacing - drift + spacing / 2;
      const y = height * 0.42;
      if (theme.beam) {
        const glow = ctx.createRadialGradient(x, y - 4, 4, x, y - 4, height * 0.3);
        glow.addColorStop(0, `rgb(255 246 216 / ${theme.beam * 2.4})`);
        glow.addColorStop(1, "rgb(255 246 216 / 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - height * 0.3, y - height * 0.3, height * 0.6, height * 0.6);
      }
      // On narrow screens the subtitle needs this space, so only the glow stays.
      if (width < height) continue;
      ctx.fillStyle = theme.mast;
      ctx.fillRect(x - 3, y, 6, top - y + 4);
      ctx.fillRect(x - 30, y - 16, 60, 24);
      ctx.fillStyle = theme.lamp;
      for (let lamp = 0; lamp < 8; lamp++) {
        ctx.beginPath();
        ctx.arc(x - 21 + (lamp % 4) * 14, y - 10 + Math.floor(lamp / 4) * 11, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Stand and spectators
    ctx.fillStyle = theme.standEdge;
    ctx.fillRect(0, top - 5, width, 5);
    ctx.fillStyle = theme.stand;
    ctx.fillRect(0, top, width, bottom - top);
    const slide = (camera * 0.3 * unit) % 1200;
    strips.forEach((strip, i) => {
      const hop = -Math.abs(Math.sin(time * (2.4 + cheer * 6) + i * 1.5)) * (1.5 + cheer * 6);
      for (let x = -slide - 1200; x < width; x += 1200) if (x > -1200) ctx.drawImage(strip, x, top + 5 + hop);
    });

    // Grass, mown in bands that follow the five metre lines
    const near = height * 1.02;
    const nearDepth = (near / height - 0.168) / 0.763;
    const farDepth = 0.6;
    const far = groundY(farDepth);
    ctx.fillStyle = theme.grass[0];
    ctx.fillRect(0, far, width, height - far);
    const band = 420;
    const first = Math.floor((camera - width / unit / farDepth / 2) / band) - 1;
    const last = Math.ceil((camera + width / unit / farDepth / 2) / band) + 1;
    const strip = (from, to, fill) => {
      ctx.beginPath();
      ctx.moveTo(toX(from, farDepth), far);
      ctx.lineTo(toX(to, farDepth), far);
      ctx.lineTo(toX(to, nearDepth), near);
      ctx.lineTo(toX(from, nearDepth), near);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    for (let i = first; i < last; i++) if (i % 2 === 0) strip(i * band, (i + 1) * band, theme.grass[1]);

    // Advertising boards
    const boardHeight = height * 0.047;
    ctx.fillStyle = theme.board;
    ctx.fillRect(0, far - boardHeight, width, boardHeight);
    ctx.font = `italic 800 ${boardHeight * 0.74}px "Barlow Condensed", sans-serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    const words = ["SHAAHID ZUMRI", "LAUNCHING SOON", "SHAAHID ZUMRI", "KICK-OFF SOON"];
    const cell = boardHeight * 8.4;
    const offset = camera * farDepth * unit;
    for (let i = Math.floor(offset / cell); i * cell - offset < width; i++) {
      const x = i * cell - offset;
      const k = ((i % 4) + 4) % 4;
      if (k % 2) {
        ctx.fillStyle = "#ff5b1f";
        ctx.fillRect(x, far - boardHeight, cell, boardHeight);
      }
      ctx.fillStyle = k % 2 ? "#17263a" : theme.boardText;
      ctx.fillText(words[k], x + boardHeight * 1.2, far - boardHeight * 0.46);
    }

    // Pitch markings
    ctx.globalAlpha = 0.85;
    for (let i = first; i <= last; i += 1) if (i % 2 === 0 && Math.abs(i * band - TRY_LINE) > band) strip(i * band - 4, i * band + 4, theme.line);
    strip(TRY_LINE - 9, TRY_LINE + 9, theme.line);
    ctx.fillStyle = theme.line;
    ctx.fillRect(0, groundY(0.615), width, 2.5);
    for (const depth of [0.79, 0.985]) {
      for (let x = Math.floor((first * band) / 210) * 210; x < last * band; x += 210) {
        const at = toX(x, depth);
        if (at > -120 && at < width) ctx.fillRect(at, groundY(depth), 90 * depth * unit, 4 * depth);
      }
    }
    ctx.globalAlpha = 1;

    // Everything standing on the pitch, from far to near
    const people = [referee(t), ...ATTACK_DEPTH.slice(0, 4).map((_, i) => attacker(i, t)), ...DEFENDERS.map((d) => defender(d, t)), chaser(0, t), chaser(1, t), hero(t)];
    const props = people
      .filter(({ x, depth }) => Math.abs(toX(x, depth) - width / 2) < width / 2 + 200 * unit)
      .map((player) => ({ depth: player.depth, paint: () => paintPlayer(player) }));

    PASSES.forEach((pass, i) => {
      if (t < pass || t >= pass + FLIGHT) return;
      const spot = (player) => [toX(player.x, player.depth) + ballSpot(player)[0] * player.depth * unit, groundY(player.depth) + ballSpot(player)[1] * player.depth * unit];
      const from = spot(attacker(i, pass));
      const target = i === 3 ? hero(pass + FLIGHT) : { ...attacker(i + 1, pass + FLIGHT), holds: true };
      const drifted = spot(target);
      const k = (t - pass) / FLIGHT;
      const depth = lerp(ATTACK_DEPTH[i], ATTACK_DEPTH[i + 1], k);
      props.push({
        depth,
        paint() {
          ctx.save();
          ctx.translate(lerp(from[0], drifted[0], k), lerp(from[1], drifted[1], k) - Math.sin(k * Math.PI) * 26 * unit);
          ctx.scale(depth * unit, depth * unit);
          drawBall(ctx, [0, 0], 0.35 + Math.sin(k * 20) * 0.12);
          ctx.restore();
        },
      });
    });

    for (const [at, x, depth] of IMPACTS) {
      const age = t - at;
      if (age > 0 && age < 0.8) props.push({ depth: depth + 0.01, paint: () => paintTurf(toX(x, depth), groundY(depth), depth, age) });
    }
    props.push({ depth: 0.7, paint: () => paintPost(0.7) }, { depth: 0.86, paint: () => paintPost(0.86) });
    props.sort((a, b) => a.depth - b.depth).forEach(({ paint }) => paint());

    function paintPost(depth) {
      const x = toX(TRY_LINE, depth);
      const s = depth * unit;
      if (x < -400 || x > width + 400) return;
      const y = groundY(depth);
      ctx.fillStyle = theme.line;
      ctx.fillRect(x - 4 * s, y - 640 * s, 8 * s, 640 * s);
      ctx.fillStyle = "#ff5b1f";
      ctx.beginPath();
      ctx.roundRect(x - 15 * s, y - 130 * s, 30 * s, 130 * s, 6 * s);
      ctx.fill();
      if (depth === 0.7) {
        ctx.beginPath();
        ctx.moveTo(x, y - 300 * s);
        ctx.lineTo(toX(TRY_LINE, 0.86), groundY(0.86) - 300 * 0.86 * unit);
        ctx.lineWidth = 7 * unit;
        ctx.strokeStyle = theme.line;
        ctx.stroke();
      }
    }

    function paintTurf(x, y, depth, age) {
      ctx.fillStyle = theme.grass[1];
      for (let i = 0; i < 14; i++) {
        const angle = -0.3 - (i / 13) * 2.5;
        const force = 150 + ((i * 53) % 90);
        const px = x + Math.cos(angle) * force * age * unit * depth;
        const py = y + (Math.sin(angle) * force * age + 380 * age * age) * unit * depth;
        ctx.globalAlpha = 1 - age / 0.8;
        ctx.fillStyle = i % 3 ? darker("#2f8f52", 0.7) : "#8bd08f";
        ctx.fillRect(px, py - 3, 6 * unit, 4 * unit);
      }
      ctx.globalAlpha = 1;
    }

    function paintPlayer(player) {
      const s = player.depth * unit;
      const x = toX(player.x, player.depth);
      const y = groundY(player.depth);
      const lying = clamp(player.pose.lean / 1.4);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = theme.shadow;
      ctx.beginPath();
      ctx.ellipse(lying * 30 * s * (player.left ? -1 : 1), 2, (34 + lying * 50) * s, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      if (player.hero) {
        // Broadcast style marker
        ctx.lineWidth = 4 * s;
        ctx.strokeStyle = "#ffd23f";
        ctx.beginPath();
        ctx.ellipse(0, 2, 58 * s, 14 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.scale(player.left ? -s : s, s);
      drawPlayer(ctx, player);
      ctx.restore();

      if (player.hero) {
        const { head, armF, armN } = skeleton(player.pose);
        const top = Math.min(head[1], armF[2][1] - 14, armN[2][1], -90);
        const size = Math.max(14, 21 * unit);
        ctx.font = `italic 800 ${size}px "Barlow Condensed", sans-serif`;
        const w = ctx.measureText("SHAAHID").width + size;
        const tx = x + head[0] * s;
        const ty = y + top * s - 30 * s - size;
        ctx.fillStyle = "#ffd23f";
        ctx.beginPath();
        ctx.roundRect(tx - w / 2, ty - size * 0.7, w, size * 1.4, 4);
        ctx.moveTo(tx - 7, ty + size * 0.68);
        ctx.lineTo(tx + 7, ty + size * 0.68);
        ctx.lineTo(tx, ty + size * 0.68 + 8);
        ctx.fill();
        ctx.fillStyle = "#17263a";
        ctx.textAlign = "center";
        ctx.fillText("SHAAHID", tx, ty + size * 0.06);
      }
    }

    // TRY! over the pitch, then a broadcast wipe back to the start of the move
    const pop = ease(t, TRY + 0.15, TRY + 0.4) * (1 - ease(t, WIPE + 0.2, WIPE + 0.3));
    if (pop > 0) {
      ctx.save();
      // Beside the players on wide screens, above them on narrow ones.
      if (width < height) ctx.translate(width / 2, height * 0.53);
      else ctx.translate(width / 2 - Math.min(width * 0.28, 420 * unit), height * 0.74);
      ctx.rotate(-0.05);
      ctx.scale(pop * (1 + 0.03 * Math.sin(t * 9)), pop);
      ctx.font = `italic 800 ${Math.min(height * 0.27, width * 0.3)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#17263a";
      ctx.strokeText("TRY!", 0, 0);
      ctx.fillStyle = "#ffd23f";
      ctx.fillText("TRY!", 0, 0);
      ctx.restore();
    }
    // The band enters before the loop ends and leaves once the next one has started.
    const sweep = t > WIPE ? (t - WIPE) / (LOOP - WIPE) - 1 : time > LOOP && t < 0.5 ? t / 0.5 : null;
    if (sweep !== null) {
      const skew = height * 0.25;
      const span = width + skew * 2;
      const x = -skew + sweep * span * 1.05;
      [
        ["#ffd23f", 0.05],
        ["#ff5b1f", 0],
      ].forEach(([fill, extra]) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(x - extra * width + skew - skew, 0);
        ctx.lineTo(x + span + extra * width, 0);
        ctx.lineTo(x + span + extra * width - skew, height);
        ctx.lineTo(x - extra * width - skew, height);
        ctx.fill();
      });
    }
  }

  return {
    draw,
    setTheme(name) {
      theme = THEMES[name];
      makeStrips();
    },
    resize(w, h) {
      width = w;
      height = h;
      unit = Math.min(h * 0.27, w * 0.42) / 200;
      makeStrips();
    },
  };
}

/** A moment worth showing when animation is switched off: Shaahid running clear with the ball. */
export const STILL = 7.2;

/** The parts of the move that have to obey the laws of the game; used by the tests. */
export const move = { PASSES, FLIGHT, TRY, TRY_LINE, attacker, hero };
