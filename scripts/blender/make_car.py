"""架空の乗用車（ハッチバック寄りの5ドア）をBlenderで一から生成し、glTF(.glb)で書き出す。

使い方（画面なしで実行）:
  blender -b -P scripts/blender/make_car.py -- --out public/models/car.glb --preview out/car-preview

座標：Blenderは Z が上、車の前は +Y。glTF 書き出し時に Y が上・前が -Z に変換される。
単位：メートル（全長 約4.4m、全幅 約1.78m、全高 約1.45m）。
実在の車種・ロゴには似せていない（架空デザイン）。
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = arg("--out", "public/models/car.glb")
PREVIEW = arg("--preview")
SAMPLES = int(arg("--samples", "48"))

# ------------------------------------------------------------------ 寸法
WHEEL_R = 0.33  # タイヤ半径
WHEEL_W = 0.22  # タイヤ幅
WHEELBASE = 2.70
TRACK = 1.52  # 左右タイヤの中心間
AXLES = (WHEELBASE / 2, -WHEELBASE / 2)  # 前・後の y

# ------------------------------------------------------------------ 初期化
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, color, rough=0.5, metal=0.0, coat=0.0, emit=None, strength=0.0, alpha=1.0, ior=1.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["IOR"].default_value = ior
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.05
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = strength
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND"
    return m


M = {
    # 塗装：three.js 側で名前 "Paint" を見つけて色を差し替える
    "paint": material("Paint", (0.45, 0.025, 0.02), rough=0.32, metal=0.15, coat=1.0),
    "glass": material("Glass", (0.02, 0.025, 0.03), rough=0.04, metal=0.0, coat=1.0, ior=1.5),
    "trim": material("Trim", (0.015, 0.015, 0.017), rough=0.45),
    "gloss_black": material("GlossBlack", (0.01, 0.01, 0.012), rough=0.15, coat=1.0),
    "rubber": material("Rubber", (0.008, 0.008, 0.008), rough=0.92),
    "rim": material("Rim", (0.62, 0.63, 0.65), rough=0.25, metal=1.0),
    "rim_dark": material("RimDark", (0.12, 0.12, 0.13), rough=0.4, metal=1.0),
    "brake": material("Brake", (0.35, 0.35, 0.36), rough=0.5, metal=1.0),
    "chrome": material("Chrome", (0.9, 0.9, 0.92), rough=0.08, metal=1.0),
    "head": material("HeadLight", (0.9, 0.92, 1.0), rough=0.1, emit=(0.9, 0.95, 1.0), strength=4.0),
    "head_lens": material("HeadLens", (0.2, 0.22, 0.25), rough=0.05, metal=0.6),
    # three.js 側でブレーキ時に発光を強める
    "tail": material("TailLight", (0.35, 0.0, 0.0), rough=0.15, emit=(1.0, 0.02, 0.01), strength=1.5),
    "plate": material("Plate", (0.85, 0.86, 0.84), rough=0.4),
    "liner": material("Liner", (0.01, 0.01, 0.01), rough=0.95),
}


def new_obj(name, bm, mats):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    for m in mats:
        me.materials.append(m)
    return ob


def apply_mods(ob):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.view_layer.objects:
        o.select_set(o == ob)
    for mod in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def smooth(ob, angle=40):
    for p in ob.data.polygons:
        p.use_smooth = True
    if hasattr(ob.data, "use_auto_smooth"):  # Blender 4.0
        ob.data.use_auto_smooth = True
        ob.data.auto_smooth_angle = math.radians(angle)
    else:  # Blender 4.1+
        bpy.context.view_layer.objects.active = ob
        for o in bpy.context.view_layer.objects:
            o.select_set(o == ob)
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))


# ------------------------------------------------------------------ ボディ（断面を並べてロフト → サブディビジョン）
# y: 前後位置, zb: 床下, w: 側面の半幅, zbelt: ベルトライン（窓の下端）,
# zg/wg: 窓上端の肩, zt/wt: 屋根の中央部
STATIONS = [
    # y,     zb,   w,    zbelt, zg,   wg,   zt,   wt
    (2.25, 0.36, 0.58, 0.56, 0.60, 0.48, 0.62, 0.26),
    (2.18, 0.28, 0.80, 0.68, 0.72, 0.72, 0.74, 0.40),
    (2.00, 0.24, 0.875, 0.76, 0.80, 0.80, 0.83, 0.46),
    (1.62, 0.23, 0.89, 0.83, 0.87, 0.82, 0.91, 0.50),
    (1.10, 0.23, 0.89, 0.88, 0.93, 0.81, 0.97, 0.50),
    (0.84, 0.23, 0.89, 0.90, 0.96, 0.77, 0.99, 0.49),  # 0 フロントガラス下端
    (0.40, 0.23, 0.89, 0.92, 1.18, 0.70, 1.23, 0.47),  # 1
    (-0.02, 0.23, 0.89, 0.93, 1.36, 0.66, 1.43, 0.45),  # 2 屋根前端
    (-0.42, 0.23, 0.89, 0.94, 1.38, 0.66, 1.45, 0.45),  # 3 Bピラー前
    (-0.54, 0.23, 0.89, 0.94, 1.38, 0.66, 1.45, 0.45),  # 4 Bピラー後
    (-1.15, 0.23, 0.89, 0.95, 1.33, 0.64, 1.40, 0.43),  # 5 屋根後端
    (-1.72, 0.24, 0.885, 0.95, 1.00, 0.72, 1.03, 0.45),  # 6 リアガラス下端（トランク）
    (-2.00, 0.26, 0.86, 0.93, 0.97, 0.76, 0.99, 0.44),
    (-2.17, 0.32, 0.80, 0.86, 0.90, 0.70, 0.92, 0.40),
    (-2.24, 0.42, 0.62, 0.74, 0.77, 0.52, 0.79, 0.30),
]
WS = 5  # フロントガラス開始の断面番号


def section(st):
    y, zb, w, zbelt, zg, wg, zt, wt = st
    right = [
        (0.0, zb),
        (w - 0.14, zb),
        (w, zb + 0.13),
        (w + 0.012, (zb + zbelt) * 0.5),
        (w - 0.015, zbelt),
        (wg, zg),
        (wt, zt),
    ]
    top = (0.0, zt)
    left = [(-x, z) for (x, z) in reversed(right[1:])]
    pts = right + [top] + left  # 0..6 右, 7 上中央, 8..13 左
    return [Vector((x, y, z)) for x, z in pts]


# 断面の各辺がどの部位か（辺 k: 点k→点k+1）
N_RING = 14
SEG_SIDE_WIN = {4, 8}  # ベルトライン→窓上端（右:4-5, 左:8-9）
SEG_TOP = {5, 6, 7}  # 屋根・ガラス上面（右5-6, 6-7, 7-8 左）
SEG_TOP |= {7}


def seg_kind(k):
    if k in (4, 9):
        return "side"
    if k in (5, 6, 7, 8):
        return "top"
    return "body"


bm = bmesh.new()
rings = [[bm.verts.new(p) for p in section(st)] for st in STATIONS]
faces = []
for i in range(len(rings) - 1):
    a, b = rings[i], rings[i + 1]
    for k in range(N_RING):
        k2 = (k + 1) % N_RING
        f = bm.faces.new((a[k], a[k2], b[k2], b[k]))
        f.material_index = 0
        si = i - WS  # キャビン区間の番号
        kind = seg_kind(k)
        if kind == "top" and si in (0, 1):  # フロントガラス
            f.material_index = 1
        elif kind == "top" and si == 5:  # リアガラス
            f.material_index = 1
        elif kind == "side" and si in (1, 2, 4):  # 側面の窓（前席・後席）
            f.material_index = 1
        elif kind == "side" and si in (0, 3, 5):  # A/B/Cピラー：黒
            f.material_index = 2
        faces.append(f)
bm.faces.new(list(reversed(rings[0])))
bm.faces.new(rings[-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
body = new_obj("Body", bm, [M["paint"], M["glass"], M["gloss_black"]])

# 床下の縁に折り目（サブディビジョンで丸まり過ぎない）
# 縦方向（前後に走る）辺のうち、断面の点番号ごとに折り目の強さを決める
CREASE = {4: 0.85, 10: 0.85, 5: 0.6, 9: 0.6, 1: 0.5, 13: 0.5, 6: 0.3, 8: 0.3}
crease = body.data.attributes.new("crease_edge", "FLOAT", "EDGE")
nst = len(STATIONS)
for e in body.data.edges:
    i1, i2 = e.vertices
    if i1 >= nst * N_RING or i2 >= nst * N_RING:
        continue
    r1, k1 = divmod(i1, N_RING)
    r2, k2 = divmod(i2, N_RING)
    if k1 == k2 and abs(r1 - r2) == 1:
        crease.data[e.index].value = CREASE.get(k1, 0.0)
    elif r1 == r2 and r1 in (0, nst - 1):  # 前後の端の輪郭を少し締める
        crease.data[e.index].value = 0.35
mod = body.modifiers.new("sub", "SUBSURF")
mod.levels = mod.render_levels = 3
apply_mods(body)

# タイヤハウスをくり抜く
for wy in AXLES:
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=96, radius=WHEEL_R + 0.065, depth=3.0, location=(0, wy, WHEEL_R + 0.015), rotation=(0, math.pi / 2, 0)
    )
    cutter = bpy.context.active_object
    bo = body.modifiers.new("arch", "BOOLEAN")
    bo.operation = "DIFFERENCE"
    bo.object = cutter
    bo.solver = "EXACT"
    apply_mods(body)
    bpy.data.objects.remove(cutter)
smooth(body, 35)

# ------------------------------------------------------------------ タイヤハウス内側（黒）
for wy in AXLES:
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=False, segments=64, radius1=WHEEL_R + 0.06, radius2=WHEEL_R + 0.06, depth=1.62
    )
    bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, "Y"))
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, wy, WHEEL_R + 0.015))
    # 上半分だけ残す
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < WHEEL_R - 0.05], context="VERTS")
    new_obj(f"Liner_{'F' if wy > 0 else 'R'}", bm, [M["liner"]])


# ------------------------------------------------------------------ 部品のヘルパー
def rbox(name, size, loc, mat, bevel=0.02, rot=(0, 0, 0), segs=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        bv = ob.modifiers.new("bv", "BEVEL")
        bv.width = bevel
        bv.segments = segs
        apply_mods(ob)
    ob.data.materials.append(mat)
    smooth(ob, 50)
    return ob


def body_surface_y(x, z, front=True):
    """ボディ表面の y を、前（または後ろ）からレイを飛ばして求める。"""
    origin = Vector((x, 3.0 if front else -3.0, z))
    d = Vector((0, -1 if front else 1, 0))
    dg = bpy.context.evaluated_depsgraph_get()
    ok, loc, *_ = body.ray_cast(origin, d, depsgraph=dg)
    return loc.y if ok else (2.1 if front else -2.1)


def body_surface_x(y, z):
    origin = Vector((3.0, y, z))
    dg = bpy.context.evaluated_depsgraph_get()
    ok, loc, *_ = body.ray_cast(origin, Vector((-1, 0, 0)), depsgraph=dg)
    return loc.x if ok else 0.89


# ------------------------------------------------------------------ フロント
for s in (-1, 1):
    x = 0.58 * s
    yf = body_surface_y(x, 0.70)
    # ヘッドライト：細長いレンズ＋内側の発光帯
    rbox(f"HeadLens_{s}", (0.36, 0.10, 0.075), (x, yf - 0.02, 0.70), M["head_lens"], 0.02, rot=(0, 0, -0.28 * s))
    rbox(f"HeadDRL_{s}", (0.32, 0.03, 0.018), (x, yf + 0.03, 0.725), M["head"], 0.006, rot=(0, 0, -0.28 * s))
    rbox(f"HeadLamp_{s}", (0.09, 0.03, 0.04), (x - 0.06 * s, yf + 0.025, 0.685), M["head"], 0.01, rot=(0, 0, -0.28 * s))
    # ミラー
    xm = body_surface_x(0.70, 0.98)
    rbox(f"MirrorArm_{s}", (0.10, 0.05, 0.03), ((xm + 0.03) * s, 0.70, 0.98), M["trim"], 0.01)
    rbox(f"Mirror_{s}", (0.16, 0.10, 0.11), ((xm + 0.12) * s, 0.68, 1.00), M["paint"], 0.035)
    # フォグ・サイドのダクト
    rbox(f"Duct_{s}", (0.18, 0.08, 0.10), (0.62 * s, body_surface_y(0.62 * s, 0.42) + 0.01, 0.42), M["trim"], 0.02)

yg = body_surface_y(0.0, 0.52)
rbox("Grille", (0.92, 0.10, 0.17), (0, yg + 0.005, 0.52), M["gloss_black"], 0.04)
rbox("GrilleBar", (0.86, 0.02, 0.012), (0, yg + 0.05, 0.55), M["chrome"], 0.004)
yi = body_surface_y(0.0, 0.33)
rbox("Intake", (1.05, 0.10, 0.10), (0, yi + 0.01, 0.33), M["trim"], 0.03)
rbox("PlateF", (0.40, 0.02, 0.10), (0, body_surface_y(0, 0.42) + 0.04, 0.42), M["plate"], 0.008)

# ------------------------------------------------------------------ リア
yr = body_surface_y(0.0, 0.88, front=False)
# 横一文字のテールランプ：車体の丸みに沿うよう短い区間に分けて置く
ZT = 0.84
for i in range(-7, 8):
    x = i * 0.085
    y = body_surface_y(x, ZT, front=False)
    rbox(f"TailBar_{i}", (0.095, 0.03, 0.032 if abs(i) < 6 else 0.07), (x, y + 0.008, ZT), M["tail"], 0)
rbox("TrunkLine", (1.1, 0.02, 0.012), (0, body_surface_y(0, 0.80, front=False) + 0.006, 0.80), M["gloss_black"], 0.004)
yb = body_surface_y(0.0, 0.40, front=False)
rbox("Diffuser", (1.25, 0.12, 0.14), (0, yb - 0.01, 0.38), M["trim"], 0.03)
rbox("PlateR", (0.40, 0.02, 0.10), (0, body_surface_y(0, 0.60, front=False) - 0.03, 0.60), M["plate"], 0.008)

# ------------------------------------------------------------------ サイド：ドア線・取っ手・サイドスカート
for s in (-1, 1):
    for yh in (0.05, -0.95):
        xs = body_surface_x(yh, 0.86)
        rbox(f"Handle_{s}_{yh}", (0.02, 0.16, 0.025), (xs * s, yh, 0.86), M["chrome"], 0.008)
    # 窓の下端（ベルトライン）の黒いモール：車体に沿って短い区間を並べる
    for j in range(26):
        yb = 0.74 - j * 0.094
        zb = None
        for a, b in zip(STATIONS, STATIONS[1:]):
            if b[0] <= yb <= a[0]:
                t = (a[0] - yb) / (a[0] - b[0])
                zb = a[3] + (b[3] - a[3]) * t
        if zb is None:
            continue
        xs = body_surface_x(yb, zb - 0.03)
        rbox(f"Belt_{s}_{j}", (0.02, 0.10, 0.03), ((xs - 0.004) * s, yb, zb - 0.03), M["gloss_black"], 0)
    xs = body_surface_x(-0.1, 0.36)
    rbox(f"Skirt_{s}", (0.05, 2.00, 0.07), ((xs - 0.01) * s, -0.05, 0.31), M["trim"], 0.02)

# ------------------------------------------------------------------ ホイール（車軸ごとに別オブジェクト、原点＝回転中心）


def lathe(bm, profile, segs=64):
    """(r, x) の折れ線を x 軸周りに回転して面を作る。"""
    verts = [bm.verts.new((x, 0, r)) for r, x in profile]
    edges = [bm.edges.new((verts[i], verts[i + 1])) for i in range(len(verts) - 1)]
    bmesh.ops.spin(bm, geom=verts + edges, cent=(0, 0, 0), axis=(1, 0, 0), steps=segs, angle=2 * math.pi, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)


def make_wheel(name, side):
    parts = []
    hw = WHEEL_W / 2
    # タイヤ（断面：リム→サイドウォール→ショルダー→トレッド）
    bm = bmesh.new()
    lathe(
        bm,
        [
            (0.215, -hw * 0.82),
            (0.25, -hw * 0.98),
            (0.30, -hw * 0.97),
            (0.322, -hw * 0.82),
            (WHEEL_R, -hw * 0.55),
            (WHEEL_R, hw * 0.55),
            (0.322, hw * 0.82),
            (0.30, hw * 0.97),
            (0.25, hw * 0.98),
            (0.215, hw * 0.82),
        ],
        72,
    )
    parts.append(new_obj(name + "_tire", bm, [M["rubber"]]))
    # リムの胴（奥まった筒）とブレーキディスク
    bm = bmesh.new()
    lathe(bm, [(0.215, hw * 0.80), (0.205, hw * 0.55), (0.20, -hw * 0.6), (0.06, -hw * 0.6)], 64)
    parts.append(new_obj(name + "_barrel", bm, [M["rim_dark"]]))
    bm = bmesh.new()
    lathe(bm, [(0.17, -0.02), (0.17, 0.02), (0.06, 0.02)], 48)
    parts.append(new_obj(name + "_disc", bm, [M["brake"]]))
    # リムの縁
    bm = bmesh.new()
    lathe(bm, [(0.198, hw * 0.55), (0.214, hw * 0.78), (0.218, hw * 0.86), (0.205, hw * 0.88)], 72)
    parts.append(new_obj(name + "_lip", bm, [M["rim"]]))
    # スポーク（10本：2本ずつのペア×5）
    for i in range(5):
        for d in (-0.11, 0.11):
            a = i * 2 * math.pi / 5 + d
            ob = rbox(name + f"_spoke{i}{d}", (0.03, 0.022, 0.17), (0, 0, 0), M["rim"], 0.008)
            # 外側ほど奥へ（立体感）
            ob.data.transform(Matrix.Translation((hw * 0.60, 0, 0.115)) @ Matrix.Rotation(-0.10, 4, "Y"))
            ob.data.transform(Matrix.Rotation(a, 4, "X"))
            parts.append(ob)
    bm = bmesh.new()
    lathe(bm, [(0.065, hw * 0.55), (0.06, hw * 0.68), (0.035, hw * 0.72), (0.0, hw * 0.72)], 48)
    parts.append(new_obj(name + "_hub", bm, [M["rim"]]))
    # 1つにまとめる
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    w = bpy.context.active_object
    w.name = name
    smooth(w, 45)
    if side < 0:  # 左側は鏡像（外側を向くように）
        w.data.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
        w.data.flip_normals()
    return w


wheels = []
for wy, tag in ((AXLES[0], "F"), (AXLES[1], "R")):
    for s, lr in ((1, "R"), (-1, "L")):
        w = make_wheel(f"Wheel_{tag}{lr}", s)
        w.location = (s * TRACK / 2, wy, WHEEL_R)
        wheels.append(w)

# ------------------------------------------------------------------ 静的な部品をまとめる（ホイール以外を1つに）
bpy.ops.object.select_all(action="DESELECT")
statics = [o for o in scene.objects if o.type == "MESH" and not o.name.startswith("Wheel_")]
for o in statics:
    o.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
body = bpy.context.active_object
body.name = "Body"

tris = sum(len(p.vertices) - 2 for o in scene.objects if o.type == "MESH" for p in o.data.polygons)
print(f"[car] triangles: {tris}")

# ------------------------------------------------------------------ 書き出し
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=os.path.abspath(OUT),
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_yup=True,
)
print(f"[car] wrote {OUT}")

# ------------------------------------------------------------------ 確認用レンダリング（Cycles）
if PREVIEW:
    os.makedirs(PREVIEW, exist_ok=True)
    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    sky = nt.nodes.new("ShaderNodeTexSky")
    sky.sky_type = "NISHITA"
    sky.sun_elevation = math.radians(28)
    sky.sun_rotation = math.radians(140)
    nt.links.new(sky.outputs["Color"], nt.nodes["Background"].inputs["Color"])
    nt.nodes["Background"].inputs["Strength"].default_value = 0.35

    bpy.ops.mesh.primitive_plane_add(size=60)
    ground = bpy.context.active_object
    ground.data.materials.append(material("Ground", (0.16, 0.16, 0.17), rough=0.7))

    cam_data = bpy.data.cameras.new("Cam")
    cam = bpy.data.objects.new("Cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam_data.lens = 50

    scene.render.engine = "CYCLES"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = False  # Ubuntu版Blenderはデノイザー無しのビルド
    scene.render.resolution_x = 960
    scene.render.resolution_y = 540
    scene.view_settings.view_transform = "Filmic"
    scene.view_settings.look = "Medium High Contrast"
    scene.view_settings.exposure = -0.8
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 2  # 動画の書き出しと並行するので控えめ

    def shoot(name, pos, target=(0, 0, 0.6), lens=50):
        cam.location = pos
        d = Vector(target) - Vector(pos)
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        cam_data.lens = lens
        scene.render.filepath = os.path.join(os.path.abspath(PREVIEW), name + ".png")
        bpy.ops.render.render(write_still=True)
        print(f"[car] rendered {name}")

    shoot("front34", (4.6, 6.2, 1.7), (0, 0.2, 0.62), 50)
    shoot("rear34", (-4.8, -6.0, 2.0), (0, -0.2, 0.62), 50)
    shoot("side", (8.5, 0, 0.9), (0, 0, 0.7), 60)
