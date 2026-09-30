"""Recreate the BETA figures: Python 3, reportlab and PyMuPDF (fitz).

Vector geometry and text are authored here; SVG/PDF are the publication masters.
Run from any directory: python docs/figures/generate_figures.py
"""
from pathlib import Path
from math import atan2, cos, sin, pi
from xml.etree import ElementTree
import fitz
from reportlab.graphics import renderPDF
from reportlab.graphics.shapes import Drawing, Rect, Circle, Line, Polygon, PolyLine, String
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

OUT = Path(__file__).resolve().parent
FONT_DIR = Path('/usr/share/fonts/truetype/dejavu')
pdfmetrics.registerFont(TTFont('Diagram', str(FONT_DIR / 'DejaVuSans.ttf')))
pdfmetrics.registerFont(TTFont('DiagramBold', str(FONT_DIR / 'DejaVuSans-Bold.ttf')))
from reportlab.lib.colors import HexColor

INK, MUTED, LINE = '#17283F', '#53647A', '#C5CED9'
TEAL, BLUE, PURPLE, GOLD, RED = '#087F77', '#2866A5', '#7155A2', '#8F630D', '#B34358'
PALE = {'teal':'#E9F7F3', 'blue':'#EEF4FC', 'purple':'#F4EFFB', 'gold':'#FFF7E8', 'red':'#FCEFF2'}

class Figure:
    W, H = 1800, 1280
    def __init__(self):
        self.d = Drawing(self.W, self.H)
        self.rect(0, 0, self.W, self.H, '#FFFFFF', '#FFFFFF', 0)
    def rect(self,x,y,w,h,fill='#FFFFFF',stroke=LINE,r=16,sw=1.8):
        self.d.add(Rect(x,self.H-y-h,w,h,rx=r,ry=r,fillColor=HexColor(fill),strokeColor=HexColor(stroke),strokeWidth=sw))
    def circle(self,x,y,r,fill='#FFFFFF',stroke=INK,sw=2):
        self.d.add(Circle(x,self.H-y,r,fillColor=HexColor(fill),strokeColor=HexColor(stroke),strokeWidth=sw))
    def line(self,x1,y1,x2,y2,color=LINE,sw=2,dash=None):
        self.d.add(Line(x1,self.H-y1,x2,self.H-y2,strokeColor=HexColor(color),strokeWidth=sw,strokeDashArray=dash))
    def poly(self,pts,fill,stroke=None,sw=2):
        self.d.add(Polygon([v for x,y in pts for v in (x,self.H-y)],fillColor=HexColor(fill),strokeColor=HexColor(stroke or fill),strokeWidth=sw))
    def text(self,x,y,s,size=23,color=INK,bold=False,anchor='start',maxw=None):
        font='DiagramBold' if bold else 'Diagram'
        if maxw is not None:
            width=pdfmetrics.stringWidth(s,font,size)
            if width>maxw:size=round(size*maxw/width,2)
            assert size>=18, (s,size,maxw)
        self.d.add(String(x,self.H-y,s,fontName=font,fontSize=size,fillColor=HexColor(color),textAnchor=anchor))
    def lines(self,x,y,lines,size=22,gap=32,color=MUTED,maxw=None):
        for i,s in enumerate(lines):self.text(x,y+i*gap,s,size,color,maxw=maxw)
    def arrow(self,pts,color=INK,sw=2.6,dash=None,both=False):
        self.d.add(PolyLine([v for x,y in pts for v in (x,self.H-y)],strokeColor=HexColor(color),strokeWidth=sw,strokeDashArray=dash,fillColor=None))
        def head(a,b):
            angle=atan2(b[1]-a[1],b[0]-a[0]);r=11
            self.poly([b,(b[0]-r*cos(angle-pi/6),b[1]-r*sin(angle-pi/6)),(b[0]-r*cos(angle+pi/6),b[1]-r*sin(angle+pi/6))],color)
        head(pts[-2],pts[-1])
        if both:head(pts[1],pts[0])
    def label(self,x,y,s,size=18,color=MUTED):
        w=pdfmetrics.stringWidth(s,'Diagram',size)+20
        self.rect(x-w/2,y-23,w,32,'#FFFFFF','#FFFFFF',5,0)
        self.text(x,y,s,size,color,anchor='middle')
    def step(self,x,y,w,h,n,title,lines,accent=TEAL,fill=PALE['teal'],icon=None):
        self.rect(x,y,w,h,fill,accent,18,1.8)
        self.circle(x+33,y+36,18,accent,accent)
        self.text(x+33,y+43,str(n),19,'#FFFFFF',True,'middle')
        title_size=25
        while pdfmetrics.stringWidth(title,'DiagramBold',title_size)>w-88:title_size-=1
        self.text(x+63,y+43,title,title_size,INK,True,maxw=w-88)
        self.lines(x+26,y+91,lines,size=20,gap=32,maxw=w-52)
    def icon(self,kind,x,y,c=TEAL):
        # Original small illustrations, not third-party or game screenshot assets.
        if kind=='person':
            self.circle(x+31,y+14,12,'#FFFFFF',c,3)
            self.rect(x+12,y+32,38,29,'#FFFFFF',c,12,3)
            self.line(x+5,y+66,x+57,y+66,c,5)
        elif kind=='book':
            self.poly([(x,y+8),(x+26,y+3),(x+26,y+56),(x,y+61)],'#FFFFFF',c,3)
            self.poly([(x+26,y+3),(x+53,y+8),(x+53,y+61),(x+26,y+56)],'#FFFFFF',c,3)
            for dy in (22,34,46):self.line(x+7,y+dy,x+20,y+dy-2,c,2);self.line(x+33,y+dy-2,x+46,y+dy,c,2)
        elif kind=='die':
            self.rect(x,y,60,60,'#FFFFFF',c,11,3)
            for dx,dy in ((15,15),(45,15),(30,30),(15,45),(45,45)):self.circle(x+dx,y+dy,3.7,c,c)
        elif kind=='cards':
            self.rect(x,y,48,62,'#FFFFFF',c,7,2.5);self.rect(x+10,y+8,48,62,'#FFFFFF',c,7,2.5)
            self.text(x+34,y+53,'?',32,c,True,'middle')
        elif kind=='screen':
            self.rect(x,y,66,45,'#FFFFFF',c,5,3)
            self.line(x+33,y+46,x+33,y+57,c,3);self.line(x+13,y+59,x+53,y+59,c,3)
            self.line(x+12,y+15,x+54,y+15,c,2);self.line(x+12,y+27,x+39,y+27,c,2)
        elif kind=='cloud':
            self.circle(x+18,y+37,15,'#FFFFFF',c,3);self.circle(x+35,y+22,21,'#FFFFFF',c,3);self.circle(x+56,y+36,16,'#FFFFFF',c,3)
            self.rect(x+17,y+34,40,20,'#FFFFFF','#FFFFFF',0,0);self.line(x+17,y+54,x+56,y+54,c,3)
        elif kind=='code':
            for a,b in (((20,15),(8,30)),((8,30),(20,45)),((47,15),(59,30)),((59,30),(47,45)),((38,10),(28,50))):self.line(x+a[0],y+a[1],x+b[0],y+b[1],c,3)
        elif kind=='badge':
            self.poly([(x+15,y+40),(x+15,y+65),(x+29,y+57),(x+43,y+65),(x+43,y+40)],'#FFFFFF',c,3)
            self.circle(x+29,y+26,22,'#FFFFFF',c,3)
            self.poly([(x+29,y+12),(x+40,y+24),(x+29,y+39),(x+18,y+24)],PALE['teal'],c,2)
        elif kind=='check':
            self.circle(x+30,y+30,27,'#FFFFFF',c,3)
            self.line(x+16,y+30,x+27,y+41,c,4);self.line(x+27,y+41,x+46,y+20,c,4)
        elif kind=='rocket':
            self.poly([(x+31,y+2),(x+48,y+28),(x+44,y+51),(x+18,y+51),(x+14,y+28)],'#FFFFFF',c,3)
            self.circle(x+31,y+26,7,'#FFFFFF',c,2)
            self.poly([(x+18,y+37),(x+7,y+55),(x+18,y+51)],PALE['gold'],c)
            self.poly([(x+44,y+37),(x+55,y+55),(x+44,y+51)],PALE['gold'],c)
            self.line(x+25,y+56,x+25,y+67,GOLD,3);self.line(x+36,y+56,x+36,y+64,GOLD,3)
    def database(self,x,y,w,h,title,lines):
        self.rect(x,y,w,h,'#FFFFFF',BLUE,14,2)
        self.line(x+1,y+40,x+w-1,y+40,BLUE,2)
        self.text(x+20,y+29,title,23,BLUE,True,maxw=w-40)
        self.lines(x+20,y+76,lines,size=20,gap=29,maxw=w-40)
    def header(self,title,subtitle,tag):
        self.rect(60,42,196,30,PALE['teal'],PALE['teal'],8,0)
        self.text(75,64,'MISSÃO COMETA',18,TEAL,True)
        self.text(1740,64,tag,19,MUTED,anchor='end')
        self.text(60,119,title,42,INK,True)
        self.text(60,157,subtitle,23,MUTED)
    def footer(self,s):
        self.line(60,1214,1740,1214,LINE,1.5)
        self.text(60,1248,s,18,MUTED)
        self.text(1740,1248,'BETA 1.6 · 30/09/2026',18,MUTED,anchor='end')
    def save(self,name):
        svg=OUT/(name+'.svg');pdf=OUT/(name+'.pdf');png=OUT/(name+'.png')
        renderPDF.drawToFile(self.d,str(pdf))
        with fitz.open(pdf) as doc:
            assert len(doc)==1
            svg.write_text(doc[0].get_svg_image(text_as_path=True),encoding='utf-8')
            ElementTree.parse(svg)
            pix=doc[0].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False)
            pix.set_dpi(300,300)
            pix.save(png)
            assert 'COMETA' in doc[0].get_text()
        print(f'{name}: SVG + PDF vetoriais; PNG 3600 × 2560')

def functional():
    f=Figure()
    f.header('Fluxo geral do jogo','Da preparação do conteúdo ao acompanhamento da aprendizagem.','FIGURA 1 · FLUXO FUNCIONAL')
    f.step(60,207,520,225,1,'Preparar a disciplina',[
        'Professor acessa sua conta e escolhe', 'a disciplina; cria, edita ou importa questões.',
        'Define temas, regras e duração dos turnos.', 'O banco fica salvo para outras turmas.'
    ],icon='book')
    f.step(640,207,520,225,2,'Criar e compartilhar a sala',[
        'A sala recebe uma cópia do banco.', 'O professor compartilha um único código',
        'de 8 caracteres para toda a turma.', 'Pode acompanhar e gerenciar cada arena.'
    ],BLUE,PALE['blue'],icon='screen')
    f.step(1220,207,520,225,3,'Entrar e organizar as arenas',[
        'Alunos entram com apelido e personagem.', 'Até 40 alunos: até 8 arenas de 5.',
        'No início, 3 rotas são sorteadas de', 'forma aleatória e equilibrada.'
    ],PURPLE,PALE['purple'],icon='person')
    f.arrow([(580,315),(640,315)])
    f.arrow([(1160,315),(1220,315)])
    f.rect(60,479,1680,439,'#FAFBFD',LINE,22)
    f.text(89,518,'CICLO DE UM TURNO',20,INK,True)
    f.text(1712,518,'Fila exclusiva em cada arena; arenas jogam em paralelo.',20,MUTED,anchor='end')
    f.arrow([(1480,432),(1480,458),(355,458),(355,546)],PURPLE)
    f.label(850,467,'Professor inicia uma ou todas as arenas',18,PURPLE)
    f.step(90,552,280,235,4,'Aguardar a vez',[
        'Fila e jogador ativo', 'indicados na tela.', 'Relógio por turno:', '30 a 300 segundos.'
    ],icon='person')
    f.step(420,552,310,235,5,'Mover o avatar',[
        'Lançar o dado ou', 'usar atalho pendente.', 'Arrastar ou confirmar', 'a casa correta.', 'Servidor valida o destino.'
    ],BLUE,PALE['blue'])
    f.icon('die',650,602,BLUE)
    f.arrow([(370,669),(420,669)])
    f.line(730,669,752,669,INK,2.6)
    f.rect(780,552,430,112,PALE['purple'],PURPLE,16)
    f.text(800,584,'6  Carta ou minijogo',23,INK,True,maxw=310)
    f.lines(800,617,['Puxar o deck e responder.', 'Questão ou minijogo do conteúdo.'],size=20,gap=29,maxw=330)
    f.icon('cards',1131,556,PURPLE)
    f.rect(780,681,430,106,PALE['gold'],GOLD,16)
    f.text(800,715,'6  Efeito ou retorno à base',23,INK,True,maxw=390)
    f.lines(800,749,['Impulso / meteoro: movimento extra.', 'Base: conferir condição de vitória.'],size=20,gap=28,maxw=389)
    f.arrow([(752,669),(752,608),(780,608)],PURPLE)
    f.arrow([(752,669),(752,733),(780,733)],GOLD)
    f.step(1260,552,450,235,7,'Aplicar e confirmar o resultado',[
        'Se carta: acerto / erro e explicação.', 'Avanço, recuo ou desvio conforme a casa.',
        'Acerto na estação: receber insígnia.', 'Confirmar o movimento real indicado.'
    ],icon='check')
    f.arrow([(1210,608),(1236,608),(1236,669),(1260,669)],PURPLE)
    f.arrow([(1210,733),(1236,733),(1236,669)],GOLD)
    f.arrow([(1370,787),(1370,862),(230,862),(230,787)],TEAL)
    f.label(794,868,'Sem chegada válida: próximo jogador da fila; nova rodada após todos jogarem.',20,TEAL)
    f.rect(60,962,1060,204,PALE['purple'],PURPLE,18)
    f.icon('badge',86,985,PURPLE)
    f.text(167,1006,'ESTAÇÕES E COLEÇÃO OBRIGATÓRIA',23,INK,True)
    f.lines(167,1042,[
        'Todas as rotas dão acesso às mesmas insígnias dos temas ativos.',
        'É preciso parar em uma das 3 casas da estação e acertar sua carta.',
        'Erro: recuar ao acesso, voltar por atalho no próximo turno e tentar de novo.',
        'Dado e bônus não ultrapassam estações com insígnia pendente.'
    ],size=21,gap=31,maxw=915)
    f.rect(1170,962,570,204,PALE['teal'],TEAL,18)
    f.icon('rocket',1196,985,TEAL)
    f.text(1278,1006,'CONCLUIR A ARENA',23,INK,True)
    f.lines(1278,1042,[
        'Vence a primeira chegada à base (casa 30)',
        'com todas as insígnias dos temas ativos.',
        'Limite / encerramento: relatório, sem',
        'vencedor se a condição não for atendida.'
    ],size=21,gap=31,maxw=435)
    f.arrow([(1530,787),(1530,962)],TEAL)
    f.label(1530,917,'Coleção completa + base',20,TEAL)
    f.footer('Professor acompanha arenas, modera o chat e exporta acertos e tentativas por tema em CSV.')
    f.save('missao-cometa-fluxo-geral')

def technological():
    f=Figure()
    f.header('Fluxo tecnológico da aplicação','Interface web, validação no servidor e persistência do estado compartilhado.','FIGURA 2 · ARQUITETURA TECNOLÓGICA')
    f.rect(60,222,430,535,'#FAFBFD',LINE,20)
    f.text(86,261,'NAVEGADORES',22,INK,True)
    f.text(86,293,'Next.js + React + TypeScript',21,MUTED)
    f.rect(85,322,380,162,PALE['blue'],BLUE,14)
    f.text(109,358,'Professor',26,INK,True)
    f.lines(109,393,['Conta e disciplinas persistentes.', 'Banco de questões, salas,', 'painel de arenas e relatório CSV.'],size=21,gap=31,maxw=329)
    f.rect(85,513,380,195,PALE['purple'],PURPLE,14)
    f.text(109,549,'Alunos',26,INK,True)
    f.lines(109,585,['Código da turma + sessão.', 'Tabuleiro, dado, avatar e deck.', 'Desafios, coleção e chat.', 'Estado recebido só da sua arena.'],size=21,gap=31,maxw=329)
    f.icon('person',389,527,PURPLE)
    f.rect(620,222,650,662,'#F4F8FC',BLUE,20)
    f.text(647,261,'VERCEL · NEXT.JS / NODE.JS',22,BLUE,True)
    f.text(647,293,'Funções da API na região gru1 (São Paulo)',21,MUTED)
    f.rect(647,322,596,162,'#FFFFFF',BLUE,14)
    f.text(672,358,'/api/teacher',25,BLUE,True)
    f.lines(672,393,['Cadastro, login e recuperação de conta.', 'Disciplinas, edição de questões e criação de salas.', 'Autorização: biblioteca e salas do próprio professor.'],size=21,gap=31,maxw=545)
    f.rect(647,513,596,195,'#FFFFFF',PURPLE,14)
    f.text(672,549,'/api/game',25,PURPLE,True)
    f.lines(672,585,['Entrada, estado, dado, movimento, carta e resposta.', 'Chat, moderação, turnos e gestão das arenas.', 'Zod + validação da origem e limites de requisição.', 'Sessão, arena, rodada, turno e destino validados.'],size=21,gap=31,maxw=545)
    f.arrow([(465,382),(647,382)],BLUE)
    f.label(553,368,'HTTPS / JSON',18,BLUE)
    f.arrow([(465,443),(529,443),(529,530),(647,530)],BLUE)
    f.label(561,512,'gestão da sala',18,BLUE)
    f.arrow([(465,587),(647,587)],PURPLE)
    f.label(553,574,'HTTPS / JSON',18,PURPLE)
    f.rect(647,758,596,104,PALE['teal'],TEAL,14)
    f.text(672,791,'Motor de jogo e serviços de persistência',24,INK,True)
    f.lines(672,824,['lib/engine.ts · lib/store.ts · lib/teacher-store.ts', 'Regras, estados, coleção e autorização no servidor.'],size=20,gap=27,maxw=545)
    # The teacher API also calls the account and persistence services directly.
    f.arrow([(1243,432),(1254,432),(1254,739),(1120,739),(1120,758)],BLUE,dash=[6,5])
    f.arrow([(870,708),(870,758)],PURPLE)
    f.label(873,742,'executar ação / consultar estado',18,PURPLE)
    f.rect(1360,222,380,662,'#F7FAFD',BLUE,20)
    f.text(1385,261,'NEON · POSTGRESQL',22,BLUE,True)
    f.text(1385,294,'Estado persistido em JSONB',20,MUTED)
    f.database(1385,322,330,154,'cometa_teachers',[
        'Contas, hashes e sessões.', 'Disciplinas e bancos salvos.', 'Revisões de edição do banco.'
    ])
    f.database(1385,499,330,183,'cometa_rooms',[
        'Sala e cópia das questões.', 'Até 8 arenas de 5 alunos.', 'Turnos, posições e insígnias.', 'Chat, progresso e expiração.'
    ])
    f.database(1385,705,330,153,'cometa_limits',[
        'Contagem de requisições.', 'Limites por ação / sessão.', 'Prazo de cada janela.'
    ])
    f.arrow([(1243,811),(1360,811)],BLUE,both=True)
    f.label(1303,791,'SQL / TLS',18,BLUE)
    f.arrow([(647,673),(555,673),(555,734),(490,734)],PURPLE)
    f.label(559,724,'estado filtrado',18,PURPLE)
    f.rect(60,796,430,184,PALE['blue'],BLUE,16)
    f.text(83,832,'Sessões e controle de acesso',23,INK,True,maxw=388)
    f.lines(83,868,[
        'Professor: cookie HttpOnly / SameSite;', 'Secure na publicação; senha com scrypt.',
        'Aluno: credencial da sala no navegador.', 'Gabarito revelado após a resposta.'
    ],size=20,gap=29,maxw=383)
    f.rect(620,913,1120,67,PALE['teal'],TEAL,12)
    f.text(642,940,'Sincronização: polling de 2 s; 8 s com a aba em segundo plano.',21,TEAL,True)
    f.text(642,967,'Consistência: transações e bloqueio da linha da sala (SELECT FOR UPDATE).',21,MUTED)
    f.rect(60,1028,1680,146,'#FAFBFD',LINE,16)
    f.text(85,1064,'CÓDIGO E PUBLICAÇÃO',20,INK,True)
    f.rect(85,1086,310,60,'#FFFFFF',LINE,10)
    f.text(240,1123,'GitHub · repositório',21,INK,True,'middle')
    f.arrow([(395,1116),(443,1116)])
    f.rect(443,1086,470,60,'#FFFFFF',LINE,10)
    f.text(678,1123,'CI · testes, TypeScript e build',21,INK,True,'middle')
    f.arrow([(913,1116),(961,1116)])
    f.rect(961,1086,355,60,PALE['blue'],BLUE,10)
    f.text(1138,1123,'Publicação na Vercel',21,BLUE,True,'middle')
    f.line(1350,1057,1350,1148,LINE,1.5)
    f.lines(1380,1082,['Somente desenvolvimento:', 'sem banco → arquivos .data/', '(modo local; bloqueado na Vercel).'],size=18,gap=29,maxw=334)
    f.footer('As regras e a correção ficam no servidor; o PostgreSQL é a fonte persistente do estado na publicação.')
    f.save('missao-cometa-fluxo-tecnologico')

if __name__=='__main__':
    functional()
    technological()
