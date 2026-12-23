"""
MIKE&MONEY · Mike from the real M$M model of TEKNO K.O.

Opens the owner's tekno-ko-mesm-v1.blend (kept outside the repo, in Documentos/danz-blender/tekno-ko),
rigs the MK figure with tk_rig.py (copied from that folder), re-skins the body with Blender's heat weights
(each leg and arm kept on its own bones), swaps the EEVEE-only Shader-to-RGB lighting
for a fixed-light normal ramp so Cycles can render it headless, thickens the outlines for sprite size,
enlarges the head x1.5 for readability, plants flat shoes under the ankles and renders an 8-frame walk
(relaxed arms, knee bend on the swing leg) with the same 3/4 camera as build_sprites.py.

Run:  python3 scripts/mike-money-3d/mike_tekno.py --blend <path>/tekno-ko-mesm-v1.blend --out /tmp/mm3d/frames
      (add --idle --yaw 0 --hz 0 for the standing row, mikeidle-*.png, facing the camera)
then  python3 scripts/mike-money-3d/pack_atlas.py
"""
import math, os, sys
import bpy
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(__file__))
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
def arg(n, d=None): return ARGS[ARGS.index(n) + 1] if n in ARGS else d
BLEND = arg('--blend'); OUT = arg('--out', '/tmp/mk3/frames'); SAMPLES = int(arg('--samples', '32'))
# MM48: head x1.8 (was 1.5): a 3-heads-tall hero whose face reads on a phone.
HEAD = float(arg('--head', '1.8')); HEIGHT = float(arg('--height', '68')); OUTK = float(arg('--outline', '3.2'))
FRAMES = 8
HX = float(arg('--hx', '-22')); HZ = float(arg('--hz', '-34'))
CELL_W, CELL_H, FOOT_X, FOOT_Y = 80, 96, 40, 88
R = float(arg('--r', '2.4'))  # MM36: 2.4 px per unit (was 1.6)
UPM = 74.0
LIGHT = Vector((-0.45, -0.55, 0.75)).normalized()

bpy.ops.wm.open_mainfile(filepath=BLEND)
sc = bpy.data.scenes['TEKNO_Mike']
bpy.context.window.scene = sc
for s in list(bpy.data.scenes):
    if s != sc: bpy.data.scenes.remove(s)
for o in list(sc.objects):
    if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o, do_unlink=True)

import tk_rig
arm = tk_rig.rig_char('MK')
col = bpy.data.collections['MK']

# Better skin: Blender's heat-diffusion weights, then keep each leg (and arm) on its own bones so the
# jeans don't drag the other leg along when they cross.
body = bpy.data.objects['MK_body']
for md in list(body.modifiers):
    if md.type == 'ARMATURE': body.modifiers.remove(md)
body.vertex_groups.clear()
vl = bpy.context.view_layer
for o in vl.objects: o.select_set(False)
body.select_set(True); arm.select_set(True); vl.objects.active = arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO', keep_transform=True)
amod = next(md for md in body.modifiers if md.type == 'ARMATURE')
bpy.ops.object.select_all(action='DESELECT'); vl.objects.active = body
while body.modifiers.find(amod.name) > 0: bpy.ops.object.modifier_move_up(modifier=amod.name)
amod.use_deform_preserve_volume = True
ss = body.modifiers.new('Smooth', 'SUBSURF'); ss.levels = ss.render_levels = 1
while body.modifiers.find(ss.name) > 1: bpy.ops.object.modifier_move_up(modifier=ss.name)
JJ = {k: Vector(v) for k, v in sc['MK_joints'].items()}
crotch = (JJ['hipL'].z + JJ['hipR'].z) / 2 - 0.06
def segd(q, a, b):
    ab = b - a; t = max(0.0, min(1.0, (q - a).dot(ab) / ab.length_squared)); return (q - (a + ab * t)).length
G = {g.name: g for g in body.vertex_groups}
M = body.matrix_world
for v in body.data.vertices:
    q = M @ v.co; ws = {body.vertex_groups[g.group].name: g.weight for g in v.groups}
    drop = set()
    if q.z < crotch + 0.12:
        dl = min(segd(q, JJ['hipL'], JJ['knL']), segd(q, JJ['knL'], JJ['anL']))
        dr = min(segd(q, JJ['hipR'], JJ['knR']), segd(q, JJ['knR'], JJ['anR']))
        drop |= {'thigh_R', 'shin_R'} if dl < dr else {'thigh_L', 'shin_L'}
        if q.z < crotch: drop |= {'chest', 'upper_L', 'upper_R', 'fore_L', 'fore_R'}
    if any(k.endswith('_L') and k.startswith(('upper', 'fore')) for k in ws) and q.z > crotch:
        da = min(segd(q, JJ['shL'], JJ['elL']), segd(q, JJ['elL'], JJ['haL']))
        db = min(segd(q, JJ['shR'], JJ['elR']), segd(q, JJ['elR'], JJ['haR']))
        drop |= {'upper_R', 'fore_R'} if da < db else {'upper_L', 'fore_L'}
    keep = {k: w for k, w in ws.items() if k not in drop}
    if not keep: continue
    t = sum(keep.values()) or 1
    for k in ws:
        if k in drop: G[k].remove([v.index])
        else: G[k].add([v.index], keep[k] / t, 'REPLACE')

# Lighting: swap the EEVEE-only Shader-to-RGB for a fixed-light normal dot product (Cycles).
for m in bpy.data.materials:
    if not m.use_nodes: continue
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'SHADERTORGB': continue
        geo = nt.nodes.new('ShaderNodeNewGeometry')
        d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; d.inputs[1].default_value = LIGHT
        nt.links.new(geo.outputs['Normal'], d.inputs[0])
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -0.35; mr.inputs['From Max'].default_value = 1.0
        nt.links.new(d.outputs['Value'], mr.inputs['Value'])
        for out in n.outputs:
            for l in list(out.links):
                to = l.to_socket; nt.links.remove(l)
                nt.links.new(mr.outputs['Result'], to)
    if m.name == 'TK_outline':
        nt.nodes.clear()
        o = nt.nodes.new('ShaderNodeOutputMaterial'); g = nt.nodes.new('ShaderNodeNewGeometry')
        em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.0070, 0.0040, 0.0100, 1)
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(g.outputs['Backfacing'], mx.inputs['Fac']); nt.links.new(em.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], o.inputs['Surface'])

# Thicker outlines so they survive the small sprite size (facial details stay fine).
FINE = ('eye', 'iris', 'lid', 'catch', 'tufts', 'link', 'pendant', 'watch')
for o in col.all_objects:
    for md in getattr(o, 'modifiers', []):
        if md.type == 'SOLIDIFY' and md.use_flip_normals:
            md.thickness *= (1.6 if any(k in o.name for k in FINE) else OUTK)

# Arcade look (--style plain keeps the original model's colours): purple tee, black denim, red trainers,
# shadows tinted violet instead of grey, and black sunglasses with a gold rim.
STYLE = arg('--style', 'cool')
def set_base(name, rgb):
    for n in bpy.data.materials[name].node_tree.nodes:
        if n.type == 'MIX' and n.blend_type == 'MULTIPLY':
            a = next(i for i in n.inputs if i.name == 'A' and i.enabled); a.default_value = (*rgb, 1)
def tint_shadows(name, dark, mid):
    for n in bpy.data.materials[name].node_tree.nodes:
        if n.type == 'VALTORGB':
            e = n.color_ramp.elements; e[0].color = (*dark, 1); e[1].color = (*mid, 1)
def flat_mat(name, rgb):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*rgb, 1)
    nt.links.new(em.outputs[0], o.inputs['Surface']); return m
if STYLE == 'cool':
    for name, rgb in (('TK_tee_mk', (0.24, 0.08, 0.60)), ('TK_jeans_mk', (0.07, 0.07, 0.11)), ('TK_shoe_mk', (0.95, 0.12, 0.18)), ('TK_sole_mk', (1.0, 1.0, 1.0))):
        set_base(name, rgb)
    for name in ('TK_tee_mk', 'TK_jeans_mk', 'TK_shoe_mk', 'TK_sole_mk', 'TK_skin_mk', 'TK_hand_mk', 'TK_hair_mk', 'TK_gold'):
        tint_shadows(name, (0.36, 0.28, 0.52), (0.62, 0.56, 0.72))
    hr0 = bpy.data.objects['MK_head_rig']; outline = bpy.data.materials['TK_outline']
    lens, rim = flat_mat('MM_lens', (0.015, 0.012, 0.03)), flat_mat('MM_rim', (1.0, 0.72, 0.12))
    glint = flat_mat('MM_glint', (0.85, 0.95, 1.0))
    def part(name, loc, size, mat, outl=True, prim='cube'):
        if prim == 'cube': bpy.ops.mesh.primitive_cube_add(size=1)
        else: bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=0.5)
        o = bpy.context.active_object; o.name = name; o.scale = size; bpy.ops.object.transform_apply(scale=True)
        o.data.materials.append(mat)
        if prim != 'cube': bpy.ops.object.shade_smooth()
        if outl:
            o.data.materials.append(outline)
            sd = o.modifiers.new('Outline', 'SOLIDIFY'); sd.thickness = 0.004; sd.use_flip_normals = True; sd.material_offset = 1; sd.offset = 1
        for c in o.users_collection: c.objects.unlink(o)
        col.objects.link(o); o.parent = hr0; o.location = loc; return o
    for sx in (1, -1):
        # MM48: bigger lenses with a bigger glint, his signature.
        part(f'MM_lens_{sx}', (sx * 0.041, -0.092, 0.162), (0.090, 0.026, 0.060), lens, prim='sphere')
        part(f'MM_glint_{sx}', (sx * 0.041 - 0.018, -0.1065, 0.177), (0.028, 0.003, 0.009), glint, outl=False, prim='sphere')
        part(f'MM_arm_{sx}', (sx * 0.084, -0.045, 0.168), (0.006, 0.09, 0.008), rim)
    part('MM_bridge', (0, -0.094, 0.171), (0.020, 0.008, 0.008), rim)
    # MM48: a big gold bum bag worn across the hips, so Mike's outline is his own even in a crowd.
    if '--no-pack' not in ARGS:
        hz = (JJ['hipL'].z + JJ['hipR'].z) / 2 + 0.05
        front = min((body.matrix_world @ v.co).y for v in body.data.vertices if abs((body.matrix_world @ v.co).z - hz) < 0.04)
        bpy.ops.mesh.primitive_cube_add(size=1); pk = bpy.context.active_object; pk.name = 'MM_pack'
        pk.scale = (0.25, 0.08, 0.12); bpy.ops.object.transform_apply(scale=True)
        bev = pk.modifiers.new('Bevel', 'BEVEL'); bev.width = 0.025; bev.segments = 3
        pk.data.materials.append(bpy.data.materials['TK_gold']); pk.data.materials.append(outline)
        sd = pk.modifiers.new('Outline', 'SOLIDIFY'); sd.thickness = 0.006; sd.use_flip_normals = True; sd.material_offset = 1; sd.offset = 1
        bpy.ops.object.shade_smooth()
        for c in pk.users_collection: c.objects.unlink(pk)
        col.objects.link(pk)
        pk.location = ((JJ['hipL'].x + JJ['hipR'].x) / 2 + 0.02, front - 0.03, hz + 0.02); pk.rotation_euler = (0, math.radians(-8), 0)
        zip_ = part('MM_zip', (0, 0, 0), (0.22, 0.004, 0.012), lens, outl=False); zip_.parent = None
        bpy.context.view_layer.update()
        zip_.location = pk.location + Vector((0, -0.043, 0.02)); zip_.rotation_euler = pk.rotation_euler
        for o in (pk, zip_):
            bpy.context.view_layer.update(); mw = o.matrix_world.copy()
            o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = 'pelvis'; bpy.context.view_layer.update(); o.matrix_world = mw

# Height of the model in its guard rest pose.
bpy.context.view_layer.update()
def bounds():
    zs = []; xs = []; ys = []
    dg = bpy.context.evaluated_depsgraph_get()
    for name in ('MK_body', 'MK_sole_L', 'MK_sole_R', 'MK_hair', 'MK_shoe_L', 'MK_shoe_R'):
        o = bpy.data.objects[name].evaluated_get(dg); me = o.to_mesh()
        for v in me.vertices:
            w = o.matrix_world @ v.co; xs.append(w.x); ys.append(w.y); zs.append(w.z)
        o.to_mesh_clear()
    return min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)
bpy.data.objects['MK_hem'].hide_render = True
hr = bpy.data.objects['MK_head_rig']; hr.scale = (HEAD, HEAD, HEAD)

root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
for o in list(col.all_objects) + [arm]:
    if o.parent is None and o != root: o.parent = root
J = {k: Vector(v) for k, v in sc['MK_joints'].items()}
tall = (J['neckT'].z + 0.22) * 1.0
S = HEIGHT / UPM / tall
root.scale = (S, S, S)
root.rotation_euler = (0, 0, math.radians(float(arg('--yaw', '72'))))

def V(x, y, z): return Vector((x, y, z)).normalized()
def walk(f):
    ph = f / FRAMES * math.tau
    P = {'pelvis': V(0, 0.0, 1), 'chest': V(0, -0.05, 1), 'head': V(0, -0.03, 1)}
    for side, sgn, off in (('L', 1, 0.0), ('R', -1, math.pi)):
        p = ph + off
        th = 0.40 * math.sin(p + 0.7)                     # thigh swing (+ = forward)
        knee = 0.06 + 0.95 * max(0.0, math.cos(p)) ** 2  # bend on the swing leg, straight on the stance leg
        P['thigh_' + side] = V(sgn * 0.0, -math.sin(th), -math.cos(th))
        P['shin_' + side] = V(sgn * 0.0, -math.sin(th - knee), -math.cos(th - knee))
        a = -0.30 * math.sin(p)  # arms swing against the legs, hanging close to the body
        P['upper_' + side] = V(sgn * 0.16, -math.sin(a), -math.cos(a))
        b = a + 0.32 + 0.12 * max(0.0, -math.sin(p))
        P['fore_' + side] = V(sgn * 0.06, -math.sin(b), -math.cos(b))
    P['tilt'] = {'pelvis': (0, 0, -5 * math.sin(ph)), 'chest': (0, 0, 6 * math.sin(ph)), 'head': (HX, 0, HZ - 4 * math.sin(ph))}
    return P

# Shoes follow the ankles but stay flat and point forward (in the guard pose they were splayed).
FEET = {}
for side in ('L', 'R'):
    for part, dz in (('shoe', -0.03), ('sole', -0.08)):
        o = bpy.data.objects[f'MK_{part}_{side}']; mw = o.matrix_world.copy()
        o.parent = root; o.parent_type = 'OBJECT'; o.matrix_parent_inverse = Matrix()
        o.rotation_euler = (0, 0, 0); FEET[o] = (side, Vector((0, -0.06, dz)))
def place_feet():
    bpy.context.view_layer.update()
    for o, (side, off) in FEET.items():
        o.location = arm.pose.bones['shin_' + side].tail + off

# Camera: same as the rest of the cast.
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0; sc.cycles.transparent_max_bounces = 32
sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.render.resolution_x = round(CELL_W * R); sc.render.resolution_y = round(CELL_H * R); sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = CELL_W / UPM
elev = math.radians(28); d = 10
sy = (FOOT_Y - CELL_H / 2) / UPM
cam.location = (0, -d * math.cos(elev), d * math.sin(elev)); cam.rotation_euler = (math.pi / 2 - elev, 0, 0)
up = cam.rotation_euler.to_matrix() @ Vector((0, 1, 0)); cam.location = cam.location + up * sy

os.makedirs(OUT, exist_ok=True)
DEPTH = 0.0
def idle(f):
    # Standing at ease: a slow breath, weight shifting a touch, hands loose.
    t = f / FRAMES * math.tau
    P = {'pelvis': V(0, 0, 1), 'chest': V(0, -0.04 - 0.02 * math.sin(t), 1), 'head': V(0, -0.03, 1)}
    for side, sgn in (('L', 1), ('R', -1)):
        P['thigh_' + side] = V(sgn * 0.07, 0.0, -1); P['shin_' + side] = V(sgn * 0.02, 0.03, -1)
        P['upper_' + side] = V(sgn * (0.2 + 0.015 * math.sin(t)), 0.02, -1)
        P['fore_' + side] = V(sgn * 0.08, -0.3, -1)
    P['tilt'] = {'chest': (0, 0, 2 * math.sin(t)), 'head': (HX + 2 * math.sin(t), 0, HZ)}
    return P

POSE, NAME = (idle, 'mikeidle') if '--idle' in ARGS else (walk, 'mike')
for f in range(FRAMES):
    tk_rig.pose_char('MK', POSE(f)); bpy.context.window.scene = sc; root.location = (0, 0, 0); bpy.context.view_layer.update()
    aL = root.matrix_world @ arm.pose.bones['shin_L'].tail; aR = root.matrix_world @ arm.pose.bones['shin_R'].tail
    DEPTH = max(DEPTH, (aL.y + aR.y) / 2 - min(aL.y, aR.y) + 0.06)
print('depth', DEPTH)
def idle(f):
    # Standing at ease: a slow breath, weight shifting a touch, hands loose.
    t = f / FRAMES * math.tau
    P = {'pelvis': V(0, 0, 1), 'chest': V(0, -0.04 - 0.02 * math.sin(t), 1), 'head': V(0, -0.03, 1)}
    for side, sgn in (('L', 1), ('R', -1)):
        P['thigh_' + side] = V(sgn * 0.07, 0.0, -1); P['shin_' + side] = V(sgn * 0.02, 0.03, -1)
        P['upper_' + side] = V(sgn * (0.2 + 0.015 * math.sin(t)), 0.02, -1)
        P['fore_' + side] = V(sgn * 0.08, -0.3, -1)
    P['tilt'] = {'chest': (0, 0, 2 * math.sin(t)), 'head': (HX + 2 * math.sin(t), 0, HZ)}
    return P

POSE, NAME = (idle, 'mikeidle') if '--idle' in ARGS else (walk, 'mike')
for f in range(FRAMES):
    tk_rig.pose_char('MK', POSE(f))
    bpy.context.window.scene = sc
    place_feet()
    root.location = (0, 0, 0); bpy.context.view_layer.update()
    x0, x1, y0, y1, z0, z1 = bounds()
    # Plant the lowest foot on the ground; centre the hips over the origin.
    aL = root.matrix_world @ arm.pose.bones['shin_L'].tail; aR = root.matrix_world @ arm.pose.bones['shin_R'].tail
    hip = Vector(((aL.x + aR.x) / 2, (aL.y + aR.y) / 2 - DEPTH, 0))  # steady anchor that keeps the nearest foot in the cell
    root.location = (-hip.x, -hip.y, -z0); bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(OUT, f'{NAME}-{f}.png')
    bpy.ops.render.render(write_still=True)
    print('frame', f, 'height', round((z1 - z0) * UPM, 1), flush=True)
if '--save' in ARGS: bpy.ops.wm.save_as_mainfile(filepath='/tmp/mk3/mike-posed.blend')

# --portrait: one square close-up of the head for the HUD badge (face-v1.webp), same look as the sprites.
if '--portrait' in ARGS:
    tk_rig.pose_char('MK', idle(0)); place_feet(); root.location = (0, 0, 0); bpy.context.view_layer.update()
    head = bpy.data.objects['MK_head'].matrix_world.translation.copy()
    sc.render.resolution_x = sc.render.resolution_y = 192
    sc.cycles.samples = max(SAMPLES, 64)
    cam.data.ortho_scale = float(arg('--zoom', '0.55'))
    pel = math.radians(8)
    cam.rotation_euler = (math.pi / 2 - pel, 0, 0)
    cam.location = head + Vector((0, -10 * math.cos(pel), 10 * math.sin(pel))) + Vector((0, 0, float(arg('--lift', '0.0'))))
    sc.render.filepath = os.path.join(OUT, 'mike-face.png')
    bpy.ops.render.render(write_still=True)
    print('portrait', head, flush=True)
