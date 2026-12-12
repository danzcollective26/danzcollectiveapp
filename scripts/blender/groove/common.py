import bpy, math

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception:
        pass
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Punchy'
    world = bpy.data.worlds.new('World'); scene.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.004, 0.003, 0.008, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1
    return scene

def mat(name, color=(0.5, 0.5, 0.5), rough=0.4, metal=0.0, emit=None, strength=0.0, coat=0.0, alpha=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat:
        b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = strength
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
    return m

def emission(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (*color, 1); e.inputs['Strength'].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    return m

def put(obj, m):
    obj.data.materials.clear(); obj.data.materials.append(m); return obj

def cube(loc, size, m, bevel=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.object; o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL'); mod.width = bevel; mod.segments = 3
    bpy.ops.object.shade_smooth() if bevel else None
    return put(o, m)

def cyl(loc, r, depth, m, rot=(0, 0, 0), verts=48, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL'); mod.width = bevel; mod.segments = 3
    bpy.ops.object.shade_smooth()
    return put(o, m)

def sphere(loc, r, m, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=32, ring_count=16)
    o = bpy.context.object; o.scale = scale; bpy.ops.object.shade_smooth(); return put(o, m)

def torus(loc, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=64, minor_segments=16)
    o = bpy.context.object; bpy.ops.object.shade_smooth(); return put(o, m)

def cone(loc, r1, r2, depth, m, rot=(0, 0, 0), verts=48):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object; bpy.ops.object.shade_smooth(); return put(o, m)

def outline(obj, width=0.02, color=(0.02, 0.01, 0.03)):
    """Toon inverted-hull outline."""
    m = bpy.data.materials.get('outline')
    if not m:
        m = emission('outline', color, 1.0)
        m.use_backface_culling = True
    obj.data.materials.append(m)
    s = obj.modifiers.new('outline', 'SOLIDIFY'); s.thickness = width; s.offset = 1; s.use_flip_normals = True
    s.material_offset = len(obj.data.materials) - 1
    return obj

def area(loc, rot, size, color, energy, shape='RECTANGLE', size_y=None):
    bpy.ops.object.light_add(type='AREA', location=loc, rotation=rot)
    l = bpy.context.object; l.data.shape = shape; l.data.size = size
    if size_y: l.data.size_y = size_y
    l.data.color = color; l.data.energy = energy; return l

def spot(loc, target, color, energy, angle=0.35, blend=0.3):
    bpy.ops.object.light_add(type='SPOT', location=loc)
    l = bpy.context.object; l.data.color = color; l.data.energy = energy
    l.data.spot_size = angle; l.data.spot_blend = blend; l.data.shadow_soft_size = 0.05
    d = [target[i] - loc[i] for i in range(3)]
    import mathutils
    l.rotation_euler = mathutils.Vector(d).to_track_quat('-Z', 'Y').to_euler()
    return l

def camera(loc, target, lens=35, ortho=None):
    import mathutils
    bpy.ops.object.camera_add(location=loc)
    c = bpy.context.object
    d = mathutils.Vector(target) - mathutils.Vector(loc)
    c.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    c.data.lens = lens
    if ortho:
        c.data.type = 'ORTHO'; c.data.ortho_scale = ortho
    bpy.context.scene.camera = c
    return c
