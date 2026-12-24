import bpy
import os

# 清空預設場景
bpy.ops.wm.read_factory_settings(use_empty=True)

def make_mat(name, color, roughness=0.45):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Roughness"].default_value = roughness
    return mat

mat_body = make_mat("CartBody", (0.98, 0.96, 0.93, 1.0), 0.35)      # 奶油白車身
mat_trim = make_mat("CartTrim", (0.23, 0.19, 0.16, 1.0), 0.5)       # 深咖車框
mat_wheel = make_mat("Wheel", (0.15, 0.13, 0.11, 1.0), 0.7)         # 輪胎
mat_cat = make_mat("CatFur", (0.82, 0.63, 0.45, 1.0), 0.65)         # 奶茶色小貓
mat_ear = make_mat("CatEar", (0.48, 0.35, 0.25, 1.0), 0.65)         # 深茶色耳朵
mat_eye = make_mat("Eye", (0.12, 0.10, 0.08, 1.0), 0.2)             # 眼睛

# 車身底盤
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.45))
body = bpy.context.active_object
body.scale = (1.1, 1.9, 0.42)
body.data.materials.append(mat_body)

# 車頭前飾條
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.98, 0.38))
bumper = bpy.context.active_object
bumper.scale = (1.18, 0.16, 0.18)
bumper.data.materials.append(mat_trim)

# 尾翼
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.88, 0.82))
spoiler = bpy.context.active_object
spoiler.scale = (1.16, 0.24, 0.08)
spoiler.data.materials.append(mat_trim)

# 四顆輪子
wheel_positions = [(-0.62, -0.62, 0.26), (0.62, -0.62, 0.26), (-0.62, 0.62, 0.26), (0.62, 0.62, 0.26)]
for pos in wheel_positions:
    bpy.ops.mesh.primitive_cylinder_add(radius=0.26, depth=0.22, location=pos, rotation=(0, 1.5708, 0))
    w = bpy.context.active_object
    w.data.materials.append(mat_wheel)

# 駕駛：奶茶色小貓頭部
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.42, location=(0, 0.05, 1.02))
head = bpy.context.active_object
head.data.materials.append(mat_cat)

# 小貓耳朵
for ex in (-0.26, 0.26):
    bpy.ops.mesh.primitive_cone_add(radius1=0.14, depth=0.28, location=(ex, 0.08, 1.42))
    ear = bpy.context.active_object
    ear.data.materials.append(mat_ear)

# 小貓眼睛（朝 -Y 前方）
for ex in (-0.15, 0.15):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.055, location=(ex, -0.35, 1.06))
    eye = bpy.context.active_object
    eye.data.materials.append(mat_eye)

# 輸出 GLB 到 public/models/racer.glb
out_dir = r"C:\Users\user\.gemini\antigravity\scratch\shizuka-tea\public\models"
os.makedirs(out_dir, exist_ok=True)
out_path = os.path.join(out_dir, "racer.glb")

bpy.ops.export_scene.gltf(
    filepath=out_path,
    export_format="GLB",
    use_selection=False,
)
print("EXPORTED:", out_path)
