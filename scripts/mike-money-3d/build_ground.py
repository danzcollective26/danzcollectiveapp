"""
MIKE&MONEY · seamless 3D floor tiles for the cities (cobbles, pavement, slabs and asphalt).

Each tile is real geometry (bevelled stones with a little random tilt) lit by the same key light as the cast,
rendered straight from above. The stones repeat with the tile's period, so the rendered square tiles seamlessly.
Output: public/arcade/mike-money/ground-3d-v3.webp, a strip of TILE px squares in the order of TILES.

Run:  python3 scripts/mike-money-3d/build_ground.py [--samples 48]
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from build_sprites import hexrgb, LIGHT, arg

T = 160            # tile period in game units
PX = 2             # pixels per unit in the atlas
SAMPLES = int(arg('--samples', '48'))
HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = '/tmp/mm3d/ground'
TILES = ['adoquin', 'acera', 'asfalto', 'losa', 'ladrillo', 'cesped', 'albero']


def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
    sc.cycles.max_bounces = 3; sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: sc.cycles.use_denoising = False
    sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x = sc.render.resolution_y = T * PX
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = hexrgb('#8a90b8'); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.55
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = T; cam.location = (T / 2, T / 2, 200)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
    sun.data.energy = 3.2; sun.data.angle = math.radians(6); sun.data.color = hexrgb('#fff0d8')[:3]
    sun.rotation_euler = Vector(LIGHT).to_track_quat('Z', 'Y').to_euler()
    return sc


def mat(name, base, jitter=0.08, rough=0.85):
    """Diffuse stone; every object gets a slightly different value and hue from its random id."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; l = m.node_tree.links
    bsdf = n['Principled BSDF']; bsdf.inputs['Roughness'].default_value = rough
    info = n.new('ShaderNodeObjectInfo')
    hsv = n.new('ShaderNodeHueSaturation'); hsv.inputs['Color'].default_value = hexrgb(base)
    h = n.new('ShaderNodeMapRange'); h.inputs['To Min'].default_value = 0.5 - jitter * 0.25; h.inputs['To Max'].default_value = 0.5 + jitter * 0.25
    v = n.new('ShaderNodeMapRange'); v.inputs['To Min'].default_value = 1 - jitter * 2; v.inputs['To Max'].default_value = 1 + jitter * 2
    l.new(info.outputs['Random'], h.inputs['Value']); l.new(info.outputs['Random'], v.inputs['Value'])
    l.new(h.outputs['Result'], hsv.inputs['Hue']); l.new(v.outputs['Result'], hsv.inputs['Value'])
    l.new(hsv.outputs['Color'], bsdf.inputs['Base Color'])
    return m


def ground_plane(color, z=0.0):
    bpy.ops.mesh.primitive_plane_add(size=T * 3, location=(T / 2, T / 2, z))
    bpy.context.active_object.data.materials.append(mat('grout', color, 0.0, 1.0))


def stone(x, y, w, h, height, m, bevel, rnd, tilt=0.025, rot=0.0):
    """A bevelled block, repeated in the 8 neighbouring tiles so the render wraps."""
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.active_object
    o.scale = (w, h, height); bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'NONE'
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m)
    rx, ry, rz = (rnd.random() - 0.5) * tilt, (rnd.random() - 0.5) * tilt, rot + (rnd.random() - 0.5) * tilt
    dz = (rnd.random() - 0.5) * height * 0.25
    o.rotation_euler = (rx, ry, rz); o.location = (x, y, height / 2 + dz)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            if i == 0 and j == 0: continue
            if not (-w < x + i * T < T + w and -h < y + j * T < T + h): continue
            c = o.copy(); c.location = (x + i * T, y + j * T, o.location.z); bpy.context.scene.collection.objects.link(c)


def adoquin(rnd):
    """Madrid: warm granite setts in staggered rows."""
    ground_plane('#1e1714')
    m = mat('sett', '#8a7462', 0.12)
    rows, cols = 10, 6
    sh, sw = T / rows, T / cols
    for r in range(rows):
        for c in range(cols):
            x = c * sw + (sw / 2 if r % 2 else 0) + sw / 2
            stone(x % T, r * sh + sh / 2, sw - 2.2, sh - 2.2, 5, m, 2.4, rnd, 0.06)


def acera(rnd):
    """Pavement: light square slabs with a raised grid of small studs (Madrid style)."""
    ground_plane('#5d5a5c')
    m = mat('slab', '#b9b2a6', 0.05, 0.9)
    n = 4; s = T / n
    for r in range(n):
        for c in range(n):
            stone(c * s + s / 2, r * s + s / 2, s - 1.6, s - 1.6, 3, m, 1.0, rnd, 0.01)
            for a in range(3):
                for b in range(3):
                    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=s * 0.11, depth=1.2, location=(c * s + s * (a + 1) / 4, r * s + s * (b + 1) / 4, 3.6))
                    o = bpy.context.active_object; o.data.materials.append(m)
                    bb = o.modifiers.new('b', 'BEVEL'); bb.width = 0.5; bb.segments = 2


def asfalto(rnd, dark='#2a2a30', light='#4a4a52', scale=9, bumpk=0.35):
    """Asphalt: a plane with fine bumps; colour noise comes from a tiling 4D noise."""
    bpy.ops.mesh.primitive_plane_add(size=T, location=(T / 2, T / 2, 0))
    o = bpy.context.active_object
    m = bpy.data.materials.new('asphalt'); m.use_nodes = True
    n = m.node_tree.nodes; l = m.node_tree.links; bsdf = n['Principled BSDF']; bsdf.inputs['Roughness'].default_value = 0.9
    tc = n.new('ShaderNodeTexCoord')
    # Periodic coordinates: map (u, v) onto two circles so 4D noise wraps on both axes.
    sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['UV'], sep.inputs[0])
    def trig(src, op):
        mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = 2 * math.pi; l.new(src, mm.inputs[0])
        t = n.new('ShaderNodeMath'); t.operation = op; l.new(mm.outputs[0], t.inputs[0]); return t.outputs[0]
    comb = n.new('ShaderNodeCombineXYZ')
    l.new(trig(sep.outputs['X'], 'COSINE'), comb.inputs['X']); l.new(trig(sep.outputs['X'], 'SINE'), comb.inputs['Y']); l.new(trig(sep.outputs['Y'], 'COSINE'), comb.inputs['Z'])
    w4 = trig(sep.outputs['Y'], 'SINE')
    noise = n.new('ShaderNodeTexNoise'); noise.noise_dimensions = '4D'; noise.inputs['Scale'].default_value = scale; noise.inputs['Detail'].default_value = 8
    l.new(comb.outputs[0], noise.inputs['Vector']); l.new(w4, noise.inputs['W'])
    ramp = n.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements
    e[0].position = 0.35; e[0].color = hexrgb(dark); e[1].position = 0.65; e[1].color = hexrgb(light)
    l.new(noise.outputs['Fac'], ramp.inputs['Fac']); l.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = bumpk
    l.new(noise.outputs['Fac'], bump.inputs['Height']); l.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    o.data.materials.append(m)


def cesped(rnd):
    """Park lawn (El Retiro, Beihai): mottled grass with tufts and a few daisies, all wrapping."""
    asfalto(rnd, '#2f6a2a', '#5f9a3a', 14, 0.8)
    blade = mat('tuft', '#4f8f34', 0.25, 0.95); flower = mat('daisy', '#f4efe0', 0.05, 0.6); heart = mat('heart', '#f2c230', 0.05, 0.6)
    for _ in range(70):
        x, y = rnd.random() * T, rnd.random() * T
        for k in range(3):
            stone(x + (rnd.random() - 0.5) * 4, y + (rnd.random() - 0.5) * 4, 0.9, 0.9, 3 + rnd.random() * 3, blade, 0.3, rnd, 0.9, rnd.random() * 3)
    for _ in range(9):
        x, y = rnd.random() * T, rnd.random() * T
        stone(x, y, 3.2, 3.2, 1.2, flower, 1.2, rnd, 0.05)
        stone(x, y, 1.4, 1.4, 1.8, heart, 0.6, rnd, 0.0)


def albero(rnd):
    """Park paths: packed sand with fine gravel."""
    asfalto(rnd, '#9a7a4e', '#c9a46a', 22, 0.5)
    pebble = mat('pebble', '#8a7058', 0.2, 0.9)
    for _ in range(60):
        stone(rnd.random() * T, rnd.random() * T, 1.6 + rnd.random() * 1.6, 1.4 + rnd.random() * 1.4, 0.9, pebble, 0.6, rnd, 0.2, rnd.random() * 3)


def losa(rnd):
    """Pekín: big grey stone slabs in running courses of varied length."""
    ground_plane('#1a181e')
    m = mat('slab', '#7a7884', 0.1)
    rows = 4; h = T / rows
    for r in range(rows):
        x = rnd.random() * 30
        lens = []
        while sum(lens) < T - 30: lens.append(rnd.choice([40, 50, 60, 70]))
        rest = T - sum(lens)
        if rest < 30: lens[-1] += rest
        else: lens.append(rest)
        for L in lens:
            stone((x + L / 2) % T, r * h + h / 2, L - 2.4, h - 2.4, 5, m, 1.6, rnd, 0.03)
            x += L


def ladrillo(rnd):
    """Pekín pavement: grey bricks in basket weave."""
    ground_plane('#24212a')
    m = mat('brick', '#6a5f66', 0.12)
    for k in range(T // 20):
        for q in range(T // 20):
            x, y = k * 20, q * 20
            if (k + q) % 2:
                for d in (5, 15): stone(x + 10, y + d, 18.4, 8.4, 4, m, 1.2, rnd, 0.04)
            else:
                for d in (5, 15): stone(x + d, y + 10, 8.4, 18.4, 4, m, 1.2, rnd, 0.04)

if __name__ == '__main__':
    os.makedirs(OUT_DIR, exist_ok=True)
    only = set(arg('--only', '').split(',')) - {''}
    for name in TILES:
        if only and name not in only: continue
        sc = scene(); globals()[name](random.Random(name))
        sc.render.filepath = os.path.join(OUT_DIR, f'{name}.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', name, flush=True)
    from PIL import Image
    from grade import grade
    tiles = [grade(Image.open(os.path.join(OUT_DIR, f'{n}.png')), 1.2, 1.05).convert('RGB') for n in TILES]
    strip = Image.new('RGB', (T * PX * len(tiles), T * PX))
    for i, t in enumerate(tiles): strip.paste(t, (i * T * PX, 0))
    dst = os.path.join(HERE, '../../public/arcade/mike-money/ground-3d-v3.webp')
    strip.save(dst, 'WEBP', quality=86, method=6)
    print(dst, strip.size, os.path.getsize(dst) // 1024, 'KB')
