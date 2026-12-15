# TEKNO K.O. — esqueleto común y poses para los 12 luchadores.
# Uso (dentro de Blender, después de tk_helpers/tk_body/tk_char):
#   arm = rig_char("MO")            # crea el esqueleto MO_rig con la guardia como reposo
#   pose_char("MO", POSES["MO"])    # aplica una pose (direcciones nuevas de huesos)
import bpy, math
from mathutils import Vector, Matrix, Quaternion

BONES = [  # nombre, cabeza, cola, padre, conectado
    ("pelvis", "hipC", "waist", None, False),
    ("chest", "waist", "neckB", "pelvis", True),
    ("head", "neckB", "headT", "chest", True),
    ("upper_L", "shL", "elL", "chest", False), ("fore_L", "elL", "haL", "upper_L", True),
    ("upper_R", "shR", "elR", "chest", False), ("fore_R", "elR", "haR", "upper_R", True),
    ("thigh_L", "hipL", "knL", "pelvis", False), ("shin_L", "knL", "anL", "thigh_L", True),
    ("thigh_R", "hipR", "knR", "pelvis", False), ("shin_R", "knR", "anR", "thigh_R", True),
]

def _joints(p):
    sc = next(s for s in bpy.data.scenes if (p + "_joints") in s.keys())
    J = {k: Vector(v) for k, v in sc[p + "_joints"].items()}
    J["hipC"] = (J["hipL"] + J["hipR"])/2
    J["waist"] = J["hipC"].lerp(J["neckB"], 0.35)
    J["headT"] = J["neckT"] + Vector((0, 0, 0.22))
    return sc, J

def _seg_d(q, a, b):
    ab = b - a; t = max(0.0, min(1.0, (q - a).dot(ab)/max(ab.length_squared, 1e-9)))
    return (q - (a + ab*t)).length

def rig_char(p):
    sc, J = _joints(p); col = bpy.data.collections[p]
    old = bpy.data.objects.get(p + "_rig")
    if old: bpy.data.objects.remove(old, do_unlink=True)
    ad = bpy.data.armatures.new(p + "_rig"); arm = bpy.data.objects.new(p + "_rig", ad); col.objects.link(arm)
    arm.show_in_front = True; arm.hide_render = True
    win = bpy.context.window; prev = win.scene; win.scene = sc
    bpy.context.view_layer.objects.active = arm
    for o in bpy.context.view_layer.objects: o.select_set(False)
    arm.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for n, h, t, par, con in BONES:
        b = ad.edit_bones.new(n); b.head = J[h]; b.tail = J[t]
        if par: b.parent = ad.edit_bones[par]; b.use_connect = con
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.context.view_layer.update()
    segs = {n: (J[h], J[t]) for n, h, t, _, _ in BONES}
    # piel: pesos por distancia a los segmentos (los dos huesos más cercanos)
    body = bpy.data.objects[p + "_body"]; M = body.matrix_world
    for n in segs:
        if n not in body.vertex_groups: body.vertex_groups.new(name=n)
    for v in body.data.vertices:
        q = M @ v.co
        ds = sorted(((_seg_d(q, *segs[n]), n) for n in segs))[:2]
        ws = [1.0/(d + 0.01)**4 for d, _ in ds]; s = sum(ws)
        for (d, n), w in zip(ds, ws): body.vertex_groups[n].add([v.index], w/s, 'REPLACE')
    for m in list(body.modifiers):
        if m.type == 'ARMATURE': body.modifiers.remove(m)
    am = body.modifiers.new("Rig", "ARMATURE"); am.object = arm
    body.modifiers.move(len(body.modifiers) - 1, 0)
    # el resto de piezas sigue al hueso más cercano (cabeza entera con su rig)
    for o in list(col.objects):
        if o in (arm, body) or o.parent is not None: continue
        if o.name == p + "_head_rig": bn = "head"
        else:
            bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; c = sum(bb, Vector())/8
            bn = min(segs, key=lambda n: _seg_d(c, *segs[n]))
            if bn == "chest" and c.z < J["waist"].z: bn = "pelvis"
        mw = o.matrix_world.copy(); o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = bn
        bpy.context.view_layer.update(); o.matrix_world = mw
    win.scene = prev
    return arm

def pose_char(p, P):
    """P: dict con direcciones nuevas por hueso (vector en espacio del esqueleto) y
    giros extra 'tilt' {hueso: (x, y, z) grados} aplicados después."""
    sc, J = _joints(p); arm = bpy.data.objects[p + "_rig"]
    win = bpy.context.window; prev = win.scene; win.scene = sc
    for pb in arm.pose.bones: pb.matrix_basis = Matrix()
    bpy.context.view_layer.update()
    for n, *_ in BONES:
        pb = arm.pose.bones[n]; tilt = P.get("tilt", {}).get(n)
        if n not in P and not tilt: continue
        bpy.context.view_layer.update()
        R = pb.bone.matrix_local; rest_dir = (R.to_3x3() @ Vector((0, 1, 0))).normalized()
        cur = pb.matrix.to_3x3() @ Vector((0, 1, 0))
        d = Vector(P[n]).normalized() if n in P else cur.normalized()
        rot = rest_dir.rotation_difference(d)
        if tilt:
            rot = (Matrix.Rotation(math.radians(tilt[2]), 3, 'Z') @ Matrix.Rotation(math.radians(tilt[1]), 3, 'Y')
                   @ Matrix.Rotation(math.radians(tilt[0]), 3, 'X') @ rot.to_matrix()).to_quaternion()
        pb.matrix = Matrix.Translation(pb.head) @ rot.to_matrix().to_4x4() @ R.to_3x3().to_4x4()
    bpy.context.view_layer.update()
    win.scene = prev

def V(x, y, z): return (x, y, z)

# Direcciones (x = izquierda del personaje, -y = hacia cámara, z = arriba).
POSES = {
    "JF": {"upper_R": V(-0.35, -0.15, 0.9), "fore_R": V(-0.05, -0.1, 1), "tilt": {"chest": (0, -6, 0), "head": (6, 0, 0)}},  # puño en alto
    "CH": {"upper_L": V(0.6, -0.1, 0.75), "fore_L": V(-0.45, 0.0, 0.8), "tilt": {"head": (0, 10, 0), "chest": (0, 4, 0)}},  # mano al cascos
    "JK": {"upper_R": V(-0.3, -0.95, 0.05), "fore_R": V(-0.05, -1, 0.05), "tilt": {"chest": (0, 0, 14)}},  # puñetazo con el guantelete
    "LM": {"upper_R": V(-0.2, -0.9, 0.2), "fore_R": V(0.05, -1, 0.15), "upper_L": V(0.35, 0.05, -0.95), "fore_L": V(0.2, -0.3, -0.9)},  # señala a cámara
    "MK": {"upper_L": V(0.75, -0.1, 0.65), "fore_L": V(0.3, -0.1, 0.95), "upper_R": V(-0.75, -0.1, 0.65), "fore_R": V(-0.3, -0.1, 0.95), "tilt": {"head": (-8, 0, 0)}},  # brazos arriba
    "RO": {"upper_R": V(-0.25, -0.9, 0.35), "fore_R": V(0.1, -1, 0.3), "upper_L": V(0.3, 0.1, -0.95), "fore_L": V(0.15, -0.2, -1), "tilt": {"chest": (0, 0, 18), "head": (0, 6, 0)}},  # pistola con los dedos
    "CO": {"upper_L": V(0.3, 0.05, -0.95), "fore_L": V(-0.25, -0.6, 0.0), "upper_R": V(-0.3, 0.05, -0.95), "fore_R": V(0.25, -0.6, 0.0), "tilt": {"head": (-6, 0, 0)}},  # manos juntas, frío
    "LE": {"upper_L": V(0.3, -0.1, 0.95), "fore_L": V(0.05, -0.05, 1), "tilt": {"chest": (0, 5, 0), "head": (-10, 0, 0)}},  # puño al cielo
    "BA": {"upper_R": V(-0.85, -0.05, 0.5), "fore_R": V(-0.15, -0.05, 1), "tilt": {"head": (0, -8, 0)}},  # saluda
    "TM": {"upper_R": V(-0.5, -0.2, 0.8), "fore_R": V(0.25, 0.1, 0.95), "tilt": {"chest": (0, 0, -10)}},  # hacha al hombro, en alto
    "MO": {"upper_L": V(0.55, -0.55, -0.1), "fore_L": V(0.15, -1, 0.05), "tilt": {"chest": (6, 0, 0), "head": (6, 0, 0)}},  # linterna al frente
    "AL": {"upper_R": V(-0.25, -0.55, 0.8), "fore_R": V(0.1, -0.6, 0.8), "tilt": {"head": (-12, 0, 0)}},  # graba en alto
}
