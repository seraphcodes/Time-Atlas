"""Statues and animals.  Athena Parthenos after the Varvakeion statuette, Pausanias
1.24.5-7 and Pliny 36.18; pediments, metopes and frieze after the surviving themes
(birth of Athena; Athena and Poseidon; Lapiths and centaurs; the procession).
The compositions are ours: they show the subject, not the exact lost figures."""
import sys, numpy as np, cv2
from sculpt import *
import people as pp
from people import CLOTH, SKIN, HAIR, TRIM, PROP, BRONZE, WOOD, CLAY, WHITE, cone as _c

def rot(prims, R, c=(0, 0, 0), t=(0, 0, 0), s=1.0):
    """turn, scale and move a list of shapes"""
    R = np.asarray(R, np.float32); c = np.asarray(c, np.float32); t = np.asarray(t, np.float32); out = []
    for lo, hi, fn, k, role, op in prims:
        q = np.array([[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])], np.float32); q = ((q - c) * s) @ R.T + c + t
        def f(X, Y, Z, fn=fn):
            p = np.stack([X - c[0] - t[0], Y - c[1] - t[1], Z - c[2] - t[2]]); p = np.tensordot(R.T, p, 1) / s
            x, y, z = p[0] + c[0], p[1] + c[1], p[2] + c[2]
            return general(fn, x, y, z) * s
        out.append((q.min(0), q.max(0), f, k * s, role, op))
    return out
def general(fn, x, y, z):
    try: return fn(x, y, z)
    except ValueError: raise
RX = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
RY = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
RZ = lambda a: np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])

def multi(groups):  # [(prims, res, verts)]
    out = []
    for pr, res, n in groups:
        lo = np.min([p[0] for p in pr if p[5] == 'add'], 0); hi = np.max([p[1] for p in pr if p[5] == 'add'], 0); F = Field(lo, hi, res)
        for p in pr: F.add(p)
        out.append((F.mesh(n), 0))
    return merge(out)

GOLD, IVORY, LAPIS = BRONZE, SKIN, TRIM
def athena(variant):
    """variant 'parthenos' or 'promachos'; human scale, ground at 0"""
    P = variant == 'parthenos'
    # heavy peplos: straight tube folds over the standing (right) leg, the left knee shows
    R = [[.055, 0, .01, .235, .205], [.30, 0, .012, .222, .192], [.60, 0, .010, .212, .178], [.85, 0, .004, .200, .158], [.98, 0, .002, .186, .146]]
    body = [loft(R, GOLD, .01, folds=(13, .26, .16, .6), seed=2), cone((.10, .90, .05), (.115, .50, .135), .10, .078, GOLD, .06), cone((.115, .50, .135), (.115, .14, .06), .070, .052, GOLD, .06)]
    # overfold to mid thigh, tied with a snake belt
    body += [loft([[.72, 0, .008, .232, .190], [.88, 0, .006, .214, .172], [1.03, 0, .006, .184, .146]], GOLD, .006, folds=(12, .20, .10, 1.2), seed=5), loft([[1.03, 0, .006, .180, .142], [1.13, 0, .010, .194, .156], [1.24, 0, .022, .208, .168], [1.35, 0, .010, .204, .146], [1.435, 0, -.004, .165, .100]], GOLD, .012, folds=(10, .13, .05, 1.0), seed=8), ring((0, 1.045, .006), .160, .013, (0, 1, .02), LAPIS), cone((-.03, 1.045, .165), (.03, 1.045, .165), .016, .016, LAPIS, .01)]
    body += [cone((s * .030, 1.485, -.012), (s * .160, 1.420, -.008), .040, .048, IVORY, .03) for s in (-1, 1)]
    # the aegis: scaly collar with snakes along the rim, the gorgon's face in the middle
    body += [loft([[1.235, 0, .024, .218, .180], [1.33, 0, .016, .220, .168], [1.405, 0, .004, .216, .132], [1.44, 0, -.002, .176, .108], [1.472, 0, -.008, .108, .086]], LAPIS, .006, folds=(26, .030, .025, 0))] + [ell((s * .172, 1.405, -.004), (.068, .048, .074), LAPIS, .03) for s in (-1, 1)]
    for a in np.linspace(-2.5, 2.5, 15): body.append(ring((np.sin(a) * .214, 1.225, .024 + np.cos(a) * .176), .017, .0062, (np.cos(a), 0, -np.sin(a)), GOLD))
    body += [ell((0, 1.300, .188), (.040, .046, .018), IVORY, .006), ell((-.014, 1.312, .203), (.009, .006, .006), LAPIS, 0), ell((.014, 1.312, .203), (.009, .006, .006), LAPIS, 0), ell((0, 1.284, .203), (.018, .007, .007), LAPIS, 0), ell((0, 1.300, .204), (.006, .012, .008), IVORY, .004)] + [ell((np.sin(a) * .044, 1.306 + np.cos(a) * .046, .186), (.012, .012, .010), GOLD, .003) for a in np.linspace(-2.4, 2.4, 11)]
    feet = [q for s in (-1, 1) for q in [cone((s * .10, .075, .06), (s * .115, .068, .205), .036, .030, IVORY, .02, flat=.75), ell((s * .118, .062, .235), (.040, .019, .042), IVORY, .02), box((s * .112, .024, .14), (.050, .024, .135), GOLD, rd=.01)]]
    # head: Attic helmet with three crests, cheek pieces raised, curls on the neck
    h = pp.head(dict(hair='none', lips=1)); h = [(a, b, f, k, (IVORY if r == SKIN else GOLD if r == HAIR and False else r), o) for a, b, f, k, r, o in h]
    h += [minus(ell((0, 1.703, -.014), (.094, .092, .108), GOLD, 0), box((0, 1.625, .105), (.13, .068, .085), rd=.02), k=.006), ell((0, 1.704, .078), (.070, .013, .034), GOLD, .012), cone((0, 1.70, .098), (0, 1.728, .070), .010, .010, GOLD, .01)]
    crest = lambda x, w, hh: [ell((x, 1.83, -.03), (.0095 * w, .050 * hh, .125), LAPIS, .0), ell((x, 1.785, -.14), (.0095 * w, .105, .050), LAPIS, .02), cone((x, 1.79, .035), (x, 1.80, -.05), .013, .013, GOLD, .008)]
    h += crest(0, 1.3, 1.1) + crest(-.055, 1.0, .85) + crest(.055, 1.0, .85)
    h += [ell((0, 1.812, .055), (.016, .022, .034), GOLD, .008), ell((0, 1.838, .080), (.013, .015, .014), GOLD, .008)] + [ell((s * .055, 1.795, .055), (.011, .018, .030), GOLD, .008) for s in (-1, 1)] + [ell((s * .108, 1.72, .050), (.007, .046, .032), GOLD, .006, R=RZ(s * .35)) for s in (-1, 1)]
    for s in (-1, 1):
        for j in range(5): h.append(cone((s * (.070 + .006 * (j % 2)), 1.625 - j * .040, -.030 + .012 * (j % 2)), (s * (.080 + .010 * j * .5), 1.585 - j * .040, -.018 + .012 * j), .016, .013, GOLD, .008))
        h.append(ell((s * .083, 1.590, .008), (.007, .016, .007), GOLD, 0))
    h += [loft([[1.455, 0, -.004, .062, .058], [1.468, 0, -.004, .060, .056]], GOLD, .0)]
    g = [(body, .0052, 4200), (feet, .005, 700), (h, .0032, 3600)] if P else [(body, .007, 2600), (feet, .007, 400), (h, .005, 1700)]
    sleeve = lambda s, sh, el, ha, **k: [q[:4] + ((IVORY if q[4] == SKIN else q[4]),) + q[5:] for q in pp.arm(s, sh, el, ha, **k)]
    if P:
        # left hand on the shield's rim, right hand carries Victory over a column
        g += [(sleeve(1, (.200, 1.40, 0), (.330, 1.15, .02), (.395, .985, .16), spread=.4), .006, 700), (sleeve(-1, (-.200, 1.40, 0), (-.285, 1.15, .06), (-.330, 1.125, .315), spread=.2), .006, 700)]
        F = frame((0, 1, .10), (.80, 0, .60)); sh = [minus(ell((.475, .455, .13), (.44, .44, .085), GOLD, 0, R=F), ell(V(.475, .455, .13) - F[2] * .055, (.425, .425, .085), GOLD, 0, R=F)), ell(V(.475, .455, .13) + F[2] * .086, (.052, .060, .026), GOLD, .012, R=F)]
        rng = np.random.default_rng(4)  # the battle with the Amazons round the rim, as small knots of figures
        for i in range(15):
            a = i / 15 * 6.283; q = V(.475, .455, .13) + (F[0] * np.cos(a) + F[1] * np.sin(a)) * .285 + F[2] * .064
            for w in range(2): o = rng.uniform(-.05, .05, 2); c = q + F[0] * o[0] + F[1] * o[1]; sh += [cone(c - F[1] * .035, c + F[1] * .03, .012, .014, GOLD, .008), ell(c + F[1] * .055, (.011, .013, .011), GOLD, .004), cone(c + F[1] * .02, c + F[0] * rng.choice([-1, 1]) * .05 + F[1] * .03, .008, .006, GOLD, .006)]
        g.append((sh, .0055, 2300))
        sn = []; pts = [V(.33 + .11 * np.cos(t * 1.35) * (1 - t / 9), .03 + max(0, t - 2.6) * .115, .30 - .10 * np.sin(t * 1.35)) for t in np.linspace(0, 6.4, 26)]
        for i in range(25): sn.append(cone(pts[i], pts[i + 1], .014 + .016 * np.sin(np.pi * (i + 1) / 27), .014 + .016 * np.sin(np.pi * (i + 2) / 27), GOLD, .008))
        sn += [ell(pts[-1] + V(0, .015, .02), (.022, .018, .036), GOLD, .01), cone(pts[-1] + V(0, .035, 0), pts[-1] + V(0, .06, -.01), .010, .006, LAPIS, .004)]; g.append((sn, .006, 900))
        g.append(([cone((.275, .02, -.05), (.235, 1.98, -.02), .0125, .0105, WOOD, 0), cone((.235, 1.98, -.02), (.234, 2.02, -.02), .012, .024, GOLD, 0, flat=.4), cone((.234, 2.02, -.02), (.231, 2.16, -.018), .024, .002, GOLD, 0, flat=.4)], .0055, 160))
        # Victory, four cubits tall, on her hand
        n = rot(nike(), RY(.55), s=.195, t=(-.335, 1.150, .415)); g.append((n, .0032, 1700))
        g.append(([loft([[0, -.335, .40, .080, .080], [.02, -.335, .40, .080, .080], [.045, -.335, .40, .066, .066], [.06, -.335, .40, .054, .054], [.93, -.335, .40, .045, .045], [.95, -.335, .40, .052, .052], [1.01, -.335, .40, .074, .074], [1.035, -.335, .40, .080, .080]], GOLD, 0, folds=(16, .05, .05, 0))], .005, 1500))
    else:
        g += [(sleeve(-1, (-.200, 1.40, 0), (-.315, 1.17, .04), (-.330, 1.22, .28), grip=True), .0065, 500), (sleeve(1, (.200, 1.40, 0), (.29, 1.14, .02), (.27, 1.00, .20), grip=True), .0065, 500)]
        g.append(([cone((-.335, 0, .36), (-.335, 2.30, .36), .015, .013, GOLD, 0), cone((-.335, 2.30, .36), (-.335, 2.52, .36), .032, .003, GOLD, 0, flat=.4)], .007, 160)); F = frame((0, 1, .05), (.55, 0, -.83)); g.append(([ell((.33, .90, .20), (.36, .36, .06), GOLD, 0, R=F)], .009, 500))
    return multi(g)

def nike():
    b = pp.chiton(.06, 1.0, 15) + pp.overfold(); b = [q[:4] + (BRONZE if q[4] in (CLOTH, TRIM) else q[4],) + q[5:] for q in b]
    b += [cone((s * .030, 1.485, -.012), (s * .155, 1.418, -.008), .040, .046, SKIN, .03) for s in (-1, 1)] + pp.arm(-1, (-.19, 1.40, 0), (-.27, 1.20, .12), (-.12, 1.22, .34)) + pp.arm(1, (.19, 1.40, 0), (.27, 1.20, .12), (.12, 1.22, .34)) + [ring((0, 1.24, .42), .13, .02, (0, .3, 1), BRONZE)]
    b += [q[:4] + (BRONZE if q[4] == HAIR else q[4],) + q[5:] for q in pp.head(dict(hair='bun'))]
    for s in (-1, 1):
        for i in range(7): t = i / 6; b.append(cone((s * (.10 + .10 * t), 1.38 + .10 * t, -.10), (s * (.34 + .16 * np.sin(t * 2.6)), 1.02 + 1.05 * t, -.30 - .1 * t), .050, .020, BRONZE, .02, flat=.45))
    return b

# ---------- horses and other animals; nose towards +z ----------
def horse(gait=0.0, rear=0.0, role=CLOTH, head_only=False):
    b = [cone((0, 1.22, -.52), (0, 1.20, .28), .235, .225, role, .05, flat=1.0), ell((0, 1.24, -.60), (.225, .25, .26), role, .08), ell((0, 1.20, .34), (.195, .27, .24), role, .08), ell((0, 1.05, -.1), (.20, .17, .42), role, .08)]
    neck = [cone((0, 1.28, .42), (0, 1.72, .74), .175, .100, role, .06, flat=1.45, side=(1, 0, 0)), cone((0, 1.74, .74), (0, 1.52, 1.08), .092, .055, role, .04, flat=1.15), ell((0, 1.50, 1.12), (.050, .055, .055), role, .03), ell((0, 1.72, .80), (.070, .095, .085), role, .03)]
    neck += [cone((s * .045, 1.82, .70), (s * .058, 1.95, .70), .026, .008, role, .01) for s in (-1, 1)] + [ell((s * .072, 1.735, .85), (.013, .016, .018), HAIR, 0) for s in (-1, 1)] + [ell((s * .035, 1.515, 1.155), (.012, .014, .012), HAIR, 0) for s in (-1, 1)]
    neck += [ell((0, 1.40 + .46 * t, .33 + .36 * t), (.022, .085, .055), HAIR, .012, R=RX(-.6)) for t in np.linspace(0, 1, 9)]
    if head_only: return neck + b[2:3]
    leg = lambda x, z, k, h, hind: [cone((x, 1.08, z), (x * .95, .62, z + k * .5 + (.05 if not hind else -.02)), .115 if hind else .085, .056, role, .05), cone((x * .95, .62, z + k * .5 + (.05 if not hind else -.02)), (x * .95, .12 + h, z + k + (-.10 if hind else 0)), .048, .034, role, .025), cone((x * .95, .12 + h, z + k + (-.10 if hind else 0)), (x * .95, .02 + h, z + k + .03 + (-.10 if hind else 0)), .042, .058, HAIR, .015)]
    g = gait; b += leg(-.13, .34, .34 * g, .30 * g, 0) + leg(.13, .34, .10 * g, 0, 0) + leg(-.13, -.60, -.18 * g, .02 * g, 1) + leg(.13, -.60, .22 * g, .06 * g, 1)
    b += neck + [cone((0, 1.32, -.80), (0, 1.10, -.98), .045, .060, HAIR, .02), cone((0, 1.10, -.98), (0, .60, -1.0), .060, .022, HAIR, .02)]
    return rot(b, RX(-rear), (0, .9, -.6)) if rear else b
def beast(k):
    if k == 'horse': return [(horse(.35), .013, 1300)]
    if k == 'donkey':
        b = [cone((0, .86, -.40), (0, .85, .26), .185, .170, CLOTH, .05), ell((0, .74, -.05), (.17, .13, .32), CLOTH, .07), cone((0, .93, .34), (0, 1.18, .60), .115, .075, CLOTH, .05, flat=1.3), cone((0, 1.20, .60), (0, 1.04, .88), .078, .050, CLOTH, .03), ell((0, 1.02, .91), (.048, .045, .045), WHITE, .02)] + [cone((s * .04, 1.26, .56), (s * .085, 1.48, .54), .028, .012, CLOTH, .012, flat=.5) for s in (-1, 1)] + [ell((s * .060, 1.19, .70), (.010, .013, .014), HAIR, 0) for s in (-1, 1)]
        b += [q for x, z, h in ((-.10, .28, 0), (.10, .28, 0), (-.10, -.42, 1), (.10, -.42, 1)) for q in (cone((x, .76, z), (x, .40, z + .02), .075, .040, CLOTH, .04), cone((x, .40, z + .02), (x, .03, z), .034, .036, HAIR if False else CLOTH, .02))] + [ell((0, 1.06 + .2 * t, .36 + .22 * t), (.014, .06, .04), HAIR, .01) for t in np.linspace(0, 1, 6)] + [cone((0, .92, -.58), (0, .45, -.66), .025, .030, HAIR, .01)]
        load = [cone((0, 1.05, -.22), (0, 1.05, .14), .17, .17, TRIM, .02, flat=.45)] + [q for s in (-1, 1) for q in (ell((s * .30, .80, -.04), (.14, .24, .25), WOOD, .02), ell((s * .30, 1.02, -.04), (.10, .06, .19), CLAY, .02))]
        return [(b, .011, 1000), (load, .012, 420)]
    if k == 'ox':
        b = [cone((0, 1.05, -.66), (0, 1.08, .40), .30, .30, CLOTH, .08), ell((0, .90, -.1), (.27, .24, .58), CLOTH, .1), ell((0, 1.22, .42), (.20, .20, .24), CLOTH, .08), cone((0, 1.10, .55), (0, 1.16, .88), .20, .15, CLOTH, .06, flat=1.3), cone((0, 1.20, .92), (0, .98, 1.22), .125, .085, CLOTH, .04), ell((0, .95, 1.27), (.080, .070, .055), HAIR, .03), ell((0, .82, .60), (.05, .20, .16), CLOTH, .06)] + [q for s in (-1, 1) for q in (cone((s * .09, 1.32, .92), (s * .26, 1.40, .96), .034, .026, WHITE, .01), cone((s * .26, 1.40, .96), (s * .32, 1.58, 1.02), .026, .006, WHITE, .008), cone((s * .11, 1.26, .88), (s * .28, 1.22, .84), .035, .022, CLOTH, .02, flat=.5), ell((s * .098, 1.17, 1.02), (.013, .017, .018), HAIR, 0))]
        b += [q for x, z in ((-.17, .40), (.17, .40), (-.18, -.62), (.18, -.62)) for q in (cone((x, .92, z), (x, .48, z), .125, .062, CLOTH, .06), cone((x, .48, z), (x, .04, z + .01), .050, .058, CLOTH, .03))] + [cone((0, 1.16, -.96), (0, .60, -1.03), .024, .020, CLOTH, .01), ell((0, .52, -1.03), (.04, .08, .04), HAIR, .02), ring((0, 1.22, .74), .17, .022, (0, .5, .9), TRIM)]
        return [(b, .015, 1300)]
    if k == 'goat':
        b = [cone((0, .55, -.26), (0, .56, .20), .135, .130, CLOTH, .04), ell((0, .47, -.02), (.12, .10, .24), CLOTH, .05), cone((0, .60, .24), (0, .78, .38), .075, .050, CLOTH, .04), cone((0, .80, .38), (0, .70, .54), .050, .030, CLOTH, .02), ell((0, .62, .50), (.012, .05, .016), HAIR, .01)] + [q for s in (-1, 1) for q in (cone((s * .022, .85, .36), (s * .05, 1.02, .24), .014, .009, WOOD, .004), cone((s * .05, 1.02, .24), (s * .07, .98, .14), .009, .004, WOOD, .004), cone((s * .04, .80, .35), (s * .11, .78, .33), .018, .010, CLOTH, .008, flat=.5), ell((s * .036, .775, .43), (.007, .009, .010), HAIR, 0))]
        b += [q for x, z in ((-.07, .18), (.07, .18), (-.08, -.26), (.08, -.26)) for q in (cone((x, .48, z), (x, .26, z), .048, .024, CLOTH, .03), cone((x, .26, z), (x, .02, z), .020, .020, HAIR, .01))] + [cone((0, .64, -.38), (0, .70, -.44), .025, .012, CLOTH, .01)]
        return [(b, .0085, 850)]
    if k == 'dog':
        b = [cone((0, .50, -.20), (0, .50, .20), .085, .110, CLOTH, .04), cone((0, .55, .22), (0, .72, .33), .062, .045, CLOTH, .03), ell((0, .745, .355), (.048, .046, .060), CLOTH, .02), cone((0, .74, .38), (0, .715, .49), .030, .018, CLOTH, .015)] + [cone((s * .028, .78, .34), (s * .042, .83, .32), .017, .006, CLOTH, .008) for s in (-1, 1)] + [q for x, z in ((-.05, .20), (.05, .20), (-.05, -.22), (.05, -.22)) for q in (cone((x, .46, z), (x, .24, z - .02), .042, .020, CLOTH, .03), cone((x, .24, z - .02), (x, .02, z), .016, .018, CLOTH, .01))] + [cone((0, .55, -.27), (0, .62, -.46), .018, .008, CLOTH, .01)]
        return [(b, .007, 700)]

# ---------- pediment and votive figures, all as plain marble (role 0 cloth, 1 body, 2 hair) ----------
NUDE = lambda: pp.torso() + [cone((s * .10, .92, -.02), (s * .02, .98, -.06), .10, .09, SKIN, .05) for s in (-1, 1)] + [ell((0, .90, -.05), (.155, .10, .10), SKIN, .05)]
def pose(kind):
    A = pp.arm; H = pp.head
    if kind == 'recline_m':  # leaning on one elbow, legs out: Dionysos
        t = rot(pp.torso() + H(dict(beard=0, hair='short')), RZ(.82), (0, .9, 0), (0, -.72, 0))
        return [(t + [cone((-.02, .20, 0), (.44, .40, .10), .105, .070, SKIN, .05), cone((.44, .40, .10), (.86, .12, .12), .062, .040, SKIN, .03), cone((0, .16, .05), (.52, .16, .16), .105, .068, SKIN, .05), cone((.52, .16, .16), (1.0, .08, .18), .060, .038, SKIN, .03), cone((.86, .12, .12), (.95, .10, .22), .035, .03, SKIN, .02), ell((-.1, .10, -.02), (.50, .12, .20), CLOTH, .04), cone((-.62, .02, 0), (.2, .05, .05), .10, .09, CLOTH, .05, fold=(5, .15, 9)), cone((-.50, .40, .03), (-.66, .16, .10), .052, .044, SKIN, .03), cone((-.66, .14, .10), (-.44, .09, .26), .042, .032, SKIN, .02), cone((-.24, .66, .02), (.00, .62, .16), .052, .042, SKIN, .03), cone((.00, .62, .16), (.20, .46, .20), .040, .028, SKIN, .02)], .0095, 1700)]
    if kind == 'recline_f':  # Aphrodite in her mother's lap
        t = rot(pp.chiton(.70, 1.0, 14) + H(dict(hair='bun')) + [cone((s * .03, 1.485, -.012), (s * .155, 1.418, -.008), .04, .046, SKIN, .03) for s in (-1, 1)], RZ(1.0), (0, .9, 0), (0, -.68, 0))
        return [(t + [cone((-.02, .22, .02), (.46, .30, .10), .13, .10, CLOTH, .06, fold=(6, .14, 12)), cone((.46, .30, .10), (.95, .13, .12), .098, .072, CLOTH, .05, fold=(6, .16, 12)), cone((.0, .16, .08), (.60, .14, .18), .13, .10, CLOTH, .06, fold=(6, .14, 12)), cone((.60, .14, .18), (1.02, .09, .16), .09, .06, CLOTH, .05, fold=(6, .16, 12)), ell((1.07, .09, .18), (.05, .03, .05), SKIN, .02), cone((-.52, .36, .03), (-.62, .14, .12), .050, .042, SKIN, .03), cone((-.62, .13, .12), (-.40, .10, .26), .040, .030, SKIN, .02), cone((-.33, .66, .02), (-.10, .58, .16), .050, .040, SKIN, .03), cone((-.10, .58, .16), (.10, .44, .20), .038, .028, SKIN, .02)], .0095, 1800)]
    if kind in ('sit_f', 'sit_m', 'zeus'):
        d = 'woman' if kind == 'sit_f' else 'citizen'; parts = pp.seated(dict(hair='bun') if kind == 'sit_f' else dict(beard=1, hair='fillet' if kind == 'zeus' else 'short'), d)
        g = [(p[1], .0095 if p[0] != 8 else .006, {0: 1300, 7: 260, 8: 420}[p[0]]) for p in parts]
        if kind == 'zeus': g.append(([box((0, .20, -.05), (.30, .20, .24), WHITE, rd=.01), box((0, .72, -.26), (.30, .42, .035), WHITE, rd=.01), cone((-.36, 0, .34), (-.36, 1.55, .30), .014, .014, BRONZE, 0)] + [box((s * .28, .48, .02), (.03, .03, .24), WHITE, rd=.01) for s in (-1, 1)], .011, 320))
        return g
    if kind == 'stride_f':  # running, the dress blown back
        b = pp.chiton(.06, 1.05, 14) + pp.overfold(); b = rot(b, RZ(-.16), (0, 0, 0)); return [(b + rot(H(dict(hair='bun')) + A(-1, (-.19, 1.40, 0), (-.42, 1.44, .04), (-.62, 1.62, .06)) + A(1, (.19, 1.40, 0), (.42, 1.30, .04), (.60, 1.12, .10)) + [cone((s * .03, 1.485, -.012), (s * .155, 1.418, -.008), .04, .046, SKIN, .03) for s in (-1, 1)], RZ(-.16), (0, 0, 0)) + [sheet((-.40, 1.35, -.10), (.34, 1.62, -.12), (.10, .55, -.16), (-.75, .62, -.12), .02, CLOTH, .03, (4, .05)), cone((.02, .80, .06), (.28, .42, .16), .12, .09, CLOTH, .05), cone((.28, .42, .16), (.20, .08, .10), .075, .06, CLOTH, .04)], .010, 1900)]
    if kind == 'stand_f': return [(pp.chiton(.06, 1.04, 16) + pp.overfold() + H(dict(hair='bun')) + A(1, *pp.REST(1)) + A(-1, (-.19, 1.40, 0), (-.30, 1.22, .10), (-.28, 1.34, .32)) + [cone((s * .03, 1.485, -.012), (s * .155, 1.418, -.008), .04, .046, SKIN, .03) for s in (-1, 1)] + [q for s in (-1, 1) for q in pp.LEGS(s)[4:]], .009, 1700)]
    if kind in ('fight_m', 'poseidon'):  # nude, striding, one arm raised to strike
        L = [cone((-.09, .90, 0), (-.34, .50, .06), .092, .058, SKIN, .04), cone((-.34, .50, .06), (-.46, .08, -.02), .054, .036, SKIN, .02), cone((-.46, .04, -.03), (-.60, .03, .04), .036, .032, SKIN, .02, flat=.7), cone((.09, .90, 0), (.34, .56, .12), .092, .058, SKIN, .04), cone((.34, .56, .12), (.40, .08, .06), .054, .036, SKIN, .02), cone((.40, .04, .06), (.56, .03, .10), .036, .032, SKIN, .02, flat=.7)]
        a = A(-1, (-.19, 1.41, 0), (-.42, 1.52, -.06), (-.36, 1.80, .02), grip=True) + A(1, (.19, 1.40, 0), (.44, 1.36, .10), (.70, 1.34, .16), spread=.4)
        ex = [cone((-.62, 1.60, .02), (.55, 1.96, .02), .012, .012, BRONZE, 0)] if kind == 'poseidon' else [cone((-.36, 1.80, .02), (-.02, 2.02, .06), .014, .010, BRONZE, 0)]
        return [(NUDE() + H(dict(beard=1 if kind == 'poseidon' else 0, hair='short')) + a + L + ex + [sheet((.10, 1.46, -.10), (.60, 1.38, .02), (.62, .72, .0), (.16, .62, -.12), .016, CLOTH, .02, (3, .035))], .009, 2000)]
    if kind == 'horsehead': return [(rot(horse(head_only=True), RX(.25), (0, 1.3, .4)), .012, 900)]
    if kind == 'team': return [(rot(horse(.8, .42), RY(np.pi / 2), t=(0, 0, .10)) + rot(horse(.6, .50), RY(np.pi / 2), t=(.16, .02, -.34)), .019, 2400)]
    if kind == 'centaur':  # metope: a centaur grips a Lapith
        hb = [q for q in horse(.7) if True][:4] + [q for q in horse(.7)[4:16]]; hb = rot(hb, RY(np.pi / 2) @ RX(0), (0, 0, 0), (-.42, -.18, 0), .82)
        tor = rot(pp.torso() + H(dict(beard=1, hair='short')) + A(1, (.19, 1.40, 0), (.42, 1.34, .10), (.60, 1.20, .14), grip=True) + A(-1, (-.19, 1.40, 0), (-.34, 1.60, .0), (-.10, 1.84, .04), grip=True), RZ(-.12) @ RY(.5), (0, .95, 0), (-.06, -.12, .03), .92)
        lap = rot(NUDE() + H(dict(hair='short')) + A(-1, (-.19, 1.40, 0), (-.40, 1.22, .10), (-.30, 1.44, .22)) + A(1, (.19, 1.40, 0), (.40, 1.16, -.05), (.52, .90, .02)) + [cone((-.09, .90, 0), (-.24, .52, .16), .09, .058, SKIN, .04), cone((-.24, .52, .16), (-.12, .10, .06), .052, .036, SKIN, .02), cone((.09, .90, 0), (.26, .50, .04), .09, .058, SKIN, .04), cone((.26, .50, .04), (.44, .08, -.02), .052, .036, SKIN, .02)], RZ(.30) @ RY(-.4), (0, .9, 0), (.60, -.10, .02), .90)
        return [(hb, .016, 700), (tor, .011, 700), (lap, .011, 900), ([sheet((.34, 1.30, -.12), (.98, 1.34, -.10), (.94, .30, -.12), (.50, .24, -.12), .02, CLOTH, .02, (5, .04))], .014, 260)]
    if kind == 'duel':  # two fighters, one going down
        a = rot(sum([p[0] for p in pose('fight_m')], []), RY(.35), (0, 0, 0), (-.36, 0, 0), .88)
        b = rot(NUDE() + H(dict(hair='none', helmet=1)) + A(-1, (-.19, 1.40, 0), (-.42, 1.30, .10), (-.50, 1.54, .16)) + A(1, (.19, 1.40, 0), (.42, 1.10, -.05), (.50, .80, .0)) + [cone((-.09, .90, 0), (-.30, .66, .20), .09, .058, SKIN, .04), cone((-.30, .66, .20), (-.26, .24, .10), .052, .036, SKIN, .02), cone((.09, .90, 0), (.44, .72, .10), .09, .058, SKIN, .04), cone((.44, .72, .10), (.80, .52, .04), .052, .036, SKIN, .02)], RZ(-.55), (0, .8, 0), (.50, -.36, .02), .88)
        return [(a, .012, 1100), (b, .012, 1000), ([ell((.16, .62, .24), (.30, .30, .06), BRONZE, 0)], .014, 200)]
    if kind == 'herm': 
        h = [q for q in H(dict(beard=1, hair='fillet'))]; return [(h + [box((0, .70, 0), (.135, .70, .105), WHITE, rd=.006), box((0, 1.42, 0), (.15, .035, .115), WHITE, k=.02, rd=.01), box((0, .06, 0), (.20, .06, .17), WHITE, rd=.004), cone((0, .80, .10), (0, .86, .17), .022, .018, WHITE, .01)] + [box((s * .17, 1.27, 0), (.045, .045, .045), WHITE, rd=.004) for s in (-1, 1)], .0065, 1100)]
    if kind == 'tyrant':  # Harmodios and Aristogeiton, striding side by side
        a = sum([p[0] for p in pose('fight_m')], []); b = rot(NUDE() + H(dict(beard=1, hair='short')) + A(1, (.19, 1.40, 0), (.42, 1.42, .16), (.62, 1.44, .34), spread=.2) + A(-1, (-.19, 1.40, 0), (-.32, 1.16, -.10), (-.26, .94, .06), grip=True) + [cone((-.09, .90, 0), (-.34, .50, .06), .092, .058, SKIN, .04), cone((-.34, .50, .06), (-.46, .08, -.02), .054, .036, SKIN, .02), cone((-.46, .04, -.03), (-.60, .03, .04), .036, .032, SKIN, .02, flat=.7), cone((.09, .90, 0), (.34, .56, .12), .092, .058, SKIN, .04), cone((.34, .56, .12), (.40, .08, .06), .054, .036, SKIN, .02), cone((.40, .04, .06), (.56, .03, .10), .036, .032, SKIN, .02, flat=.7), sheet((.24, 1.44, .10), (.66, 1.46, .32), (.66, .74, .30), (.28, .66, .10), .016, CLOTH, .02, (3, .03))], np.eye(3), t=(.25, 0, -.72))
        return [(a, .009, 1700), (b, .009, 1700)]
    raise KeyError(kind)

STATUES = {'parthenos': lambda: athena('parthenos'), 'promachos': lambda: athena('promachos'), **{k: (lambda k=k: multi(pose(k))) for k in ('recline_m', 'recline_f', 'sit_f', 'sit_m', 'zeus', 'stride_f', 'stand_f', 'fight_m', 'poseidon', 'horsehead', 'team', 'centaur', 'duel', 'herm', 'tyrant')}, **{k: (lambda k=k: multi(beast(k))) for k in ('horse', 'donkey', 'ox', 'goat', 'dog')}}
if __name__ == '__main__':
    ks = sys.argv[1].split(','); ims = []; W = int(sys.argv[2]) if len(sys.argv) > 2 else 350; Hh = int(sys.argv[3]) if len(sys.argv) > 3 else 480; yaw = float(sys.argv[4]) if len(sys.argv) > 4 else -.4
    G = [(.93, .72, .30), (.95, .88, .76), (.20, .13, .10), (.16, .27, .50), (.5, .4, .3), (.90, .68, .26), (.36, .24, .14), (.68, .36, .20), (.9, .88, .82)]; M = [(.90, .87, .80)] * 9; G[7] = (.62, .20, .14)
    for k in ks: m = STATUES[k](); print(k, len(m['p']), len(m['f']), m['p'].min(0).round(2), m['p'].max(0).round(2)); ims.append(shot(m, W, Hh, yaw, G if k in ('parthenos', 'promachos') else pp.COL if k in ('horse', 'donkey', 'ox', 'goat', 'dog') else M))
    c = min(len(ims), 4); rows = [np.hstack(ims[i:i + c] + [np.zeros_like(ims[0])] * (c - len(ims[i:i + c]))) for i in range(0, len(ims), c)]; cv2.imwrite('/tmp/b/statues.jpg', np.vstack(rows))
