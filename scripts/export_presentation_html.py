"""Render the generated deck's simple text, picture and rectangle shapes to an HTML/PDF companion.

This is an HTML companion renderer, not a native PowerPoint PDF export. Run after
build_presentation.py; print via frontend/e2e/pdf.cjs. Text overflow is checked in Chromium.
"""
from pathlib import Path
import base64,html
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
ROOT=Path(__file__).resolve().parents[1]
prs=Presentation(ROOT/'submission/presentation/QTA6_presentation.pptx')
px=lambda v:round(v/914400*96,3)
def rgb(color,default='transparent'):
    try:return '#'+str(color.rgb)
    except (AttributeError,TypeError,ValueError):return default
pages=[]
for slide in prs.slides:
    nodes=[]
    for shape in slide.shapes:
        style=f'left:{px(shape.left)}px;top:{px(shape.top)}px;width:{px(shape.width)}px;height:{px(shape.height)}px;'
        if shape.shape_type==MSO_SHAPE_TYPE.PICTURE:
            data=base64.b64encode(shape.image.blob).decode();nodes.append(f'<img style="{style}" src="data:{shape.image.content_type};base64,{data}">');continue
        fill=rgb(shape.fill.fore_color) if shape.fill.type==1 else 'transparent'
        border=rgb(shape.line.color) if shape.line.fill.type is not None else 'transparent'
        style+=f'background:{fill};border:1px solid {border};'
        if not shape.has_text_frame: nodes.append(f'<div style="{style}"></div>');continue
        tf=shape.text_frame
        style+=f'padding:{px(tf.margin_top)}px {px(tf.margin_right)}px {px(tf.margin_bottom)}px {px(tf.margin_left)}px;'
        paras=[]
        for p in tf.paragraphs:
            runs=[]
            for run in p.runs:
                f=run.font;size=(f.size.pt if f.size else 18)*96/72
                runs.append(f'<span style="font-size:{size}px;font-weight:{700 if f.bold else 400};color:{rgb(f.color,"#f1f5f9")}">{html.escape(run.text)}</span>')
            align={2:'center',3:'right'}.get(p.alignment,'left')
            gap=p.space_after.pt*96/72 if p.space_after else 0
            paras.append(f'<p style="text-align:{align};margin-bottom:{gap}px">'+''.join(runs)+'</p>')
        nodes.append(f'<div class="text" style="{style}">'+''.join(paras)+'</div>')
    pages.append(f'<section class="slide" style="background:{rgb(slide.background.fill.fore_color,"#0b1020")}">'+''.join(nodes)+'</section>')
css='''@page{size:13.333in 7.5in;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Calibri,Carlito,Arial,sans-serif}.slide{position:relative;width:1280px;height:720px;break-after:page;overflow:hidden}.slide:last-child{break-after:auto}.slide>div,.slide>img{position:absolute}.text p{margin:0;line-height:1.12}.text{overflow:visible}'''
out=ROOT/'submission/presentation/QTA6_presentation.html';out.write_text('<!doctype html><html lang="en"><meta charset="utf-8"><title>QTA6 competition presentation</title><style>'+css+'</style><body>'+''.join(pages)+'</body></html>');print(out)
