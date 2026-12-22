#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Microduck 整机 70 零件爆炸图模型打包脚本（纯 Python 标准库，零外部依赖）。

从本地上游 MuJoCo 模型（robot_allcollisions.xml + assets/*.stl）提取全部
class="visual" 视觉几何体（共 70 个物理零件实例、38 种高精度 STL 网格），
包含主板 PCB、RPI Robot HAT、14 颗薄壁轴承、大腿金属加固板、扬声器、
M12 镜头座、电源支架、香蕉形 PCB 锁扣以及全部 15 颗舵机与内外结构壳体，
打包为网页可秒速加载的 int16 量化二进制 meshes.bin + 元数据 model.json。

用法:
    python3 scripts/build_exploded_model.py
"""
import array
import json
import math
import os
import struct
import xml.etree.ElementTree as ET

# 15 颗总线舵机 ID 映射（与 pollen-robotics/microduck 及 fanhao375/microduck-replica 一致）
JOINT_IDS = {
    "left_hip_yaw": 20, "left_hip_roll": 21, "left_hip_pitch": 22, "left_knee": 23, "left_ankle": 24,
    "neck_pitch": 30, "head_pitch": 31, "head_yaw": 32, "head_roll": 33, "mouth": 34,
    "right_hip_yaw": 10, "right_hip_roll": 11, "right_hip_pitch": 12, "right_knee": 13, "right_ankle": 14,
}


def floats(text, default):
    """将空格分隔的浮点数字符串解析为 list[float]。"""
    return [float(x) for x in text.split()] if text else list(default)


def load_stl_dedup(path):
    """解析二进制或 ASCII STL 并合并完全重合的重复顶点，返回 (verts_list, tri_indices, bbox_min, bbox_max)。"""
    with open(path, "rb") as f:
        data = f.read()

    raw_verts = []
    if data[:5] == b"solid" and b"facet" in data[:400]:
        for line in data.decode("ascii", "ignore").splitlines():
            line = line.strip()
            if line.startswith("vertex"):
                parts = line.split()
                raw_verts.append((float(parts[1]), float(parts[2]), float(parts[3])))
    else:
        ntris = struct.unpack_from("<I", data, 80)[0]
        off = 84
        for _ in range(ntris):
            v = struct.unpack_from("<9f", data, off + 12)
            raw_verts.append((v[0], v[1], v[2]))
            raw_verts.append((v[3], v[4], v[5]))
            raw_verts.append((v[6], v[7], v[8]))
            off += 50

    vert_map = {}
    uniq = []
    indices = []
    lo = [math.inf, math.inf, math.inf]
    hi = [-math.inf, -math.inf, -math.inf]

    for pt in raw_verts:
        idx = vert_map.get(pt)
        if idx is None:
            idx = len(uniq)
            vert_map[pt] = idx
            uniq.append(pt)
            if pt[0] < lo[0]: lo[0] = pt[0]
            if pt[1] < lo[1]: lo[1] = pt[1]
            if pt[2] < lo[2]: lo[2] = pt[2]
            if pt[0] > hi[0]: hi[0] = pt[0]
            if pt[1] > hi[1]: hi[1] = pt[1]
            if pt[2] > hi[2]: hi[2] = pt[2]
        indices.append(idx)

    return uniq, indices, lo, hi


def bind_servo_ids(bodies):
    """为全部 15 颗 xl330 舵机几何体绑定准确的物理舵机 ID（含 2026-10-31 头部 32/34 修正）。"""
    # 基于 (body_name, local_pos) 精确定位每颗舵机外壳对应的关节 ID
    exact_bindings = [
        ("trunk_base",      (0.006,  0.0175,  0.0115), 20),  # left_hip_yaw
        ("trunk_base",      (0.006, -0.0175,  0.0115), 10),  # right_hip_yaw
        ("yaw2roll",        (0.0,    0.0,     0.0125), 21),  # left_hip_roll
        ("bearing_roll",    (0.0,    0.0,     0.0125), 11),  # right_hip_roll
        ("upper_leg_left",  (0.0,    0.0,     0.0125), 22),  # left_hip_pitch
        ("upper_leg_left",  (0.022,  0.0357771, 0.0125), 23),  # left_knee
        ("leg",             (0.0,    0.042,  -0.0115), 24),  # left_ankle
        ("upper_leg_right", (0.0,    0.0,     0.0125), 12),  # right_hip_pitch
        ("upper_leg_right", (-0.022, 0.0357771, 0.0125), 13),  # right_knee
        ("leg_2",           (-0.042, 0.0,    -0.0115), 14),  # right_ankle
        ("neck",            (0.0,    0.0,     0.0145), 30),  # neck_pitch
        ("neck",            (0.0,   -0.05,    0.0145), 31),  # head_pitch
        ("yaw_roll_motion", (0.0,    0.0,     0.0145), 32),  # head_yaw
        ("jaw_soft",        (0.0,    0.0,     0.0145), 33),  # head_roll
        ("jaw_soft",        (0.003,  0.0255, -0.018),  34),  # mouth
    ]
    matched_ids = set()
    for bname, target_pos, sid in exact_bindings:
        found = []
        for b in bodies:
            if b["name"] != bname:
                continue
            for g in b["geoms"]:
                if g["mesh"] == "xl330" and all(abs(g["pos"][k] - target_pos[k]) < 1e-4 for k in range(3)):
                    found.append(g)
        if len(found) != 1:
            raise RuntimeError(f"舵机 ID {sid} ({bname} @ {target_pos}) 匹配异常，命中 {len(found)} 个")
        found[0]["servo_id"] = sid
        matched_ids.add(sid)

    if len(matched_ids) != 15:
        raise RuntimeError(f"预期绑定 15 颗舵机，实际绑定 {len(matched_ids)} 颗")


def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    app_dir = os.path.dirname(script_dir)
    workspace_dir = os.path.dirname(app_dir)

    src_dir = os.path.join(workspace_dir, "repos/microduck_rl/src/mjlab_microduck/robot/microduck")
    xml_path = os.path.join(src_dir, "robot_allcollisions.xml")
    official_walk_xml = os.path.join(workspace_dir, "repos/microduck/kinematics/assets/alpha/robot_walk.xml")
    out_dir = os.path.join(app_dir, "model")

    if not os.path.exists(xml_path):
        raise FileNotFoundError(f"找不到 MJCF 文件: {xml_path}")

    root = ET.parse(xml_path).getroot()
    meshdir = root.find("compiler").get("meshdir", "assets")

    mesh_files = {}
    for m in root.iter("mesh"):
        name = m.get("name") or os.path.splitext(os.path.basename(m.get("file")))[0]
        mesh_files[name] = (
            os.path.join(src_dir, meshdir, m.get("file")),
            floats(m.get("scale"), (1.0, 1.0, 1.0)),
        )

    materials = {
        m.get("name"): floats(m.get("rgba"), (0.8, 0.8, 0.8, 1.0))
        for m in root.iter("material")
    }

    bodies = []
    used_meshes = set()

    def walk(el, parent_idx):
        idx = len(bodies)
        body = {
            "name": el.get("name"),
            "parent": parent_idx,
            "pos": floats(el.get("pos"), (0.0, 0.0, 0.0)),
            "quat": floats(el.get("quat"), (1.0, 0.0, 0.0, 0.0)),
            "joint": None,
            "geoms": [],
        }
        j = el.find("joint")
        if j is not None and j.get("type", "hinge") == "hinge":
            body["joint"] = {
                "name": j.get("name"),
                "axis": floats(j.get("axis"), (0.0, 0.0, 1.0)),
                "range": floats(j.get("range"), (-3.14159, 3.14159)),
                "id": JOINT_IDS.get(j.get("name")),
            }

        # 严格仅取 class="visual"，彻底排除 collision 与 self_collision_only 重复几何
        for g in el.findall("geom"):
            if g.get("type") != "mesh" or g.get("class") != "visual":
                continue
            mname = g.get("mesh")
            if mname not in mesh_files:
                continue
            used_meshes.add(mname)
            body["geoms"].append({
                "mesh": mname,
                "pos": floats(g.get("pos"), (0.0, 0.0, 0.0)),
                "quat": floats(g.get("quat"), (1.0, 0.0, 0.0, 0.0)),
                "rgba": materials.get(g.get("material"), [0.8, 0.8, 0.8, 1.0]),
            })

        bodies.append(body)
        for child in el.findall("body"):
            walk(child, idx)

    for top in root.find("worldbody").findall("body"):
        walk(top, -1)

    # 将下颌 jaw / jaw_soft 独立挂载到 jaw_hinge 合成铰链节点（ID 34，与官方 Studio 一致）
    mouth_pivot = [0.003, 0.0, -0.018]
    for b in bodies:
        jaw_geoms = [g for g in b["geoms"] if g["mesh"] in ("jaw", "jaw_soft")]
        if not jaw_geoms:
            continue
        b["geoms"] = [g for g in b["geoms"] if g not in jaw_geoms]
        for g in jaw_geoms:
            g["pos"] = [g["pos"][k] - mouth_pivot[k] for k in range(3)]
        bodies.append({
            "name": "jaw_hinge",
            "parent": bodies.index(b),
            "pos": mouth_pivot,
            "quat": [1.0, 0.0, 0.0, 0.0],
            "joint": {
                "name": "mouth",
                "axis": [0.0, 1.0, 0.0],
                "range": [-0.0873, 0.5236],
                "id": JOINT_IDS["mouth"],
                "synthetic": True,
            },
            "geoms": jaw_geoms,
        })
        break

    # 绑定全部 15 颗物理舵机 ID
    bind_servo_ids(bodies)

    # 注入官方 robot_walk.xml 中的真实质量与质心数据
    if os.path.exists(official_walk_xml):
        off_root = ET.parse(official_walk_xml).getroot()
        by_joint = {}

        def walk_off(el):
            inert = el.find("inertial")
            j = el.find("joint")
            if inert is not None:
                m_val = float(inert.get("mass"))
                com_val = floats(inert.get("pos"), (0.0, 0.0, 0.0))
            else:
                m_val, com_val = 0.0, [0.0, 0.0, 0.0]
            if j is not None:
                by_joint[j.get("name")] = (m_val, com_val)
            elif el.find("freejoint") is not None:
                by_joint["__trunk__"] = (m_val, com_val)
            for c in el.findall("body"):
                walk_off(c)

        for top in off_root.find("worldbody").findall("body"):
            walk_off(top)

        for b in bodies:
            key = b["joint"]["name"] if b["joint"] else "__trunk__"
            mass, com = by_joint.get(key, (0.0, [0.0, 0.0, 0.0]))
            if b["joint"] and b["joint"].get("synthetic"):
                mass, com = 0.0, [0.0, 0.0, 0.0]
            b["mass"] = round(mass, 6)
            b["com"] = [round(c, 6) for c in com]

    # 量化打包 38 种独立网格到 meshes.bin
    os.makedirs(out_dir, exist_ok=True)
    meshes_meta = {}
    blob = bytearray()
    total_tris = 0

    for mname in sorted(used_meshes):
        stl_path, scale = mesh_files[mname]
        uniq, indices, lo, hi = load_stl_dedup(stl_path)

        # 应用缩放（如果有）
        if scale != [1.0, 1.0, 1.0]:
            uniq = [(v[0] * scale[0], v[1] * scale[1], v[2] * scale[2]) for v in uniq]
            lo = [lo[k] * scale[k] for k in range(3)]
            hi = [hi[k] * scale[k] for k in range(3)]

        span = [(hi[k] - lo[k]) if (hi[k] - lo[k]) > 0 else 1.0 for k in range(3)]

        # int16 量化顶点坐标
        q_arr = array.array("h")
        for vx, vy, vz in uniq:
            qx = max(-32768, min(32767, int(round((vx - lo[0]) / span[0] * 65535.0 - 32768.0))))
            qy = max(-32768, min(32767, int(round((vy - lo[1]) / span[1] * 65535.0 - 32768.0))))
            qz = max(-32768, min(32767, int(round((vz - lo[2]) / span[2] * 65535.0 - 32768.0))))
            q_arr.append(qx)
            q_arr.append(qy)
            q_arr.append(qz)

        while len(blob) % 4:
            blob.append(0)
        voff = len(blob)
        blob.extend(q_arr.tobytes())

        while len(blob) % 4:
            blob.append(0)
        ioff = len(blob)
        index_bytes = 2 if len(uniq) < 65536 else 4
        i_arr = array.array("H" if index_bytes == 2 else "I", indices)
        blob.extend(i_arr.tobytes())

        ntris = len(indices) // 3
        total_tris += ntris
        meshes_meta[mname] = {
            "voff": voff,
            "nverts": len(uniq),
            "ioff": ioff,
            "ntris": ntris,
            "index_bytes": index_bytes,
            "bbox_min": lo,
            "bbox_max": hi,
        }
        print(f"  ✓ {mname:42s} {len(uniq):6d} v | {ntris:6d} tris")

    total_geoms = sum(len(b["geoms"]) for b in bodies)
    total_mass_g = sum(b.get("mass", 0.0) for b in bodies) * 1000.0

    model_json = {
        "source": "pollen-robotics/microduck_rl (robot_allcollisions.xml) + fanhao375/microduck-replica",
        "license": "Apache-2.0",
        "up": "z",
        "stats": {
            "bodies": len(bodies),
            "visual_parts": total_geoms,
            "unique_meshes": len(meshes_meta),
            "total_tris": total_tris,
            "total_mass_g": round(total_mass_g, 1),
        },
        "bodies": bodies,
        "meshes": meshes_meta,
        "joint_ids": JOINT_IDS,
    }

    with open(os.path.join(out_dir, "model.json"), "w", encoding="utf-8") as f:
        json.dump(model_json, f, ensure_ascii=False, separators=(",", ":"))

    with open(os.path.join(out_dir, "meshes.bin"), "wb") as f:
        f.write(blob)

    print(
        f"\n完成打包: {len(bodies)} 刚体, {total_geoms} 视觉零件, "
        f"{len(meshes_meta)} 种网格, {total_tris:,} 三角面, "
        f"总重 {total_mass_g:.1f} g, meshes.bin = {len(blob) / 1e6:.2f} MB"
    )


if __name__ == "__main__":
    main()
