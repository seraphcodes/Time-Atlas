"""The people of Athens, c. 430 BC, after vase paintings, grave reliefs and the
Parthenon frieze: chiton, peplos, himation, exomis, hoplite's armour."""
import sys, numpy as np, cv2
from sculpt import *
# roles as in figures.js: 0 cloth, 1 skin, 2 hair, 3 second cloth, 4 prop (own colour by limb/kind), 5 bronze, 6 wood, 7 clay, 8 white
CLOTH, SKIN, HAIR, TRIM, PROP, BRONZE, WOOD, CLAY, WHITE = range(9)
COL = [(.80, .74, .62), (.62, .42, .28), (.13, .09, .07), (.50, .20, .16), (.5, .4, .3), (.66, .48, .22), (.36, .24, .14), (.68, .36, .20), (.9, .88, .82)]

def head(o, y=0.0, z=0.0):
    """o: beard, hair ('short','bun','sakkos','fillet'), veil, helmet, mask"""
    S = lambda x, yy, zz: (x, yy + y, zz + z); e = lambda c, r, role=SKIN, k=0.012, **q: ell(S(*c), r, role, k, **q)
    p = [cone(S(0, 1.42, -.012), S(0, 1.54, .0), .056, .050, SKIN, .02), e((0, 1.655, -.008), (.073, .088, .092)), e((0, 1.585, .030), (.052, .060, .055), k=.025), e((0, 1.545, .052), (.026, .020, .020), k=.02),
         e((0, 1.672, .062), (.056, .016, .022), k=.012), cone(S(0, 1.660, .086), S(0, 1.612, .108), .0085, .013, SKIN, .010), e((-.012, 1.606, .094), (.009, .007, .009), k=.006), e((.012, 1.606, .094), (.009, .007, .009), k=.006),
         e((0, 1.5825, .0865), (.0155 if o.get('lips') else .022, .0052, .010), CLAY if o.get('lips') else SKIN, .004), e((0, 1.571, .083), (.018, .0065, .010), k=.004)]
    if o.get('lips'): p += [e((s * .034, 1.605, .050), (.030, .034, .034), k=.03) for s in (-1, 1)] + [e((0, 1.548, .060), (.020, .016, .018), k=.02)]
    for s in (-1, 1):
        p += [cut(e((s * .030, 1.645, .094), (.019, .011, .014), k=.010)), e((s * .030, 1.6445, .0755), (.0125, .0105, .0115), WHITE, .0), e((s * .030, 1.6445, .0835), (.0055, .0062, .0048), HAIR, .0), e((s * .037, 1.615, .062), (.022, .020, .020), k=.02), e((s * .031, 1.6655, .083), (.021, .0040 if not o.get('lips') else .0026, .0075), HAIR, .003), e((s * .076, 1.625, -.006), (.010, .027, .017), k=.008)]
    curl = lambda n, c, r, a, role=HAIR: [e((c[0] + r[0] * np.sin(t) * np.cos(u), c[1] + r[1] * np.sin(u), c[2] + r[2] * np.cos(t) * np.cos(u)), (a, a, a), role, .006) for t, u in n]
    h = o.get('hair', 'short')
    if o.get('beard'):
        p += [e((0, 1.545, .055), (.050, .052, .046), HAIR, .012), e((0, 1.505, .070), (.030, .038, .026), HAIR, .02), e((-.045, 1.590, .022), (.022, .040, .036), HAIR, .012), e((.045, 1.590, .022), (.022, .040, .036), HAIR, .012), e((-.014, 1.592, .093), (.020, .0062, .011), HAIR, .004), e((.014, 1.592, .093), (.020, .0062, .011), HAIR, .004), e((0, 1.5795, .099), (.017, .0055, .0065), SKIN, .002)]
    if o.get('helmet'):
        p += [minus(e((0, 1.70, -.012), (.098, .098, .118), BRONZE, .0), box(S(0, 1.60, .10), (.12, .062, .10))), e((0, 1.695, .088), (.060, .040, .050), BRONZE, .01), loft([[1.55 + y, 0, -.075 + z, .078, .040], [1.64 + y, 0, -.07 + z, .090, .055]], BRONZE, .01)]
        p += [ell(S(0, 1.80, -.02), (.016, .055, .13), TRIM, .0), ell(S(0, 1.74, -.135), (.015, .11, .05), TRIM, .01)]
    elif h != 'none':
        p += [minus(e((0, 1.690, -.022), (.084, .080, .094), HAIR, .0), box(S(0, 1.625, .105), (.066, .070, .070), rd=.03), k=.008), e((0, 1.625, -.062), (.074, .055, .045), HAIR, .02)]
        r = np.random.default_rng(o.get('seed', 1)); pts = [(t, u) for u in (-.25, .1, .42, .75, 1.1) for t in np.linspace(.75, 2 * np.pi - .75, int(13 * np.cos(u)) + 2)]
        if h in ('short', 'fillet'): p += curl([(t + r.uniform(-.1, .1), u + r.uniform(-.08, .08)) for t, u in pts], (0, 1.688, -.022), (.082, .076, .090), .017)
        if h in ('bun', 'sakkos'): p += [e((0, 1.665, -.115), (.050, .046, .050), HAIR if h == 'bun' else TRIM, .02)] + [cone(S(s * .020, 1.735, .050), S(s * .078, 1.655, .012), .019, .020, HAIR, .012) for s in (-1, 1)]
        if h == 'sakkos': p += [e((0, 1.692, -.040), (.088, .080, .088), TRIM, .0)]
        if h == 'fillet': p += [loft([[1.688 + y, 0, -.016 + z, .093, .104], [1.702 + y, 0, -.016 + z, .093, .104]], WHITE, .0)]
        if h == 'petasos': p += [e((0, 1.742, -.012), (.082, .042, .086), WOOD, .01), e((0, 1.725, -.012), (.175, .012, .180), WOOD, .012)]
        if h == 'pilos': p += [cone(S(0, 1.70, -.012), S(0, 1.80, -.02), .092, .030, WOOD, .01)]
    if o.get('veil'):
        p += [P(V(-.13, 1.40 + y, -.16 + z), V(.13, 1.79 + y, .07 + z), loft([[1.40 + y, 0, -.03 + z, .125, .105], [1.52 + y, 0, -.03 + z, .098, .100], [1.64 + y, 0, -.024 + z, .098, .112], [1.72 + y, 0, -.022 + z, .088, .102], [1.775 + y, 0, -.02 + z, .040, .050]], TRIM, clip=[((0, 0, .055 + z), (0, .25, 1))], folds=(7, .06, .0, 0))[2], TRIM, .004)]
    if o.get('mask'):
        p += [e((0, 1.640, .040), (.098, .125, .080), WHITE, .0), cut(e((0, 1.572, .115), (.030, .022, .040), k=.004)), cut(e((-.036, 1.660, .112), (.018, .010, .03), k=.004)), cut(e((.036, 1.660, .112), (.018, .010, .03), k=.004)), cone(S(0, 1.665, .112), S(0, 1.61, .130), .010, .016, WHITE, .012), e((0, 1.75, -.01), (.115, .070, .110), HAIR, .0), e((0, 1.66, -.06), (.110, .13, .06), HAIR, .02)] + [e((s * .040, 1.690, .110), (.030, .007, .012), HAIR, .004) for s in (-1, 1)]
        if o['mask'] == 'old': p += [e((0, 1.50, .085), (.055, .075, .040), HAIR, .02)]
    return p

def arm(s, sh, el, ha, sleeve=None, role=CLOTH, grip=False, spread=0):
    sh, el, ha = V(*sh), V(*el), V(*ha); d = norm(ha - el); up = norm(np.cross(d, V(s, 0, .2)))
    p = [ell(sh, (.056, .058, .058), SKIN, .03), cone(sh, el, .047, .037, SKIN, .02), cone(sh + (el - sh) * .35, sh + (el - sh) * .6, .040, .037, SKIN, .03), cone(el, ha, .038, .025, SKIN, .015, flat=.9), cone(ha, ha + d * .055, .024, .036, SKIN, .012, flat=.45, side=up)]
    side = frame(d, up)[0]
    if grip: p += [ell(ha + d * .075, (.034, .034, .034), SKIN, .015)]
    else: p += [cone(ha + d * .06 + side * o, ha + d * (.150 - abs(o) * .8) + side * o * (1.05 + spread), .0115, .0085, SKIN, .008) for o in (-.028, -.0095, .0095, .028)] + [cone(ha + d * .02 + side * .024, ha + d * .080 + side * .058, .0125, .010, SKIN, .010)]
    if sleeve: p += [cone(sh + V(-s * .02, .01, 0), sh + (el - sh) * sleeve, .068, .066, role, .02, fold=(5, .12, 9))]
    return p

LEGS = lambda s, k=(0, 0), z=0: [cone((s * .088, .90, 0), (s * .092, .50, .012 + k[0]), .083, .052, SKIN, .03), ell((s * .092, .49, .030 + k[0]), (.044, .050, .044), SKIN, .03), cone((s * .092, .48, .0 + k[0]), (s * .092, .09, -.012 + k[1]), .049, .033, SKIN, .02), ell((s * .094, .35, -.026 + (k[0] + k[1]) / 2), (.045, .10, .044), SKIN, .03), cone((s * .094, .045, -.045 + k[1]), (s * .102, .030, .105 + k[1]), .034, .030, SKIN, .02, flat=.75), ell((s * .106, .022, .135 + k[1]), (.040, .018, .045), SKIN, .02)]
SANDAL = lambda s: [box((s * .100, .008, .045), (.044, .008, .115), WOOD, rd=.006), ring((s * .096, .075, -.02), .042, .005, (0, 1, .4), WOOD), cone((s * .068, .035, .08), (s * .130, .035, .07), .006, .006, WOOD, .0)]
TORSO = [[.86, 0, 0, .150, .108], [.98, 0, .0, .142, .104], [1.08, 0, .004, .140, .100], [1.20, 0, .008, .162, .112], [1.32, 0, .006, .182, .116], [1.40, 0, -.002, .176, .098], [1.455, 0, -.010, .100, .068]]
def torso(role=SKIN, bare=True):
    p = [loft(TORSO, role, .02)]
    if bare: p += [ell((s * .072, 1.315, .078), (.075, .050, .040), role, .03) for s in (-1, 1)] + [cone((s * .035, 1.20, .098), (s * .032, 1.02, .088), .032, .028, role, .03) for s in (-1, 1)] + [cone((s * .02, 1.435, .035), (s * .15, 1.425, .015), .013, .012, role, .015) for s in (-1, 1)] + [cone((s * .035, 1.47, -.01), (s * .15, 1.425, -.01), .040, .042, role, .03) for s in (-1, 1)]
    return p
grow = lambda R, d: [[y, x, z, a + d, b + d] for y, x, z, a, b in R]

def chiton(hem=.09, full=1.0, folds=15, top=1.42):
    R = [[hem, 0, .005, .205 * full, .175 * full], [.45, 0, .005, .182 * full, .150 * full], [.80, 0, 0, .172, .134], [1.00, 0, 0, .158, .118], [1.10, 0, .004, .168, .128], [1.24, 0, .014, .186, .142], [1.36, 0, .006, .188, .126], [top + .005, 0, -.004, .150, .092]]
    return [loft(R, CLOTH, .012, folds=(folds, .17, .05, 1.2), seed=2), loft([[.985, 0, 0, .168, .128], [1.015, 0, 0, .168, .128]], TRIM, .004)]
def overfold():  # the peplos hangs double to the hip, pinned at the shoulders
    return [loft([[.86, 0, .005, .186, .146], [1.02, 0, .006, .178, .140], [1.20, 0, .018, .192, .150], [1.33, 0, .012, .194, .138], [1.425, 0, -.002, .152, .094]], CLOTH, .008, folds=(11, .13, .04, 2.0), seed=5), loft([[.855, 0, .005, .190, .150], [.88, 0, .005, .189, .149]], TRIM, .002, folds=(11, .13, .13, 2.0), seed=5)]
def himation(hem=.14, role=CLOTH, bare=True):
    """one big cloth: round the legs, up the back, over the left shoulder"""
    skirt = [[hem, 0, .01, .200, .178], [.45, 0, .012, .190, .160], [.75, 0, .008, .186, .152], [.95, 0, .004, .180, .140], [1.06, 0, .004, .178, .134]]
    p = [loft(skirt, role, .01, folds=(9, .16, .07, 5.5), seed=1)]
    # x > 0 is the figure's left here
    p += [loft(grow(TORSO[1:], .024), role, .012, folds=(8, .10, .05, 9.0), seed=4, clip=[((-.05, 1.12, 0), (-.80, .62, .0))] if bare else None)]
    p += [cone((-.17, 1.04, .055), (.17, 1.13, .085), .040, .046, role, .025, fold=(4, .22, 14)), cone((-.17, 1.04, -.03), (.10, 1.22, -.09), .036, .046, role, .03, fold=(4, .2, 14)), cone((.150, 1.10, .085), (.135, 1.43, .035), .050, .056, role, .03, fold=(4, .2, 10)), cone((.135, 1.43, .035), (.135, 1.38, -.085), .056, .055, role, .03, fold=(4, .2, 10))]
    return p
def wrapped(role=CLOTH):  # left arm bent under the cloth, the end hanging from it
    return [cone((.200, 1.38, 0), (.255, 1.12, .02), .070, .066, role, .03, fold=(5, .14, 8)), cone((.255, 1.12, .02), (.165, 1.07, .195), .062, .050, role, .03, fold=(5, .14, 8)), sheet((.300, 1.13, .03), (.170, 1.10, .20), (.165, .52, .19), (.285, .44, .04), .014, role, .015, (3, .020)), cone((.165, 1.07, .195), (.150, 1.065, .235), .026, .032, SKIN, .01, flat=.6), ell((.147, 1.063, .262), (.030, .020, .034), SKIN, .01)]
def exomis():  # working tunic, pinned on one shoulder
    R = [[.50, 0, .005, .215, .185], [.70, 0, .003, .200, .165], [.95, 0, 0, .172, .132], [1.02, 0, 0, .168, .128], [1.12, 0, .006, .182, .142], [1.24, 0, .012, .196, .150], [1.36, 0, .006, .200, .136], [1.435, 0, -.004, .165, .100]]
    return [loft(R, CLOTH, .012, folds=(11, .15, .05, 1.5), seed=3, clip=[((-.03, 1.30, 0), (-.72, .70, 0))]), loft([[.985, 0, 0, .162, .122], [1.012, 0, 0, .162, .122]], WOOD, .004)]

REST = lambda s: ((s * .195, 1.395, -.005), (s * .245, 1.12, -.025), (s * .235, .885, .055))
def person(kind):
    """parts: [(limb, prims, resolution, near vertices, far vertices)]; -x is the right hand"""
    H, B, body = {}, 5, []; parts = []; A = lambda limb, prims, n=230, f=26: parts.append((limb, prims, .0075, n, f)); feet = True
    if kind == 'citizen':
        H = dict(beard=1, hair='short'); body = torso() + himation() + wrapped(); A(4, arm(-1, *REST(-1)))
    elif kind == 'elder':
        H = dict(beard=1, hair='fillet', seed=4); body = chiton(.10, .95) + himation(.17, TRIM) + wrapped(TRIM); A(0, arm(-1, (-.195, 1.395, 0), (-.265, 1.14, .05), (-.275, 1.12, .29), sleeve=.75, grip=True) + [cone((-.285, .01, .365), (-.275, 1.30, .365), .013, .016, WOOD, 0)], 260, 34)
    elif kind == 'youth':
        H = dict(hair='short', seed=7); body = torso() + himation(.20); A(3, arm(1, *REST(1))); A(4, arm(-1, *REST(-1)))
    elif kind == 'speaker':
        H = dict(beard=1, hair='short', seed=3); body = torso() + himation() + wrapped(); A(7, arm(-1, (-.195, 1.40, 0), (-.40, 1.36, .13), (-.52, 1.55, .27), spread=.5))
    elif kind == 'voter':
        H = dict(beard=1, hair='short', seed=9); body = torso() + himation(.16) + wrapped(); A(11, arm(-1, (-.190, 1.41, 0), (-.235, 1.68, .03), (-.215, 1.93, .06), spread=.3))
    elif kind == 'woman':
        H = dict(hair='bun', lips=1); body = chiton(.07, 1.04, 16) + overfold(); A(3, arm(1, *REST(1))); A(4, arm(-1, *REST(-1)))
    elif kind == 'matron':
        H = dict(hair='bun', veil=1, lips=1); body = chiton(.07, 1.04, 16) + himation(.24, TRIM, bare=False) + wrapped(TRIM); A(4, arm(-1, *REST(-1), sleeve=.8, role=TRIM))
    elif kind == 'hydria':
        H = dict(hair='sakkos', lips=1); body = chiton(.07, 1.04, 16) + overfold(); A(3, arm(1, *REST(1)))
        A(6, arm(-1, (-.185, 1.41, 0), (-.345, 1.55, .04), (-.185, 1.80, .03), grip=True)); yy = 1.775
        A(8, [loft([[yy, 0, -.02, .060, .060], [yy + .03, 0, -.02, .062, .062], [yy + .16, 0, -.02, .150, .150], [yy + .26, 0, -.02, .165, .165], [yy + .33, 0, -.02, .10, .10], [yy + .38, 0, -.02, .055, .055], [yy + .45, 0, -.02, .062, .062], [yy + .47, 0, -.02, .088, .088]], CLAY, 0), cone((.15, yy + .24, -.02), (.205, yy + .28, -.02), .014, .012, CLAY, .01), cone((-.15, yy + .24, -.02), (-.205, yy + .28, -.02), .014, .012, CLAY, .01), ring((0, yy - .005, -.02), .055, .022, (0, 1, 0), TRIM)], 220, 40)
    elif kind == 'worker':
        H = dict(beard=1, hair='short', seed=5); body = torso() + exomis(); B = 0; feet = False; A(3, arm(1, *REST(1))); A(4, arm(-1, *REST(-1)))
    elif kind == 'porter':
        H = dict(hair='short', seed=6); body = torso() + exomis(); B = 0; feet = False; A(3, arm(1, *REST(1))); A(6, arm(-1, (-.19, 1.41, 0), (-.33, 1.52, .13), (-.20, 1.70, .10), grip=True))
        A(0, [loft([[0, 0, 0, .012, .012]] and [[1.22, -.17, -.05, .02, .02], [1.30, -.17, -.05, .05, .05], [1.52, -.17, -.05, .13, .13], [1.72, -.17, -.05, .165, .165], [1.84, -.17, -.05, .12, .12], [1.90, -.17, -.05, .055, .055], [2.06, -.17, -.05, .048, .048], [2.09, -.17, -.05, .066, .066]], CLAY, 0)] + [cone((-.17 + s * .06, 2.02, -.05), (-.17 + s * .125, 1.98, -.05), .015, .015, CLAY, .006) for s in (-1, 1)] + [cone((-.17 + s * .125, 1.98, -.05), (-.17 + s * .13, 1.82, -.05), .015, .015, CLAY, .006) for s in (-1, 1)], 240, 44)
    elif kind == 'seated':  # on the ground or a low step, knees up, listening
        return seated(dict(beard=1, hair='short', seed=8), 'citizen')
    elif kind == 'sitvoter': return seated(dict(beard=1, hair='short', seed=15), 'citizen', vote=True)
    elif kind == 'seatedwoman': return seated(dict(hair='bun', lips=1), 'woman')
    elif kind == 'craftsman': return seated(dict(beard=1, hair='short', seed=12), 'worker')
    elif kind == 'hoplite':
        H = dict(beard=1, hair='none', helmet=1); B = 0; feet = False
        body = torso() + [loft([[.62, 0, 0, .180, .145], [.86, 0, 0, .168, .128]], CLOTH, .01, folds=(12, .14, .05, 1), seed=1), loft([[.88, 0, 0, .168, .126], [1.02, 0, 0, .160, .120], [1.20, 0, .008, .180, .130], [1.34, 0, .006, .196, .132], [1.42, 0, -.002, .170, .100]], WHITE, .006)] + [box((np.sin(a) * .175, .82, np.cos(a) * .136), (.021, .085, .007), WHITE, R=frame((0, 1, 0), (np.cos(a), 0, -np.sin(a))), k=0) for a in np.linspace(0, 6.283, 17)[:-1]] + [box((s * .115, 1.43, .02), (.040, .014, .105), WHITE, k=.01, rd=.012) for s in (-1, 1)] + [loft([[1.02, 0, 0, .167, .126], [1.05, 0, 0, .168, .127]], TRIM, .0)]
        A(0, arm(-1, (-.195, 1.395, 0), (-.27, 1.16, .03), (-.29, 1.18, .27), grip=True) + [cone((-.29, .02, .35), (-.29, 2.35, .35), .013, .011, WOOD, 0), cone((-.29, 2.35, .35), (-.29, 2.42, .35), .022, .030, BRONZE, .0, flat=.35), cone((-.29, 2.42, .35), (-.29, 2.60, .35), .030, .003, BRONZE, .0, flat=.35)], 260, 40)
        A(0, [ell((.24, 1.08, .20), (.43, .43, .085), BRONZE, 0, R=frame((0, 1, 0), (.93, 0, -.36))), cut(ell((.215, 1.08, .130), (.43, .43, .085), BRONZE, 0, R=frame((0, 1, 0), (.93, 0, -.36))))], 260, 50)
    elif kind == 'priest':
        H = dict(beard=1, hair='fillet', seed=2); body = chiton(.06, 1.0, 17); A(7, arm(1, (.19, 1.39, 0), (.235, 1.13, .11), (.12, 1.12, .33), sleeve=.7) + arm(-1, (-.19, 1.39, 0), (-.235, 1.13, .11), (-.12, 1.12, .33), sleeve=.7) + [ell((0, 1.125, .445), (.125, .022, .125), BRONZE, 0), cut(ell((0, 1.145, .445), (.112, .022, .112), BRONZE, 0))], 420, 60)
    elif kind == 'actor':
        H = dict(mask='old', hair='none'); body = chiton(.04, 1.12, 17) + [loft([[.55, 0, 0, .20, .165], [1.0, 0, 0, .185, .14], [1.41, 0, 0, .185, .11]], TRIM, .01, folds=(7, .12, .05, 8), seed=3, clip=[((.02, 1.1, 0), (.75, -.6, 0))])]
        A(7, arm(-1, (-.19, 1.40, 0), (-.42, 1.33, .10), (-.60, 1.50, .22), sleeve=1.0, spread=.6)); A(3, arm(1, (.19, 1.40, 0), (.36, 1.20, .14), (.44, 1.24, .36), sleeve=1.0, spread=.5))
    elif kind == 'chorus':
        H = dict(mask='young', hair='none'); body = chiton(.09, 1.05, 16) + overfold(); A(7, arm(-1, (-.19, 1.40, 0), (-.34, 1.55, .10), (-.30, 1.80, .20), spread=.4)); A(7, arm(1, (.19, 1.40, 0), (.40, 1.30, .08), (.56, 1.42, .18), spread=.4))
    elif kind == 'aulos':
        H = dict(hair='fillet', seed=11); body = chiton(.05, 1.02, 17); a = [arm(s, (s * .19, 1.39, 0), (s * .27, 1.17, .14), (s * .075, 1.36, .30), sleeve=.8, grip=True) for s in (-1, 1)]; A(7, a[0] + a[1] + [cone((s * .012, 1.575, .10), (s * .085, 1.27, .46), .008, .010, WOOD, 0) for s in (-1, 1)], 460, 70)
    if feet: body += [q for s in (-1, 1) for q in ()]
    body += [cone((s * .030, 1.485, -.012), (s * .155, 1.418, -.008), .040, .046, SKIN, .03) for s in (-1, 1)]
    parts.insert(0, (B, body, .0085, 900 if B else 700, 90))
    for s, limb in ((-1, 2), (1, 1)):
        if feet: parts.append((9 if s > 0 else 10, [q for q in LEGS(s)[2:]] + SANDAL(s), .0075, 150, 16))
        else:
            L = LEGS(s) + SANDAL(s)
            if kind == 'hoplite': L += [cone((s * .092, .49, .006), (s * .092, .11, -.008), .055, .040, BRONZE, .0)]
            parts.append((limb, L, .0075, 230, 30))
    parts.append((8, head(H), .0048, 760 if not H.get('mask') else 800, 70)); return parts

def seated(H, dress, vote=False):
    """sitting on a low block: hips at 0.32, knees forward"""
    dy, parts = -.58, []; mv = lambda pr: pr
    up = lambda R: [[y + dy, x, z, a, b] for y, x, z, a, b in R]
    T = [loft(up(TORSO), SKIN, .02)] + [ell((s * .072, 1.315 + dy, .078), (.075, .050, .040), SKIN, .03) for s in (-1, 1)] + [cone((s * .035, 1.47 + dy, -.01), (s * .15, 1.425 + dy, -.01), .040, .042, SKIN, .03) for s in (-1, 1)]
    th = lambda s: [cone((s * .09, .37, 0), (s * .125, .47, .36), .085, .056, SKIN, .03), cone((s * .125, .45, .37), (s * .11, .09, .33), .050, .034, SKIN, .02), cone((s * .112, .040, .30), (s * .118, .028, .46), .034, .034, SKIN, .02, flat=.7)]
    legs = th(-1) + th(1) + [box((0, .15, -.02), (.21, .15, .17), WOOD if dress == 'worker' else WHITE, rd=.01)]
    if dress == 'worker': C = [loft(up(grow(TORSO, .014)), CLOTH, .01, folds=(9, .06, .05, 2), clip=[((-.03, 1.30 + dy, 0), (-.72, .70, 0))]), cone((-.09, .38, .02), (-.12, .47, .24), .104, .092, CLOTH, .03, fold=(5, .1, 9)), cone((.09, .38, .02), (.12, .47, .24), .104, .092, CLOTH, .03, fold=(5, .1, 9)), ell((0, .36, .0), (.19, .10, .16), CLOTH, .03)]
    else:
        C = [cone((s * .08, .38, .02), (s * .115, .50, .37), .112, .080, CLOTH, .05, fold=(5, .12, 9)) for s in (-1, 1)] + [ell((0, .37, .0), (.215, .115, .175), CLOTH, .04), sheet((-.17, .52, .41), (.17, .52, .41), (.20, .10, .40), (-.20, .10, .40), .020, CLOTH, .03, (4, .026)), sheet((-.20, .47, .06), (-.19, .50, .40), (-.20, .11, .40), (-.21, .12, .05), .018, CLOTH, .03, (4, .018)), sheet((.20, .47, .06), (.19, .50, .40), (.20, .11, .40), (.21, .12, .05), .018, CLOTH, .03, (4, .018))]
        R = up(grow(TORSO[1:], .024)); C += [loft(R, CLOTH, .012, folds=(9, .10, .06, 7), seed=4, clip=[((-.05, 1.12 + dy, 0), (-.80, .62, .0))] if dress == 'citizen' else None), cone((.150, 1.05 + dy, .085), (.135, 1.43 + dy, .035), .050, .056, CLOTH, .03, fold=(4, .2, 10))]
        if dress == 'woman': C += [loft(up([[.98, 0, 0, .172, .134], [1.02, 0, 0, .172, .134]]), TRIM, .0)]
    parts.append((0, T + legs + C, .0085, 1050, 110)); h = dy
    if vote:  # limb 12: an arm that can be raised from the knee
        parts.append((12, arm(-1, (-.190, 1.41 + h, 0), (-.235, 1.68 + h, .03), (-.215, 1.93 + h, .06), spread=.3), .0075, 230, 26)); a = arm(1, (.19, 1.39 + h, 0), (.26, 1.13 + h, .08), (.10, 1.10 + h, .30), sleeve=.9)
    elif dress == 'worker': a = arm(-1, (-.19, 1.39 + h, 0), (-.25, 1.15 + h, .12), (-.08, 1.10 + h, .33)) + arm(1, (.19, 1.39 + h, 0), (.25, 1.15 + h, .12), (.08, 1.10 + h, .33))
    else: a = arm(-1, (-.19, 1.39 + h, 0), (-.27, 1.14 + h, .10), (-.14, 1.12 + h, .32)) + arm(1, (.19, 1.39 + h, 0), (.26, 1.13 + h, .08), (.10, 1.10 + h, .30), sleeve=.9)
    parts.append((7, a, .0075, 420, 44)); parts.append((8, head(H, dy), .0048, 760, 70)); return parts

KINDS = ['citizen', 'elder', 'youth', 'speaker', 'voter', 'woman', 'matron', 'hydria', 'worker', 'porter', 'seated', 'sitvoter', 'seatedwoman', 'craftsman', 'hoplite', 'priest', 'actor', 'chorus', 'aulos']
def build(kind):
    near, far = [], []
    for limb, pr, res, n, f in person(kind):
        lo = np.min([p[0] for p in pr if p[5] == 'add'], 0); hi = np.max([p[1] for p in pr if p[5] == 'add'], 0); F = Field(lo, hi, res)
        for p in pr: F.add(p)
        near.append((F.mesh(n), limb)); far.append((F.mesh(f), limb))
    return merge(near), merge(far)
if __name__ == '__main__':
    ks = sys.argv[1].split(',') if len(sys.argv) > 1 else KINDS; ims = []
    for k in ks:
        a, b = build(k); print(k, len(a['p']), len(a['f']), len(b['p']), len(b['f']), a['p'].min(0).round(2), a['p'].max(0).round(2))
        ims.append(np.hstack([shot(a, 260, 560, -.45, COL), shot(b, 90, 560, -.45, COL)]))
    rows = [np.hstack(ims[i:i + 4] + [np.zeros_like(ims[0])] * (4 - len(ims[i:i + 4]))) for i in range(0, len(ims), 4)]; cv2.imwrite('/tmp/b/people.jpg', np.vstack(rows))
