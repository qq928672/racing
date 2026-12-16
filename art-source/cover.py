import bpy as b
from pathlib import Path
p=Path.cwd()
s=b.context.scene
e=s.sequence_editor_create()
f=e.sequences.new_image('Corner',str(p/'.tools/frames/000.jpg'),1,1)
for i in range(1,168):f.elements.append('%03d.jpg'%i)
for i,a in [(1,.02),(9,1),(160,1),(168,.02)]:
 f.blend_type='ALPHA_OVER'
 f.blend_alpha=a;f.keyframe_insert(data_path='blend_alpha',frame=i)
s.frame_start=1;s.frame_end=168;s.view_settings.view_transform='Standard'
r=s.render;r.fps=24;r.resolution_x=1280;r.resolution_y=720;r.resolution_percentage=100
r.image_settings.file_format='FFMPEG';r.ffmpeg.format='WEBM';r.ffmpeg.codec='WEBM';r.ffmpeg.constant_rate_factor='HIGH'
r.filepath=str(p/'public/assets/shared/cover.webm')
b.ops.render.render(animation=True)