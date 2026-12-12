"""
MIKE&MONEY · Mike from the real M$M model of TEKNO K.O.

Opens the owner's tekno-ko-mesm-v1.blend (kept outside the repo, in Documentos/danz-blender/tekno-ko),
rigs the MK figure with tk_rig.py (copied from that folder), swaps the EEVEE-only Shader-to-RGB lighting
for a fixed-light normal ramp so Cycles can render it headless, thickens the outlines for sprite size,
enlarges the head x1.5 for readability and renders the same 8-frame walk and 3/4 camera as build_sprites.py.

Run:  python3 scripts/mike-money-3d/mike_tekno.py --blend <path>/tekno-ko-mesm-v1.blend \
          --samples 32 --head 1.5 --height 74 --hx -24 --hz -10 --out /tmp/mm3d/frames
then  python3 scripts/mike-money-3d/pack_atlas.py
"""
import math, os, sys
import bpy
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(__file__))
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
def arg(n, d=None): return ARGS[ARGS.index(n) + 1] if n in ARGS else d
BLEND = arg('--blend'); OUT = arg('--out', '/tmp/mk3/frames'); SAMPLES = int(arg('--samples', '24'))
HEAD = float(arg('--head', '1.25')); HEIGHT = float(arg('--height', '80')); OUTK = float(arg('--outline', '3.2'))
FRAMES = 8
HX = float(arg('--hx', '-14')); HZ = float(arg('--hz', '0'))
CELL_W, CELL_H, FOOT_X, FOOT_Y, R = 80, 96, 40, 88, 1.6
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
root.rotation_euler = (0, 0, math.radians(float(arg('--yaw', '34'))))

def V(x, y, z): return Vector((x, y, z)).normalized()
def walk(f):
    ph = f / FRAMES * math.tau
    P = {'pelvis': V(0, 0, 1), 'chest': V(0, -0.06, 1), 'head': V(0, -0.02, 1)}
    for side, sgn, off in (('L', 1, 0.0), ('R', -1, math.pi)):
        p = ph + off; th = 0.42 * math.sin(p)
        knee = 0.12 + 0.75 * max(0.0, math.sin(p - math.pi / 2)) ** 1.5
        P['thigh_' + side] = V(sgn * 0.06, -math.sin(th), -math.cos(th))
        P['shin_' + side] = V(sgn * 0.02, -math.sin(th - knee), -math.cos(th - knee))
        a = -0.38 * math.sin(p)  # arms swing against the legs
        P['upper_' + side] = V(sgn * 0.26, -math.sin(a), -math.cos(a))
        b = a + 0.55
        P['fore_' + side] = V(sgn * 0.12, -math.sin(b), -math.cos(b))
    P['tilt'] = {'chest': (0, 0, 4 * math.sin(ph)), 'head': (HX, 0, HZ - 3 * math.sin(ph))}
    return P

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
for f in range(FRAMES):
    tk_rig.pose_char('MK', walk(f))
    bpy.context.window.scene = sc
    root.location = (0, 0, 0); bpy.context.view_layer.update()
    x0, x1, y0, y1, z0, z1 = bounds()
    # Plant the lowest foot on the ground; centre the hips over the origin.
    hip = root.matrix_world @ arm.matrix_local @ arm.pose.bones['pelvis'].head
    root.location = (-hip.x, -hip.y, -z0); bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(OUT, f'mike-{f}.png')
    bpy.ops.render.render(write_still=True)
    print('frame', f, 'height', round((z1 - z0) * UPM, 1), flush=True)
if '--save' in ARGS: bpy.ops.wm.save_as_mainfile(filepath='/tmp/mk3/mike-posed.blend')
