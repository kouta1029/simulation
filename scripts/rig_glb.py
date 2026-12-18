# GLB の人形を「かたい人形」に切り分ける。
# 1つにつながったメッシュ（Meshy などで作ったもの）を、頭・胴・腰・腕・脚に切り、部位ごとに関節を原点にして色をつけた GLB を書く。
# 使い方: python3 scripts/rig_glb.py public/models/characters/blue-hoodie.glb public/models/characters/blue-hoodie-rig.glb public/models/characters/blue-hoodie-rig.json [debug]
#   debug を付けると部位ごとに別の色で塗る（切り分けの確認用）。
# 切る高さ・色の境目は blue-hoodie.glb（高さ約1.89、正面 +z）に合わせた数値。別のモデルでは測り直す。

import json,struct,numpy as np
def load(path):
    f=open(path,'rb').read()
    cl,=struct.unpack('<I',f[12:16]); j=json.loads(f[20:20+cl])
    o=20+cl; bl,=struct.unpack('<I',f[o:o+4]); b=f[o+8:o+8+bl]
    def acc(i):
        a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]
        off=bv.get('byteOffset',0)+a.get('byteOffset',0)
        n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        dt={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}[a['componentType']]
        return np.frombuffer(b,dtype=dt,count=a['count']*n,offset=off).reshape(-1,n) if n>1 else np.frombuffer(b,dtype=dt,count=a['count'],offset=off)
    p=j['meshes'][0]['primitives'][0]
    pos=acc(p['attributes']['POSITION']).astype(np.float64)
    idx=acc(p['indices']).astype(np.int64).reshape(-1,3) if 'indices' in p else np.arange(len(pos)).reshape(-1,3)
    node=j['nodes'][0]
    return pos,idx,node

import sys, json, struct
import numpy as np

src, out_glb, out_json = sys.argv[1:4]
debug = len(sys.argv) > 4
pos, idx, _ = load(src)
x, y, z = pos.T

# ---- 頂点の法線（面積重み） ----
tri = pos[idx]
fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
vn = np.zeros_like(pos)
for k in range(3):
    np.add.at(vn, idx[:, k], fn)
vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12

# ---- 部位分け（三角形の重心で） ----
NECK_Y = 0.40     # これより上は頭
HEM_Y = -0.265    # パーカーのすそ。これより下は腰（パンツ）
SPLIT_Y = -0.49   # 左右の脚が分かれる高さ。これより下は脚
HIP_Y = -0.40     # 股関節（腰の中）
ARM_TOP = 0.34
def arm_edge(yy):  # 胴と腕のすき間（腕は下に行くほど外へ開く）
    return np.where(yy > 0.15, 0.21 + (yy - 0.15) * 0.2, 0.21 + (0.15 - yy) * 0.2)

c = tri.mean(axis=1)
cx, cy, cz = c.T
part = np.full(len(idx), 1)  # 0 head,1 torso,2 armL(+x),3 armR(-x),4 legL(+x),5 legR(-x),6 pelvis
part[cy > NECK_Y] = 0
arm = (cy <= ARM_TOP) & (np.abs(cx) > arm_edge(cy))
part[arm & (cx > 0)] = 2
part[arm & (cx < 0)] = 3
part[(cy < HEM_Y) & ~arm] = 6
leg = (cy < SPLIT_Y) & ~arm
part[leg & (cx > 0)] = 4
part[leg & (cx < 0)] = 5
NAMES = ['head', 'torso', 'armL', 'armR', 'legL', 'legR', 'pelvis']

# ---- 色（参考画像：青いパーカー・白いシャツ・黒いパンツ・白いスニーカー・こげ茶の髪） ----
HEX = dict(skin='#F6D2B4', hair='#3A2620', hoodie='#3363C4', hoodieDark='#2A52A8', shirt='#F2F2F0',
           string='#FFFFFF', pants='#2A2A2E', shoe='#F4F4F4', sole='#9AA3AE', shoeTrim='#3C6FD8')
def rgb(h):  # glTF の頂点色は linear
    c = np.array([int(h[i:i+2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
# 色は三角形ごと（境目をくっきりさせる）。重心 c で決める
col = np.tile(rgb(HEX['hoodie']), (len(idx), 1))
if debug:
    pal = ['#E53935', '#43A047', '#1E88E5', '#FDD835', '#8E24AA', '#FB8C00', '#00ACC1']
    for i, h in enumerate(pal):
        col[part == i] = rgb(h)
else:
    Hd = part == 0
    # 頭：肌の箱（前面 z≈0.205、横 |x|≈0.22、上は y≈0.73）の内側は肌、外側は髪
    fnn = fn / (np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12)
    box = Hd & (np.abs(cx) < 0.245) & (cz < 0.235) & (cz > -0.24) & (cy < 0.73)
    # 箱の面に乗っていて、面の向きにそろった三角形だけ肌（箱の中に垂れた髪の束は髪のまま）
    onFront = (np.abs(cz - 0.205) < 0.03) & (fnn[:, 2] > 0.45) & (cy < 0.68)
    onSide = (np.abs(np.abs(cx) - 0.222) < 0.03) & (np.abs(fnn[:, 0]) > 0.45) & (cy < 0.56) & (cz > -0.05)
    onBottom = (cy < 0.45) & (fnn[:, 1] < -0.3) & (np.abs(cx) < 0.22) & (cz > -0.12)
    # 前面：こめかみ（上の左右の角）は髪。目より下（y<0.52）は、顔に彫られた細い髪の筋も肌にする
    onFront &= (cy < 0.55) | (np.abs(cx) < 0.17)
    lowFace = Hd & (np.abs(cx) < 0.235) & (cy < 0.52) & (cz > 0.15) & (cz < 0.235) & (cy > 0.39)
    skin = (box & (onFront | onSide | onBottom)) | lowFace
    col[Hd] = rgb(HEX['hair'])
    col[skin] = rgb(HEX['skin'])
    # 胴：パーカー。前の開きの内側は白いシャツ、首は肌
    T = part == 1
    col[T] = rgb(HEX['hoodie'])
    col[T & (np.abs(cx) < 0.075) & (cz > 0.1) & (cy < 0.31)] = rgb(HEX['shirt'])
    col[T & (cy > 0.33) & (np.abs(cx) < 0.11) & (np.abs(cz) < 0.12)] = rgb(HEX['skin'])
    # 腕：そで・そで口・手
    A = (part == 2) | (part == 3)
    col[A] = rgb(HEX['hoodie'])
    col[A & (cy < -0.235) & (cy >= -0.30)] = rgb(HEX['hoodieDark'])  # そで口
    col[A & (cy < -0.30)] = rgb(HEX['skin'])  # 手
    # 脚・腰：パンツ・スニーカー・底
    L = (part == 4) | (part == 5) | (part == 6)
    col[L] = rgb(HEX['pants'])
    col[L & (cy < -0.795)] = rgb(HEX['shoe'])  # パンツのすその下から
    col[L & (cy < -0.93)] = rgb(HEX['sole'])

# ---- 関節の位置（部位のつけ根） ----
def pts(i): return pos[np.unique(idx[part == i])]
piv = {}
P = {i: pts(i) for i in range(7)}
piv['head'] = [0.0, NECK_Y - 0.02, float(np.median(P[0][:, 2]))]
piv['torso'] = [0.0, HEM_Y, 0.0]
piv['pelvis'] = [0.0, HIP_Y, 0.0]
for i, nm in ((2, 'armL'), (3, 'armR')):
    p = P[i]; top = p[p[:, 1] > ARM_TOP - 0.08]
    piv[nm] = [float(top[:, 0].mean()), ARM_TOP - 0.06, float(top[:, 2].mean())]
for i, nm in ((4, 'legL'), (5, 'legR')):
    p = P[i]; top = p[p[:, 1] > SPLIT_Y - 0.06]
    piv[nm] = [float(top[:, 0].mean()), HIP_Y, float(top[:, 2].mean())]

# ---- 部位ごとのメッシュを GLB に書く（各部位は関節が原点） ----
bufs = []; views = []; accs = []; meshes = []; nodes = []
def add(arr, target=None, minmax=False):
    off = sum(len(b) for b in bufs)
    raw = arr.tobytes(); pad = (-len(raw)) % 4
    bufs.append(raw + b'\0' * pad)
    v = dict(buffer=0, byteOffset=off, byteLength=len(raw))
    if target: v['target'] = target
    views.append(v)
    comp = 5126 if arr.dtype == np.float32 else 5125
    typ = {1: 'SCALAR', 3: 'VEC3'}[1 if arr.ndim == 1 else arr.shape[1]]
    a = dict(bufferView=len(views) - 1, componentType=comp, count=int(arr.shape[0]), type=typ)
    if minmax:
        a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a)
    return len(accs) - 1
for i, nm in enumerate(NAMES):
    sel = part == i
    f = idx[sel]                                   # (n,3) 頂点番号
    cid = np.unique(col, axis=0, return_inverse=True)[1].reshape(-1)[sel]  # 三角形の色番号
    keys = f * 16 + cid[:, None]                   # 頂点×色 が同じなら共有（色の境目だけ頂点を分ける）
    uk, inv = np.unique(keys.reshape(-1), return_inverse=True)
    vid = uk // 16
    vcol = np.zeros((len(uk), 3))
    vcol[inv] = np.repeat(col[sel], 3, axis=0)
    p = (pos[vid] - np.array(piv[nm])).astype(np.float32)
    ip = add(p, 34962, True)
    inn = add(vn[vid].astype(np.float32), 34962)
    ic = add(vcol.astype(np.float32), 34962)
    ii = add(inv.reshape(-1).astype(np.uint32), 34963)
    meshes.append(dict(name=nm, primitives=[dict(attributes=dict(POSITION=ip, NORMAL=inn, COLOR_0=ic), indices=ii)]))
    nodes.append(dict(name=nm, mesh=i, translation=piv[nm]))
binb = b''.join(bufs)
gl = dict(asset=dict(version='2.0', generator='simulation rig.py'), scene=0,
          scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes,
          accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(binb))])
js = json.dumps(gl, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4)
with open(out_glb, 'wb') as fo:
    fo.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(binb)))
    fo.write(struct.pack('<I4s', len(js), b'JSON')); fo.write(js)
    fo.write(struct.pack('<I4s', len(binb), b'BIN\0')); fo.write(binb)
bb = dict(min=pos.min(0).tolist(), max=pos.max(0).tolist())
json.dump(dict(pivots=piv, bounds=bb, parts=NAMES,
               counts={nm: int((part == i).sum()) for i, nm in enumerate(NAMES)}), open(out_json, 'w'), indent=1)
print(json.dumps(piv), {nm: int((part == i).sum()) for i, nm in enumerate(NAMES)})
