#!/usr/bin/env python3
"""Rebuild the Portuguese POO print-and-play kit from the application's exported data.
Usage: python scripts/build-physical-kit.py GAME_DATA_JSON OUTPUT_DIR [BRAND_PNG]
Requires reportlab, Pillow, PyMuPDF and Inkscape; never reads runtime/private data.
"""
import sys,os,math,json,random,hashlib,base64,shutil,subprocess,textwrap,zipfile
from pathlib import Path
from xml.sax.saxutils import escape
from collections import Counter
from PIL import Image
import fitz
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4,landscape
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,Table,TableStyle,PageBreak,KeepTogether,Preformatted
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
DATA=Path(sys.argv[1]);OUT=Path(sys.argv[2]);BRAND=Path(sys.argv[3]) if len(sys.argv)>3 else Path('public/brand/cometa-mark.png')
OUT.mkdir(parents=True,exist_ok=True)
for name in ['01_Tabuleiro','02_Cartas','03_Regras_e_Gabaritos','04_Pecas','05_Identidade','06_Dados_editaveis']:(OUT/name).mkdir(exist_ok=True)
data=json.loads(DATA.read_text());raw=data['questions']
for font,file in [('Cometa','DejaVuSans.ttf'),('Cometa-Bold','DejaVuSans-Bold.ttf'),('Cometa-Mono','DejaVuSansMono.ttf')]:pdfmetrics.registerFont(TTFont(font,'/usr/share/fonts/truetype/dejavu/'+file))
NAVY='#0B1530';MINT='#69F5DE';GOLD='#FFDB84';VIOLET='#B69AFF';INK='#15243D';PAPER='#F8FAFD';ROUTE=[MINT,VIOLET,GOLD]
KIND={'quiz':('CONCEITOS','01_Conceitos',MINT),'order':('ORDENACAO','02_Ordenacao',GOLD),'match':('ASSOCIACAO','03_Associacao',VIOLET),'debug':('CACA AO BUG','04_Caca_ao_Bug','#FF9EC0')}
SUBJ_SHORT={'fundamentos':'CLASSES E OBJETOS','encapsulamento':'ENCAPSULAMENTO','construtores':'CONSTRUTORES','relacoes':'RELACOES ENTRE OBJETOS','heranca':'HERANCA E POLIMORFISMO'}
# Freeze a fair, reproducible option order; translated/server answers never enter front artwork.
questions=[]
for original in raw:
 q=json.loads(json.dumps(original));indexes=list(range(len(q['options'])));random.Random(int(hashlib.sha256(q['id'].encode()).hexdigest()[:16],16)).shuffle(indexes)
 q['options']=[q['options'][i] for i in indexes];q['answer']=[indexes.index(i) for i in q['answer']];questions.append(q)
(OUT/'06_Dados_editaveis/Cartas_POO_PT.json').write_text(json.dumps(questions,ensure_ascii=False,indent=2)+'\n')

# Native SVG board, with the exact same coordinate graph and effects as the digital game.
svg=[]
def el(name,attrs,body=None):
 a=' '.join(f'{k.replace("_","-")}="{escape(str(v),{chr(34):"&quot;"})}"' for k,v in attrs.items())
 svg.append(f'<{name} {a}/>' if body is None else f'<{name} {a}>{body}</{name}>')
def txt(x,y,text,size=26,fill=PAPER,weight=400,anchor='start',**extra):el('text',dict(x=x,y=y,fill=fill,font_size=size,font_family='DejaVu Sans',font_weight=weight,text_anchor=anchor,**extra),escape(text))
def line(x1,y1,x2,y2,color,width=5,**extra):el('line',dict(x1=x1,y1=y1,x2=x2,y2=y2,stroke=color,stroke_width=width,stroke_linecap='round',**extra))
def path(d,color,width=5,fill='none',**extra):el('path',dict(d=d,stroke=color,stroke_width=width,fill=fill,stroke_linecap='round',stroke_linejoin='round',**extra))
def icon(kind,x,y,r,color):
 if kind=='station_fundamentos':path(f'M{x},{y-r} L{x+r*.7},{y-r*.3} L{x+r*.5},{y+r*.6} L{x-r*.5},{y+r*.6} L{x-r*.7},{y-r*.3} Z',color,4);line(x,y-r,x,y+r*.6,color,3)
 elif kind=='station_encapsulamento':path(f'M{x},{y-r} C{x-r*1.25},{y+r*.15} {x-r*.6},{y+r} {x},{y+r} C{x+r*.6},{y+r} {x+r*1.25},{y+r*.15} {x},{y-r} Z',color,4)
 elif kind=='station_construtores':
  el('circle',dict(cx=x,cy=y,r=r*.56,stroke=color,stroke_width=4,fill='none'))
  for k in range(8):a=k*math.pi/4;line(x+math.cos(a)*r*.55,y+math.sin(a)*r*.55,x+math.cos(a)*r,y+math.sin(a)*r,color,5)
 elif kind=='station_relacoes':
  el('ellipse',dict(cx=x-r*.3,cy=y-r*.15,rx=r*.58,ry=r*.38,transform=f'rotate(-38 {x-r*.3} {y-r*.15})',stroke=color,stroke_width=5,fill='none'));el('ellipse',dict(cx=x+r*.3,cy=y+r*.15,rx=r*.58,ry=r*.38,transform=f'rotate(-38 {x+r*.3} {y+r*.15})',stroke=color,stroke_width=5,fill='none'))
 elif kind=='station_heranca':
  pts=[]
  for i in range(10):a=-math.pi/2+i*math.pi/5;rr=r if i%2==0 else r*.43;pts.append(f'{x+math.cos(a)*rr},{y+math.sin(a)*rr}')
  el('polygon',dict(points=' '.join(pts),fill=color))
 elif kind=='powerup':line(x-r*.6,y,x+r*.6,y,color,5);line(x,y-r*.6,x,y+r*.6,color,5)
 elif kind=='powerdown':line(x-r*.65,y,x+r*.65,y,color,6)
 elif kind=='junction':line(x,y+r*.65,x,y-r*.1,color,4);line(x,y-r*.1,x-r*.6,y-r*.65,color,4);line(x,y-r*.1,x+r*.6,y-r*.65,color,4)
 elif kind=='order':txt(x,y+r*.28,'1|2',r*.85,color,700,'middle')
 elif kind=='match':txt(x,y+r*.3,'<>',r*.95,color,700,'middle')
 elif kind=='debug':el('circle',dict(cx=x-r*.1,cy=y-r*.1,r=r*.55,fill='none',stroke=color,stroke_width=4));line(x+r*.3,y+r*.3,x+r*.8,y+r*.8,color,5)
 else:txt(x,y+r*.35,'?',r*1.5,color,700,'middle')
svg.append('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="841mm" height="594mm" viewBox="0 0 4205 2970">')
el('rect',dict(x=0,y=0,width=4205,height=2970,fill=NAVY))
# Quiet cartographic background: vector craters, orbit rings, stars and contour arcs.
rng=random.Random(181023)
for _ in range(125):
 x=rng.randrange(90,4115);y=rng.randrange(300,2735);el('circle',dict(cx=x,cy=y,r=rng.choice([2,3,4]),fill='#7582A3',opacity=.45))
for cx,cy,rr,fill in [(2100,1640,315,'#142445'),(650,540,90,'#1D2E51'),(3650,2280,150,'#203455')]:
 el('circle',dict(cx=cx,cy=cy,r=rr,fill=fill));el('ellipse',dict(cx=cx,cy=cy,rx=rr*1.5,ry=rr*.39,fill='none',stroke='#394462',stroke_width=6,transform=f'rotate(-22 {cx} {cy})'))
 for i in range(3):el('circle',dict(cx=cx+rr*(i*.35-.4),cy=cy+rr*(i*.2-.3),r=rr*(.08+i*.025),fill='#32415D',opacity=.55))
logo64=base64.b64encode(BRAND.read_bytes()).decode();logo_uri='data:image/png;base64,'+logo64
el('image',{'x':125,'y':65,'width':225,'height':200,'xlink:href':logo_uri})
txt(375,155,'MISSÃO COMETA',86,PAPER,700);txt(380,220,'EXPLORE. APRENDA. CONECTE.',24,MINT,700,letter_spacing=5)
txt(4050,135,'EDIÇÃO POO',29,GOLD,700,'end');txt(4050,184,'2-5 jogadores | 3 rotas | 5 insígnias',23,PAPER,400,'end');txt(4050,227,'126 cartas • conceitos, ordenação, associação e bugs',20,'#AAB8D1',400,'end')
line(140,280,4065,280,'#384663',3)
OFFX,OFFY=400,235
# route paths; draw below all landing spaces.
for route,points in enumerate(data['paths']):
 d='M '+' L '.join(f'{p["x"]+OFFX:.2f},{p["y"]+OFFY:.2f}' for p in points)
 path(d,'#071022',31);path(d,ROUTE[route],13,stroke_dasharray=('none' if route==0 else '30 14' if route==1 else '8 13'),opacity=.94)
# Junction bridges are navigable transfers, not additional landing spaces.
for pos in [6,12,18,24]:
 pts=[data['spaces'][r][pos] for r in range(3)]
 for r in range(2):
  a,b=pts[r],pts[r+1];line(a['x']+OFFX,a['y']+OFFY,b['x']+OFFX,b['y']+OFFY,'#98A5C4',3,stroke_dasharray='9 15',opacity=.35)
for route,spaces in enumerate(data['spaces']):
 for pos,p in enumerate(spaces):
  if pos in [0,30]:continue
  x,y=p['x']+OFFX,p['y']+OFFY;kind=data['spaceKinds'][route][pos];station=next((s for s in data['stations'] if pos in s['houses']),None)
  el('circle',dict(id=f'space-{"ABC"[route]}{pos:02d}',cx=x,cy=y,r=36,fill='#101F3B',stroke=ROUTE[route],stroke_width=5))
  if station:icon('station_'+station['topic'],x,y-6,19,station['color'])
  elif kind=='mini':icon(['order','match','debug'][route],x,y-6,18,PAPER)
  else:icon(kind,x,y-6,17,('#FD9BAC' if kind=='powerdown' else MINT if kind=='powerup' else PAPER))
  txt(x,y+24,f'{"ABC"[route]}{pos:02d}',14,PAPER,700,'middle')
  effect=data['spaceEffects'][route][pos]
  if effect:txt(x+45,y-8,f'{effect:+d}',22,ROUTE[route],700)
# Facility labels hover above the three independent approaches.
placed_labels=[]
all_nodes=[(p['x']+OFFX,p['y']+OFFY) for route in data['spaces'] for p in route]
all_path_points=[(p['x']+OFFX,p['y']+OFFY) for route in data['paths'] for p in route]
def intersects(a,b):return a[0]<b[2] and a[2]>b[0] and a[1]<b[3] and a[3]>b[1]
reserved=[(1740,1530,2460,1770),(1880,2415,2320,2580)]
for station,p in zip(data['stations'],data['stationPoints']):
 preferred=(p['x']+OFFX,p['y']+OFFY-205);candidates=[]
 for dx in range(-640,641,40):
  for dy in range(-480,481,40):
   cx,cy=preferred[0]+dx,preferred[1]+dy;box=(cx-250,cy-58,cx+250,cy+68)
   if box[0]<120 or box[2]>4085 or box[1]<310 or box[3]>2660:continue
   if any(intersects(box,b) for b in reserved+placed_labels):continue
   if any(box[0]-45<nx<box[2]+45 and box[1]-45<ny<box[3]+45 for nx,ny in all_nodes):continue
   hits=sum(box[0]-16<px<box[2]+16 and box[1]-16<py<box[3]+16 for px,py in all_path_points)
   candidates.append((hits*10000+math.hypot(dx,dy),cx,cy,box))
 if not candidates:raise ValueError('No clear station label position: '+station['topic'])
 _,x,y,box=min(candidates);placed_labels.append(box)

 el('rect',dict(x=x-240,y=y-48,width=480,height=106,rx=18,fill='#111E35',stroke=station['color'],stroke_width=3))
 icon('station_'+station['topic'],x-210,y+2,19,station['color']);txt(x-175,y,station['name'],25,PAPER,700);txt(x-175,y+36,station['badge'],19,station['color'])
# Start and finish are the same shared base.
x,y=data['base']['x']+OFFX,data['base']['y']+OFFY
el('rect',dict(x=x-195,y=y-62,width=390,height=124,rx=32,fill='#22334E',stroke=GOLD,stroke_width=6))
txt(x,y-7,'BASE COMETA',34,PAPER,700,'middle');txt(x,y+33,'INÍCIO / CHEGADA',20,GOLD,700,'middle')
txt(2100,1605,'ESCOLHA SUA MISSÃO',25,MINT,700,'middle');txt(2100,1652,'Acerte nas estações.',27,PAPER,700,'middle');txt(2100,1690,'Colete todas as insígnias.',25,PAPER,400,'middle');txt(2100,1728,'Volte à base para vencer.',25,PAPER,400,'middle')
# Legibility-first legend occupies its own clear bottom band.
el('rect',dict(x=100,y=2710,width=4005,height=200,rx=30,fill='#111F39',stroke='#3B4A68',stroke_width=2))
for i,(title,color) in enumerate(zip(['A / ÓRBITA CRISTAL','B / VALE LUNAR','C / ROTA AURORA'],ROUTE)):
 txt(165+i*1345,2756,title,24,color,700)
for i,(kind,title) in enumerate([('card','Carta'),('order','Ordenar'),('match','Associar'),('debug','Caça ao bug'),('powerup','Impulso'),('powerdown','Meteoro'),('junction','Entroncamento')]):
 xx=200+i*560;icon(kind,xx,2821,18,MINT if i<4 else GOLD);txt(xx+36,2830,title,22,PAPER,400)
txt(165,2876,'Nas estações ativas: acerte para coletar. Se errar, recue ao acesso e use o atalho no próximo turno.',21,'#AEBBD2')
svg.append('</svg>');board_svg=OUT/'01_Tabuleiro/Tabuleiro_POO_A1.svg';board_svg.write_text('\n'.join(svg))
board_pdf=OUT/'01_Tabuleiro/Tabuleiro_POO_A1.pdf'
subprocess.run(['inkscape',str(board_svg),'--export-type=pdf','--export-filename='+str(board_pdf)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
# Render from vectors at the physical page size: real 300-dpi output, not an upscaled screenshot.
doc=fitz.open(board_pdf);pix=doc[0].get_pixmap(dpi=300,alpha=False);pix.save(str(OUT/'01_Tabuleiro/Tabuleiro_POO_A1_300dpi.png'))
preview=doc[0].get_pixmap(matrix=fitz.Matrix(.53,.53),alpha=False);preview.save(str(OUT/'01_Tabuleiro/Previa_Tabuleiro.png'))
# Nine A4 landscape sheets, 95% of A1, 6-mm overlaps, printable 8-mm margins.
mosaic=fitz.open();pw,ph=landscape(A4);m=8*mm;usew,useh=pw-2*m,ph-2*m;overlap=6*mm;scale=.95
for row in range(3):
 for col in range(3):
  page=mosaic.new_page(width=pw,height=ph);sx=col*(usew-overlap)/scale;sy=row*(useh-overlap)/scale
  clip=fitz.Rect(sx,sy,min(sx+usew/scale,doc[0].rect.width),min(sy+useh/scale,doc[0].rect.height))
  if clip.is_empty:raise ValueError('Empty board tile')
  target=fitz.Rect(m,m,m+clip.width*scale,m+clip.height*scale);page.show_pdf_page(target,doc,0,clip=clip)
  page.insert_text((m,5*mm),f'MISSAO COMETA / POO | Mosaico {"ABC"[row]}{col+1} | 95% de A1 | imprimir em 100%',fontsize=7,color=(.12,.2,.32))
  page.draw_rect(target,color=(.4,.5,.6),width=.3,dashes='[3 3]')
mosaic.save(OUT/'01_Tabuleiro/Tabuleiro_Mosaico_A4_9folhas_95porcento.pdf',deflate=True)

# Card PDFs: 88 x 126 mm, four per sheet, matching mirrored backs for long-edge duplex.
W,H=A4;CW,CH=88*mm,126*mm;GX,GY=6*mm,6*mm;X0=(W-2*CW-GX)/2;Y0=(H-2*CH-GY)/2
styles={}
for name,font,size,lead in [('body','Cometa',9,12),('small','Cometa',8,10),('heading','Cometa-Bold',13,17),('code','Cometa-Mono',8,10)]:styles[name]=ParagraphStyle(name,fontName=font,fontSize=size,leading=lead,textColor=colors.HexColor(INK),spaceAfter=5)
font_fits=[]
def pflow(text,width,size,bold=False):
 style=ParagraphStyle('card',fontName='Cometa-Bold' if bold else 'Cometa',fontSize=size,leading=size*1.3,textColor=colors.HexColor(INK),spaceAfter=0)
 p=Paragraph(escape(text).replace('\n','<br/>'),style);_,h=p.wrap(width,9999);return p,h

def card_lines(q,size,width):
 blocks=[]
 def natural(text,bold=False):p,h=pflow(text,width,size,bold);blocks.append((p,h,size*.65))
 def code(text):
  font=size*.88;limit=max(18,int(width/(font*.602)));lines=[]
  for original in text.splitlines():
   indent=len(original)-len(original.lstrip());chunks=textwrap.wrap(original,width=limit,replace_whitespace=False,drop_whitespace=False,subsequent_indent=' '*min(indent+2,8)) or ['']
   lines.extend(chunks)
  block=Preformatted('\n'.join(lines),ParagraphStyle('code',fontName='Cometa-Mono',fontSize=font,leading=font*1.28,textColor=colors.HexColor(INK)))
  _,h=block.wrap(width,9999);blocks.append((block,h,size*.65))
 natural(q['prompt'],True)
 if q.get('code'):code(q['code'])
 if q['kind']=='match':
  natural('ITENS:')
  for i,label in enumerate(q['labels']):natural(f'{i+1}. {label}')
  natural('ASSOCIE A:')
 for i,opt in enumerate(q['options']):
  label=chr(65+i) if q['kind'] in ['quiz','debug'] else str(i+1)
  if q['kind'] in ['order','debug']:code(f'{label}. {opt}')
  else:natural(f'{label}. {opt}')
 return blocks,sum(h+gap for _,h,gap in blocks)
def crop(c,x,y):
 c.setStrokeColor(colors.HexColor('#A4ADBD'));c.setLineWidth(.35)
 for xx,yy,hdir,vdir in [(x,y,-1,-1),(x+CW,y,1,-1),(x,y+CH,-1,1),(x+CW,y+CH,1,1)]:
  c.line(xx+hdir*.8*mm,yy,xx+hdir*2.8*mm,yy);c.line(xx,yy+vdir*.8*mm,xx,yy+vdir*2.8*mm)
def front(c,q,x,y):
 color=KIND[q['kind']][2];c.setFillColor(colors.HexColor(PAPER));c.roundRect(x,y,CW,CH,10,fill=1,stroke=0);c.setStrokeColor(colors.HexColor(color));c.setLineWidth(1);c.roundRect(x,y,CW,CH,10,fill=0,stroke=1)
 c.setFillColor(colors.HexColor(NAVY));c.roundRect(x,y+CH-18*mm,CW,18*mm,9,fill=1,stroke=0);c.rect(x,y+CH-18*mm,CW,8*mm,fill=1,stroke=0)
 c.setFillColor(colors.HexColor(color));c.setFont('Cometa-Bold',9);c.drawString(x+5*mm,y+CH-6.6*mm,KIND[q['kind']][0]);c.setFont('Cometa',6.8);c.setFillColor(colors.HexColor('#DCE5F4'));c.drawString(x+5*mm,y+CH-12*mm,SUBJ_SHORT[q['topic']]);c.drawRightString(x+CW-4*mm,y+CH-6.6*mm,q['id'].upper())
 width=CW-10*mm;available=CH-30*mm
 for size in [9.2,8.9,8.6,8.3,8,7.7,7.4]:
  blocks,total=card_lines(q,size,width)
  if total<=available:break
 else:raise ValueError(f'Card {q["id"]} overflows: {total}>{available}')
 font_fits.append((q['id'],size,total,available))
 cursor=y+CH-21*mm
 for block,h,gap in blocks:block.drawOn(c,x+5*mm,cursor-h);cursor-=h+gap
 c.setFillColor(colors.HexColor('#53617C'));c.setFont('Cometa',6.4);tag=' / '.join(q['subjects']);c.drawString(x+5*mm,y+5.2*mm,tag if len(tag)<47 else tag[:44]+'...');c.setFont('Cometa-Bold',6.4);c.drawRightString(x+CW-5*mm,y+5.2*mm,'POO • COMETA');crop(c,x,y)
def back(c,q,x,y):
 color=KIND[q['kind']][2];c.setFillColor(colors.HexColor(NAVY));c.roundRect(x,y,CW,CH,10,fill=1,stroke=0);c.setStrokeColor(colors.HexColor(color));c.setLineWidth(1.3);c.roundRect(x+3*mm,y+3*mm,CW-6*mm,CH-6*mm,8,fill=0,stroke=1)
 c.drawImage(str(BRAND),x+14*mm,y+CH*.43,60*mm,60*mm,mask='auto',preserveAspectRatio=True,anchor='c')
 c.setFillColor(colors.HexColor(PAPER));c.setFont('Cometa-Bold',14);c.drawCentredString(x+CW/2,y+CH*.40,'MISSÃO COMETA');c.setFont('Cometa',8);c.setFillColor(colors.HexColor(color));c.drawCentredString(x+CW/2,y+CH*.34,KIND[q['kind']][0]);c.setFont('Cometa',7);c.drawCentredString(x+CW/2,y+CH*.27,q['id'].upper());c.setFillColor(colors.HexColor('#B9C6DF'));c.setFont('Cometa',6.7);c.drawCentredString(x+CW/2,y+8*mm,'EXPLORE. APRENDA. CONECTE.');crop(c,x,y)
card_outputs=[]
for kind,(_,name,color) in KIND.items():
 bank=[q for q in questions if q['kind']==kind];pdf=OUT/'02_Cartas'/f'Cartas_{name}_A4_Frente_Verso.pdf';c=canvas.Canvas(str(pdf),pagesize=A4);c.setTitle(f'Missão COMETA POO - {KIND[kind][0]} - frente e verso')
 for start in range(0,len(bank),4):
  batch=bank[start:start+4]
  for i,q in enumerate(batch):row,col=divmod(i,2);front(c,q,X0+col*(CW+GX),Y0+(1-row)*(CH+GY))
  c.setFont('Cometa',7);c.setFillColor(colors.HexColor(INK));c.drawString(X0,H-9*mm,f'MISSÃO COMETA / POO • {KIND[kind][0]} • FRENTE • {start//4+1}/{math.ceil(len(bank)/4)}');c.drawString(X0,8*mm,'88 x 126 mm • imprimir em 100% • duplex pela borda longa');c.showPage()
  for i,q in enumerate(batch):row,col=divmod(i,2);back(c,q,X0+(1-col)*(CW+GX),Y0+(1-row)*(CH+GY))
  c.setFont('Cometa',7);c.setFillColor(colors.HexColor(INK));c.drawString(X0,H-9*mm,f'MISSÃO COMETA / POO • {KIND[kind][0]} • VERSO • colunas espelhadas');c.showPage()
 c.save();card_outputs.append({'kind':kind,'cards':len(bank),'pages':2*math.ceil(len(bank)/4),'file':str(pdf.relative_to(OUT))})

# Shared document styles and page furniture.
S={
 'title':ParagraphStyle('title',fontName='Cometa-Bold',fontSize=26,leading=32,textColor=colors.HexColor(NAVY),spaceAfter=18),
 'h1':ParagraphStyle('h1',fontName='Cometa-Bold',fontSize=17,leading=23,textColor=colors.HexColor(INK),spaceAfter=12),
 'h2':ParagraphStyle('h2',fontName='Cometa-Bold',fontSize=11,leading=15,textColor=colors.HexColor(INK),spaceBefore=9,spaceAfter=7),
 'body':ParagraphStyle('body',fontName='Cometa',fontSize=9.5,leading=14,textColor=colors.HexColor(INK),spaceAfter=9),
 'small':ParagraphStyle('small',fontName='Cometa',fontSize=8,leading=11,textColor=colors.HexColor(INK),spaceAfter=7),
 'code':ParagraphStyle('code',fontName='Cometa-Mono',fontSize=7.3,leading=10,textColor=colors.HexColor(INK),spaceAfter=10)
}
def P(text,style='body'):return Paragraph(escape(text).replace('\n','<br/>'),S[style])
def footer(c,doc):
 c.setStrokeColor(colors.HexColor('#CDD6E4'));c.line(18*mm,17*mm,A4[0]-18*mm,17*mm);c.setFillColor(colors.HexColor('#596982'));c.setFont('Cometa',7);c.drawString(18*mm,12*mm,'MISSÃO COMETA | Edição POO | BETA 1.8');c.drawRightString(A4[0]-18*mm,12*mm,str(doc.page))
def document(path,story):SimpleDocTemplate(str(path),pagesize=A4,rightMargin=18*mm,leftMargin=18*mm,topMargin=20*mm,bottomMargin=23*mm,title='Missão COMETA - '+path.stem,author='COMETA / IFCE Campus Cedro').build(story,onFirstPage=footer,onLaterPages=footer)
rule_pages=[
('Missão COMETA','MANUAL DO PROFESSOR E DOS EXPLORADORES',[
 'Edição física de Programação Orientada a Objetos. Uma adaptação para impressão do jogo digital: três rotas, desafios curtos, coleção de insígnias e retorno à base.',
 'Jogadores: 2 a 5 por tabuleiro. Para turmas maiores, forme grupos independentes; cada grupo usa uma cópia do tabuleiro e do conjunto de cartas. Um professor pode circular entre os grupos.',
 'Duração sugerida: 30 a 60 minutos. Material externo: um dado comum de seis faces, cronômetro, lápis e papel de rascunho. Eles não acompanham o ZIP.',
 'Objetivo: conquistar uma insígnia em cada estação ativa e retornar à Base COMETA. A distância percorrida não é uma nota. Ao atingir o tempo da aula sem um vencedor, encerre e discuta as dificuldades, sem inventar uma vitória por ranking.',
 'O conjunto inclui 126 cartas em português: 41 conceitos originais mais 16 novos, 23 ordenações, 23 associações e 23 caças ao bug. Os exemplos adotam recursos compatíveis com Java 17 ou posterior, sem recursos de prévia.'
]),
('01 / Prepare a missão','ASSUNTOS, ESTAÇÕES E BARALHOS',[
 'Escolha os assuntos antes da partida: classes e objetos, encapsulamento, construtores, relações entre objetos, herança/polimorfismo, classes abstratas, interfaces, modificador final e membros static. O assunto está no rodapé de cada carta.',
 'Classes abstratas e interfaces pertencem à estação de Herança/Polimorfismo (Antena Evolução). Final e static pertencem à estação de Classes e Objetos (Observatório Cristal). Isso mantém cinco estações, sem criar uma sexta insígnia.',
 'Mantenha ativas somente as estações que tenham cartas dos assuntos escolhidos. Exemplo: uma missão só de interfaces exige apenas a estrela da Antena Evolução. Uma missão de final e static exige apenas o cristal do Observatório.',
 'Separe as cartas por tipo e por estação, retirando assuntos não escolhidos. Embaralhe cada conjunto. Cartas usadas vão ao fundo do respectivo conjunto; evite repetições enquanto houver cartas novas.',
 'Entregue um peão e um passaporte a cada jogador. Sorteie a rota inicial com o dado: 1-2 = A, 3-4 = B, 5-6 = C. A fila segue a ordem de entrada no grupo. O sorteio altera a rota, não a ordem dos turnos.',
 'O professor ou mediador guarda o gabarito separado. Nunca coloque as respostas no verso das cartas de desafio.'
]),
('02 / Um turno por jogador','LANCE, MOVA, PUXE E RESPONDA',[
 '1. Inicie o cronômetro quando o jogador receber a vez. Sugestão: 120 segundos para lançar, mover, puxar e responder. O professor pode escolher de 30 a 300 segundos antes de começar.',
 '2. Lance o dado e avance o número sorteado pela sua rota. Os símbolos identificam os efeitos; o código A01, B01 ou C01 identifica a casa para conferir o movimento.',
 '3. Se o trajeto ultrapassaria a terceira casa de uma estação ativa cuja insígnia ainda falta, pare na casa central dessa estação. Não é possível pular uma insígnia obrigatória.',
 '4. Na casa de carta (?) puxe um conceito do conteúdo de uma estação ativa ainda faltante. No minijogo, A usa ordenação, B associação e C caça ao bug. Se não houver cartas desse tipo para o assunto escolhido, use conceitos.',
 '5. Na estação ativa, responda ao tema daquela estação. Casas de estação inativa funcionam como cartas de treino de um conteúdo ativo, sem conceder insígnia. Para variar como no digital: lance o dado de novo apenas para escolher o tipo, sem mover: par = conceito; ímpar = ordenação em A, associação em B ou caça ao bug em C. Se faltar esse tipo, use conceito.',
 '6. Acerto: avance uma casa extra. Erro comum: recue duas casas. Deslocamentos extras são confirmados e não ativam outro efeito nessa rodada. Eles também não podem ultrapassar uma estação obrigatória sem a insígnia.'
]),
('03 / Rotas e efeitos','IMPULSOS, METEOROS E ENTRONCAMENTOS',[
 'Impulso (+): avance a quantidade escrita junto à casa. Meteoro (-): recue a quantidade indicada. Esses efeitos encerram o turno após confirmar o destino; não puxe carta e não ative o efeito da nova casa.',
 'Entroncamentos: as casas 6, 12, 18 e 24 de cada rota conectam os caminhos. Puxe o minijogo da rota. Se acertar, mantenha a rota e avance uma casa. Se errar, mude para a próxima rota na mesma posição: A -> B -> C -> A. Exemplo: A12 -> B12. O desvio não é um recuo de casas.',
 'As rotas têm obstáculos diferentes: A concentra impulsos no início; B tem meteoros no começo e impulsos depois; C tem mais meteoros no trecho central. Todas visitam as cinco estações.',
 'Atalho: se errar a carta de uma estação ativa, volte à casa de acesso imediatamente anterior às três casas da estação. No próximo turno, use o atalho para a casa central em vez de lançar o dado e tente uma nova carta. O atalho consome o movimento do turno.',
 'Acesso / casa central: Cristal 2 / 4; Água 8 / 10; Oficina 14 / 16; Conexões 20 / 22; Evolução 26 / 28. O acesso pode ter outro símbolo, mas o retorno obrigatório não ativa esse símbolo.',
 'Enquanto a insígnia dessa estação faltar, não lance o dado para escapar do bloqueio: use o atalho e tente novamente.'
]),
('04 / Coleção e chegada','AS INSÍGNIAS SÃO CONQUISTADAS POR ACERTO',[
 'Parar ou passar pela estação não concede a insígnia automaticamente. É preciso puxar uma carta do conteúdo da estação e responder corretamente. As três casas da estação oferecem a mesma oportunidade.',
 'Ao acertar, coloque o marcador no passaporte: cristal = classes/objetos; gota = encapsulamento; engrenagem = construtores; elos = relações; estrela = herança/polimorfismo. Cada insígnia é única e não é duplicada por novos acertos.',
 'As insígnias de estações desativadas não são exigidas. Marque essas estações no passaporte antes do início, para todos saberem quais coleções valem.',
 'Vence quem primeiro alcançar a Base COMETA na posição 30, com todas as insígnias ativas. Não é necessário tirar o número exato: o movimento para na base. Sem a coleção necessária, o movimento é bloqueado pela primeira estação faltante.',
 'A vitória encerra só o grupo daquele tabuleiro. Em uma turma com vários grupos, os demais continuam jogando. O professor pode comparar estratégias e dúvidas depois, sem transformar a posição em avaliação individual.',
 'Se a partida terminar por tempo ou limite de rodadas, registre o que foi concluído e realize uma revisão coletiva. Não declare vencedor sem a coleção e a chegada.'
]),
('05 / Quatro tipos de desafio','COMO RESPONDER E CONFERIR',[
 'Conceitos: escolha uma única alternativa A, B, C ou D. Todas as cartas de escolha única, inclusive caça ao bug, têm quatro opções.',
 'Ordenação: anote os números de todos os itens na sequência pedida. Exemplo: 3 -> 1 -> 2. O enunciado define também convenções de organização quando Java permitir outras disposições válidas.',
 'Associação: para cada item da coluna ITENS, informe o número da opção correspondente. Exemplo: item 1 -> opção 3. Use cada opção uma única vez.',
 'Caça ao bug: escolha a alternativa A, B, C ou D que apresenta o problema pedido no contexto do enunciado. Não procure um erro diferente que dependa de uma suposição não indicada.',
 'O mediador confere pelo ID da carta e lê a explicação depois da resposta. O gabarito corresponde exatamente à ordem impressa das alternativas deste kit, não à ordem aleatória de uma partida digital.',
 'Se houver dúvida de interpretação, o professor decide antes de aplicar o movimento e anota o ID para revisão. Os exemplos usam nomes em português mesmo quando a palavra-chave Java é inglesa.'
]),
('06 / Tempo e mediação','A FILA NÃO DEVE PARAR',[
 'Quando o cronômetro terminar, o mediador passa a vez imediatamente, sem esperar um botão, uma resposta ou o retorno do participante ausente. Quem não lançou permanece na posição atual.',
 'Se o movimento do dado já foi determinado, conclua o movimento pendente. Se houver carta não puxada ou questão sem resposta, registre erro e aplique a consequência correspondente; na estação, o retorno e o atalho permanecem obrigatórios.',
 'Se a resposta já foi conferida e só falta deslocar o peão, conclua esse deslocamento sem reavaliar a resposta. Depois passe a vez. Uma segunda conferência do relógio não deve pular outro jogador.',
 'Depois que todos tiverem jogado, começa a próxima rodada na mesma ordem. Sugestão: até 20 rodadas; o professor pode ajustar a duração antes do início.',
 'Os colegas podem acompanhar e discutir a explicação depois da resposta, sem revelar a alternativa enquanto a carta estiver valendo. Ofereça tempo ampliado ou leitura mediada quando necessário; combine essas adaptações antes de jogar.',
 'Para manter o ritmo, um jogador pode cuidar do relógio e outro do movimento, mas apenas o participante da vez responde pela própria jogada. Troque os papéis entre as rodadas.'
]),
('07 / Imprima e monte','ESCALA, DUPLEX E RECORTE',[
 'Tabuleiro: use o PDF A1 em 100% para uma peça de 841 x 594 mm. A imagem PNG foi renderizada a 300 dpi (aproximadamente 9933 x 7016 pixels); o SVG e o PDF preservam caminhos e textos vetoriais.',
 'Impressora A4: o mosaico tem nove folhas em paisagem, identificadas A1-A3, B1-B3 e C1-C3. Imprima cada página em 100%, sem ajustar. Recorte as margens, sobreponha 6 mm e alinhe o desenho. O mapa montado corresponde a 95% de A1, cerca de 799 x 564 mm.',
 'Cartas: quatro por folha A4, 88 x 126 mm, com marcas de corte. As páginas alternam frente e verso; o verso já tem as colunas espelhadas. Use duplex pela BORDA LONGA, em escala 100%. Teste primeiro as páginas 1 e 2 em papel comum.',
 'Sem duplex automático, imprima primeiro as páginas ímpares e depois as pares, testando a orientação da sua impressora. Como alternativa, imprima só as frentes e use protetores opacos.',
 'Sugestão de material: cartas em papel de 180-250 g/m², tabuleiro em papel fosco ou adesivo montado em papelão; ajuste à capacidade da impressora. Confira alinhamento e corte em uma folha antes de imprimir o baralho inteiro.',
 'Peças: recorte cinco peões e 25 insígnias. Os passaportes e marcadores numerados ajudam a responder os minijogos sem escrever nas cartas. Guarde o gabarito fora da vista dos jogadores.',
 'Arquivo editável: o JSON contém o banco completo e o gabarito da edição impressa. Os scripts do repositório reproduzem os arquivos. Esta é uma adaptação didática para impressão; não há avaliação de eficácia educacional incorporada a este kit.'
])]
manual=[]
for i,(title,kicker,paragraphs) in enumerate(rule_pages):
 if i:manual.append(PageBreak())
 manual.extend([P(kicker,'small'),P(title,'title')])
 for paragraph in paragraphs:manual.append(P(paragraph))
manual.extend([Spacer(1,8*mm),P('Referências técnicas: Java Language Specification, Java SE 21, capítulos 8 (Classes) e 9 (Interfaces).','small'),P('https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\nhttps://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html','small')])
document(OUT/'03_Regras_e_Gabaritos/Manual_POO.pdf',manual)
# Answer booklet; no answers are printed on challenge-card backs.
answer_story=[P('GABARITO DO MEDIADOR','small'),P('Respostas e explicações','title'),P('Somente o professor ou mediador deve consultar este caderno durante a jogada. Os IDs e a ordem das alternativas correspondem aos PDFs deste kit. As respostas do aplicativo são embaralhadas separadamente.')]
for kind in KIND:
 answer_story.extend([PageBreak(),P(KIND[kind][0],'title')])
 for q in [v for v in questions if v['kind']==kind]:
  if kind in ['quiz','debug']:solution=f'{chr(65+q["answer"][0])}. {q["options"][q["answer"][0]]}'
  elif kind=='order':solution=' -> '.join(str(i+1) for i in q['answer'])
  else:solution='; '.join(f'{i+1} -> {value+1}' for i,value in enumerate(q['answer']))
  group=[P(q['id'].upper()+' / '+', '.join(q['subjects']),'h2'),P('Resposta: '+solution,'small')]
  if kind=='order':
   for index in q['answer']:
    text=q['options'][index];group.append(Preformatted('\n'.join(textwrap.wrap(text,105,replace_whitespace=False,drop_whitespace=False)),S['code']))
  group.append(P(q['explanation'],'small'));group.append(Spacer(1,3*mm));answer_story.append(KeepTogether(group))
document(OUT/'03_Regras_e_Gabaritos/Gabarito_POO_126_Cartas.pdf',answer_story)
# Components, drawn as vectors, with visual reminders on passports.
comp=OUT/'04_Pecas/Pecas_Insignias_e_Passaportes_A4.pdf';c=canvas.Canvas(str(comp),pagesize=A4)
def component_heading(title,sub):
 c.setFillColor(colors.HexColor(NAVY));c.setFont('Cometa-Bold',18);c.drawString(16*mm,H-20*mm,title);c.setFont('Cometa',8);c.drawString(16*mm,H-27*mm,sub)
component_heading('Peões e insígnias','Recorte em 100%. Cole os peões em bases de papelão; use uma cor por jogador.')
player_colors=[MINT,VIOLET,GOLD,'#8AB6FF','#FF9EC0']
for i,col in enumerate(player_colors):
 xx=(25+i*39)*mm;yy=H-62*mm;c.setFillColor(colors.HexColor(col));c.circle(xx,yy,8*mm,fill=1,stroke=0);c.setFillColor(colors.HexColor(NAVY));c.setFont('Cometa-Bold',15);c.drawCentredString(xx,yy-5,str(i+1));c.setFont('Cometa',7);c.drawCentredString(xx,yy-15*mm,'EXPLORADOR '+str(i+1))
# Use the same vector symbols as the SVG board, via miniature independent SVG conversion is unnecessary:
# five mnemonic symbols on physical counters are drawn with PDF paths below.
def badge_pdf(c,topic,cx,cy,r,color):
 c.setStrokeColor(colors.HexColor(color));c.setFillColor(colors.HexColor(color));c.setLineWidth(1.2)
 if topic=='fundamentos':
  p=c.beginPath();p.moveTo(cx,cy+r);p.lineTo(cx+r*.7,cy+r*.3);p.lineTo(cx+r*.5,cy-r*.7);p.lineTo(cx-r*.5,cy-r*.7);p.lineTo(cx-r*.7,cy+r*.3);p.close();c.drawPath(p,stroke=1,fill=0);c.line(cx,cy+r,cx,cy-r*.7)
 elif topic=='encapsulamento':
  p=c.beginPath();p.moveTo(cx,cy+r);p.curveTo(cx-r*1.2,cy-r*.1,cx-r*.6,cy-r,cx,cy-r);p.curveTo(cx+r*.6,cy-r,cx+r*1.2,cy-r*.1,cx,cy+r);c.drawPath(p,stroke=1,fill=0)
 elif topic=='construtores':
  c.circle(cx,cy,r*.55,fill=0,stroke=1)
  for k in range(8):a=k*math.pi/4;c.line(cx+math.cos(a)*r*.55,cy+math.sin(a)*r*.55,cx+math.cos(a)*r,cy+math.sin(a)*r)
 elif topic=='relacoes':c.ellipse(cx-r,cy-r*.25,cx+r*.15,cy+r*.55,fill=0,stroke=1);c.ellipse(cx-r*.15,cy-r*.55,cx+r,cy+r*.25,fill=0,stroke=1)
 else:
  p=c.beginPath()
  for k in range(10):a=math.pi/2+k*math.pi/5;rr=r if k%2==0 else r*.43;xx,yy=cx+math.cos(a)*rr,cy+math.sin(a)*rr;(p.moveTo if k==0 else p.lineTo)(xx,yy)
  p.close();c.drawPath(p,fill=1,stroke=0)
for row in range(5):
 for col,s in enumerate(data['stations']):
  xx=(26+col*39)*mm;yy=(178-row*27)*mm;c.setFillColor(colors.HexColor(NAVY));c.circle(xx,yy,9*mm,fill=1,stroke=0);badge_pdf(c,s['topic'],xx,yy,5.8*mm,s['color']);c.setFillColor(colors.HexColor(INK));c.setFont('Cometa',6);c.drawCentredString(xx,yy-12*mm,['Cristal','Gota','Engrenagem','Elos','Estrela'][col])
c.setFont('Cometa',8);c.drawString(16*mm,28*mm,'25 marcadores: uma coleção completa para cada um dos cinco jogadores.');c.showPage()
for i in range(5):
 if i%2==0:component_heading('Passaporte do explorador','Uma ficha por jogador. Marque antes da partida quais estações estão ativas.')
 y=H-(50+(i%2)*116)*mm;x=15*mm;w=180*mm;h=102*mm;c.setStrokeColor(colors.HexColor('#AEBBD0'));c.roundRect(x,y-h,w,h,10,fill=0,stroke=1);c.setFillColor(colors.HexColor(NAVY));c.setFont('Cometa-Bold',14);c.drawString(x+6*mm,y-12*mm,f'EXPLORADOR {i+1} / MISSÃO COMETA');c.setFont('Cometa',9);c.drawString(x+6*mm,y-23*mm,'Nome: ____________________   Rota inicial: A / B / C')
 for col,s in enumerate(data['stations']):
  xx=x+(20+col*35)*mm;yy=y-44*mm;c.setFillColor(colors.HexColor(NAVY));c.circle(xx,yy,8*mm,fill=1,stroke=0);badge_pdf(c,s['topic'],xx,yy,5*mm,s['color']);c.setFillColor(colors.HexColor(INK));c.setFont('Cometa',7);c.drawCentredString(xx,yy-14*mm,['Cristal','Gota','Engrenagem','Elos','Estrela'][col]);c.setStrokeColor(colors.HexColor(INK));c.rect(xx-1.5*mm,yy-22*mm,3*mm,3*mm,fill=0,stroke=1);c.setFont('Cometa',6);c.drawCentredString(xx,yy-27*mm,'estação ativa')
 c.setFont('Cometa',8);c.drawString(x+6*mm,y-87*mm,'Acertos: ______  Tentativas: ______  Rodada: ______');c.setFont('Cometa',7);c.drawString(x+6*mm,y-95*mm,'Colete todas as insígnias ativas e volte à base para vencer.')
 if i%2==1 or i==4:c.showPage()
component_heading('Resposta sem riscar a carta','Use lápis no rascunho ou recorte marcadores de alternativas e de ordenação.')
for row in range(5):
 for col,label in enumerate(['A','B','C','D','1','2','3','4','5']):
  xx=(23+col*20)*mm;yy=(240-row*28)*mm;c.setStrokeColor(colors.HexColor('#AEBBD0'));c.roundRect(xx-7*mm,yy-7*mm,14*mm,14*mm,4,fill=0,stroke=1);c.setFillColor(colors.HexColor(INK));c.setFont('Cometa-Bold',13);c.drawCentredString(xx,yy-4,label)
c.setFont('Cometa',9);c.drawString(16*mm,70*mm,'Conceitos / bugs: escolha A, B, C ou D.');c.drawString(16*mm,62*mm,'Ordenação: organize 1-5 na sequência pedida.');c.drawString(16*mm,54*mm,'Associação: anote item -> opção, sem repetir opções.');c.save()
# Compact visual-identity guide, with actual brand exports included in the archive.
brand_dir=OUT/'05_Identidade';shutil.copyfile(BRAND,brand_dir/'Missao_COMETA_Logo_Transparente.png')
for variant in ['principal','negativa']:
 source=BRAND.parent/f'cometa-logo-{variant}.svg'
 if source.is_file():(brand_dir/source.name).write_text(source.read_text().replace('xlink:href="cometa-mark.png"','xlink:href="'+logo_uri+'"'))
for size in [32,180,192,512]:Image.open(BRAND).resize((size,size),Image.Resampling.LANCZOS).save(brand_dir/f'Icone_COMETA_{size}px.png')
Image.open(BRAND).save(brand_dir/'favicon.ico',sizes=[(16,16),(32,32),(48,48)])
identity=[]
identity.extend([P('SISTEMA VISUAL','small'),P('Missão COMETA','title'),P('Exploração, aprendizagem e conexão. A marca reúne a trajetória de um cometa, uma peça hexagonal de tabuleiro e uma estrela que simboliza a descoberta. O nome principal continua genérico para diferentes disciplinas; POO identifica somente esta edição impressa.')])
from reportlab.platypus import Image as FlowImage
identity.append(FlowImage(str(BRAND),width=70*mm,height=70*mm));identity.append(P('Marca principal e ícone','h1'));identity.append(P('Use o símbolo com o nome Missão COMETA em cabeçalhos e materiais. Nos favicons e atalhos, use apenas o símbolo. Os arquivos PNG têm transparência; não acrescente um retângulo preto ao fundo.'))
identity.append(PageBreak());identity.append(P('Cores e tipografia','title'))
rows=[['Cor','Hex','Uso']]+[[name,hex,use] for name,hex,use in [('Espaço profundo',NAVY,'Fundo e contornos'),('Menta orbital',MINT,'Ações e rota A'),('Violeta lunar',VIOLET,'Conexões e rota B'),('Ouro da descoberta',GOLD,'Estrelas e rota C'),('Papel estelar',PAPER,'Leitura e cartas')]]
table=Table(rows,colWidths=[48*mm,30*mm,92*mm]);table.setStyle(TableStyle([('FONTNAME',(0,0),(-1,0),'Cometa-Bold'),('FONTNAME',(0,1),(-1,-1),'Cometa'),('FONTSIZE',(0,0),(-1,-1),9),('BACKGROUND',(0,0),(-1,0),colors.HexColor('#E6EEF7')),('BOTTOMPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),10),('LINEBELOW',(0,0),(-1,-1),.4,colors.HexColor('#CDD6E4'))]));identity.append(table);identity.extend([Spacer(1,10*mm),P('Digital: Space Grotesk em títulos e marca; Inter ou a fonte de sistema no corpo. Impressão: DejaVu Sans e DejaVu Sans Mono para código, incorporadas nos PDFs para manter acentos e medidas.'),P('Reserve ao redor da marca pelo menos um quarto de sua altura. Preserve a proporção. Evite sombras adicionais, inclinação, recoloração e fundos que escondam os contornos. Para ícones pequenos, use os arquivos próprios de 32, 192 ou 512 pixels.'),P('Os símbolos das estações são cristal, gota, engrenagem, elos e estrela. Rotas têm cor e letra A/B/C; os desafios têm nome e símbolo, sem depender somente da cor.'),P('Origem dos ativos: símbolo criado com geração de imagem para este projeto; tabuleiro, cartas, peças e diagramação construídos especificamente para esta edição. A marca representa o jogo, sem substituir a identidade institucional do IFCE.','small')]);document(brand_dir/'Guia_de_Identidade_COMETA.pdf',identity)
# Inventory and semantic validation for reproducibility.
manifest={'edition':'POO','version':data['version'],'language':'pt','questions':len(questions),'subjects':dict(Counter(s for q in questions for s in q['subjects'])),'decks':card_outputs,'board':{'millimeters':[841,594],'dpi':300,'pixels':[pix.width,pix.height],'spacesPerRoute':30,'routes':3,'stations':5},'stationLabelBounds':placed_labels,'minimumBodyFont':min(x[1] for x in font_fits),'cardFits':[{'id':i,'font':s,'usedHeight':round(h,2),'availableHeight':round(a,2)} for i,s,h,a in font_fits]}
(OUT/'06_Dados_editaveis/Manifesto_da_Edicao.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
for q in questions:
 assert len(q['answer'])==(len(q['options']) if q['kind']=='order' else len(q['labels']) if q['kind']=='match' else 1)
 assert all(0<=i<len(q['options']) for i in q['answer'])
 assert len(q['options'])==4 if q['kind'] in ['quiz','debug'] else True
readme='''MISSÃO COMETA — EDIÇÃO FÍSICA DE POO — BETA 1.8\n\nCOMECE AQUI\n1. Leia 03_Regras_e_Gabaritos/Manual_POO.pdf.\n2. Escolha A1 ou o mosaico de nove A4 (95% de A1).\n3. Escolha os assuntos, separe as cartas e marque as estações ativas.\n4. Imprima cartas em A4, 100%, duplex pela BORDA LONGA. Teste duas páginas primeiro.\n5. Recorte as peças e use um dado, cronômetro e lápis.\n\nCONTEÚDO\n01_Tabuleiro: PDF e SVG A1, PNG 300 dpi e mosaico A4.\n02_Cartas: quatro PDFs de frente/verso, com 126 cartas de 88 x 126 mm.\n03_Regras_e_Gabaritos: manual e respostas do mediador, separados das cartas.\n04_Pecas: cinco peões, 25 insígnias, cinco passaportes e marcadores de resposta.\n05_Identidade: logo transparente, ícones, favicon e guia visual.\n06_Dados_editaveis: questões na ordem impressa e manifesto técnico.\n\nAssuntos novos: classes abstratas, interfaces, modificador final e membros static.\nAs disciplinas e os dados de contas de professores NÃO fazem parte deste pacote.\nGabaritos correspondem à ordem impressa, não ao embaralhamento de uma partida digital.\nProjeto: https://github.com/michaellopes16/cometa-missao-poo\nJogo: https://cometa-missao-poo.vercel.app/\n'''
(OUT/'LEIA-ME.txt').write_text(readme)
shutil.copyfile(DATA,OUT/'06_Dados_editaveis/Fonte_Tabuleiro_e_Cartas.json')
shutil.copyfile(Path(__file__),OUT/'06_Dados_editaveis/build-physical-kit.py')
print(json.dumps({'questions':len(questions),'decks':card_outputs,'boardPixels':[pix.width,pix.height],'minimumBodyFont':manifest['minimumBodyFont'],'pdfs':len(list(OUT.rglob('*.pdf')))},ensure_ascii=False))
