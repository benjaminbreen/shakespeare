# Run node tests/rose-guide.mjs first. Uses the macOS typefaces supplied
# with the system. ReportLab embeds subsets for use in other PDF viewers.
from pathlib import Path
from html import escape
from math import pi, sin, cos
from csv import DictReader
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor as color
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph
from pypdf import PdfReader

base = Path(__file__).resolve().parent.parent
out = base / 'release' / 'The Rose - field guide.pdf'
with open(base / 'release' / 'Rose measurements.csv',encoding='utf-8-sig') as f:
    rows = list(DictReader(f))
def value(group, feature, model='All'):
    return float(next(r['Value'] for r in rows if r['Group']==group and r['Feature']==feature and r['Model']==model))

system = Path('/System/Library/Fonts/Supplemental')
for family, file, order in [('Body','Charter',[0,3,1,2]),('Display','Baskerville',[0,4,2,5]),('Sans','GillSans',[0,4,2,5])]:
    faces=[family+i for i in ('','Bold','Italic','BoldItalic')]
    for name,index in zip(faces,order):
        fonts.registerFont(TTFont(name,str(system/(file+'.ttc')),subfontIndex=index))
    fonts.registerFontFamily(family,*faces)

W,H=612,792
L=38
R=W-L
FULL=R-L
A,B=256,318
ink='#282B24'
red='#8C3224'
sage='#305149'
paper='#FCF6E8'
faint='#D0B994'
gold='#A57636'
soft='#564E40'
book=canvas.Canvas(str(out),pagesize=(W,H),pageCompression=1)
book.setTitle('The Rose on Bankside, 1593 | A field guide to the reconstruction')
book.setAuthor('Shakespeare in Trouble')
book.setSubject('The excavated playhouse, the reconstructed stage and a break in Philip Henslowe’s diary')
book.setCreator('Shakespeare in Trouble')
clegg='https://reconstructingtherose.tome.press/chapter/'
reed='https://ereed.org/collections/rosep/'
record='https://ereed.org/records/rosep-ridm'
london='https://www.londonmuseum.org.uk/collections/v/object-'
dulwich='https://henslowe-alleyn.org.uk/'
greg='https://uwaterloo.ca/theatre-production-archive/sites/default/files/uploads/documents/henslowes_diary_0.pdf'
def link(url,txt):
    return f'<link href="{escape(url)}" color="{red}"><u>{txt}</u></link>'
def ref(chapter,txt):
    return link(clegg+chapter+'/',txt)
def title(msg,x,y,size=30,face='Display',shade=ink,anchor='left',spacing=0):
    width=fonts.stringWidth(msg,face,size)+spacing*(len(msg)-1)
    if anchor=='center': x-=width/2
    if anchor=='right': x-=width
    assert x>24 and x+width<W-24, (msg,x,x+width)
    t=book.beginText(x,H-y)
    t.setFont(face,size)
    t.setFillColor(color(shade))
    t.setCharSpace(spacing)
    t.textOut(msg)
    t.setCharSpace(0)
    book.drawText(t)
def label(msg,x,y,shade=red,size=9.4,where='left'):
    title(msg.upper(),x,y,size,'SansBold',shade,where,1.25)
def para(s,x,y,w=FULL,size=12,lead=16,face='Body',shade=ink,limit=None):
    style=ParagraphStyle('a',fontName=face,fontSize=size,leading=lead,textColor=color(shade),splitLongWords=False,underlineOffset=-1.8,underlineWidth=.45)
    p=Paragraph(s,style)
    _,h=p.wrap(w,900)
    if limit and y+h>limit:print('CHECK',round(y+h-limit),s[:50])
    p.drawOn(book,x,H-y-h)
    return y+h
def caption(s,x,y,w=FULL,limit=None):
    return para(s,x,y,w,10.5,13,'Sans',soft,limit)
def rule(y,left=L,right=R,clr=faint,thickness=.6):
    book.setStrokeColor(color(clr))
    book.setLineWidth(thickness)
    book.line(left,H-y,right,H-y)
def plate(id,x,y,w,h):
    file=base / 'review' / ('guide-'+id+('.png' if id in ['map','dig'] else '.jpg'))
    img=ImageReader(str(file))
    a,b=img.getSize()
    k=max(w/a,h/b)
    book.saveState()
    path=book.beginPath()
    path.rect(x,H-y-h,w,h)
    book.clipPath(path,stroke=0)
    book.drawImage(str(file),x+(w-k*a)/2,H-y-h+(h-k*b)/2,k*a,k*b)
    book.restoreState()
    book.setLineWidth(.5)
    book.setStrokeColor(color(gold))
    book.rect(x,H-y-h,w,h,fill=0)
def flower(x,y,size):
    book.saveState()
    book.translate(x,H-y)
    book.scale(size/20,size/20)
    for angle in range(5):
        book.rotate(72)
        book.setFillColor(color(sage))
        book.setStrokeColor(color(paper))
        book.setLineWidth(.5)
        p=book.beginPath()
        p.moveTo(0,0)
        p.lineTo(-2,11)
        p.lineTo(-12,17)
        p.lineTo(-10,5)
        p.close()
        book.drawPath(p,fill=1)
    for angle in range(5):
        book.rotate(72)
        book.setFillColor(color(red))
        book.setStrokeColor(color(paper))
        p=book.beginPath()
        p.moveTo(0,-3)
        p.curveTo(-3,4,-16,12,-6,18)
        p.curveTo(-3,20,-2,19,0,18)
        p.curveTo(3,22,10,18,10,14)
        p.curveTo(10,10,4,4,0,-3)
        p.close()
        book.drawPath(p,fill=1)
        book.setStrokeColor(color('#D2A45B'))
        book.setLineWidth(.73)
        book.bezier(-3,10,-8,15,-3,18,0,15)
        book.bezier(0,15,4,17,6,14,3,10)
    book.setFillColor(color(paper))
    for n in range(5):
        book.rotate(72)
        book.circle(0,5.7,3.1,fill=1,stroke=0)
    book.setFillColor(color(gold))
    book.circle(0,0,4.7,fill=1,stroke=0)
    book.restoreState()
def begin(n,name,section=''):
    book.setFillColor(color(paper))
    book.rect(0,0,W,H,fill=1,stroke=0)
    book.bookmarkPage('p'+str(n))
    book.addOutlineEntry(name,'p'+str(n))
    if n>1:
        flower(L+8,32,8)
        label('The Rose   /   Bankside, 1593',L+26,35,ink,9.2)
        book.linkRect('Return to the guide','p1',(L,H-42,L+205,H-22),relative=0,thickness=0)
        label(section,R,35,red,9.2,'right')
        rule(49)
        title(name,L,94,34)
    rule(747)
    label('Shakespeare in Trouble',L,767,soft,8.6)
    title(str(n),W/2,768,13,'DisplayBold',red,'center')
    label('A field guide',R,767,soft,8.6,'right')
def records(y,words):
    rule(y)
    label('Sources',L,y+16,red,8.4)
    return para(words,L+63,y+6,FULL-63,10,12.3,'Sans',soft,741)
def heading(msg,x,y):
    title(msg,x,y,19,'DisplayBold',sage)
def visit(name,y,p):
    title(name,B,y,14,'Display',ink)
    title(f'{p:02}',R,y,11,'SansBold',red,'right')
    book.linkRect(name,'p'+str(p),(B,H-y-3,R,H-y+14),relative=0,thickness=0)
    if p!=6:rule(y+6,B,R)
def finish():
    book.showPage()

# Cover and reading route.
begin(1,'The Rose')
label('Southwark',L,41)
label('1593',R,41,red,10,'right')
flower(W/2,38,17)
rule(37,125,275)
rule(37,337,495)
title('The Rose',W/2,122,79,'Display',ink,'center')
title('A field guide to the Bankside playhouse',W/2,155,21,'DisplayItalic',sage,'center')
plate('october',L,177,FULL,333)
caption('<b>1.</b>  The yard in October. Traces of the two pillar bases survive. The painted sun overhead is an invention.',L,519)
rule(552)
heading('A house between seasons',L,581)
para('In Philip Henslowe’s diary, February gives way to December in the space of a line. The model imagines the Rose in the intervening autumn. Follow the route from the bridge to the stage, then turn back to February to join the crowd.',L,592,A,12,16,limit=706)
label('Inside this guide',B,578)
for idx,t in enumerate(['The approach','Reading the excavation','The width of the stage','The height of the house','A break in the diary']):
    visit(t,605+idx*24,idx+2)
caption('Views and diagrams come from the game. Select a chapter above or follow the underlined sources throughout.',L,720,limit=743)
finish()

# The island and its buildings.
begin(2,'The approach','Site and entrance')
para('Start on Maiden Lane. A timber bridge crosses the ditch at the playhouse door.',L,108,FULL,15.5,19,'DisplayItalic',sage,150)
plate('plot',L,161,FULL,254)
caption('<b>2.</b>  The Little Rose property from above. The small house at left has an L-shaped footprint. The bridge in the foreground leads to the southern entrance. The surrounding streets are illustrative.',L,423,FULL,454)
plate('lane',L,466,A,149)
caption('<b>3.</b>  The view from the lane. A worn patch of ground suggests an entrance in the southern bay. The door, bridge and railings show one possible arrangement.',L,625,A,694)
heading('Bread and drink',B,479)
para('The partnership deed of 10 January 1587 gave the grocer John Cholmley rights to sell provisions here. It calls the garden plot roughly 94 feet square. That figure describes the land around the theatre.',B,490,A,11.8,15.1,limit=587)
para('The same deed allows passage from the Thames through Rose Alley. Another clause lets either partner admit friends for free. Even on a busy day, some in the audience could have watched a play without spending a penny.',B,578,A,11.8,15.1,limit=690)
records(699,
  link(record+'90584488/','Dulwich College, Muniment 16')+' (10 January 1586/7), transcribed by REED. '+
  link(reed+'background-property/','MacLean, History of the Rose Property')+'. '+
  ref('4-5-2-main-entrance-to-the-playhouse','Clegg, §4.5.2, entrance')+' and '+ref('6-1-the-building','§6.1, house')+'.')
finish()

# Two captures of the same interactive plan.
begin(3,'Reading the excavation','Archaeology')
para('The 1592 rebuilding moved the stage about two metres north. The frame opened out on either side. The older southern bays stayed in place.',L,108,FULL,15,19,'DisplayItalic',sage,149)
for x,layer,heading_text in [(L,'dig','Surviving traces'),(B,'map','Completed model')]:
    label(heading_text,x,175)
    plate(layer,x,186,A,210)
caption('<b>4.</b>  On the left, red marks selected wall runs and bases. The eastern gaps show how little of this side could be checked. On the right, hatching marks the fifteen bays of the proposed building.',L,406,FULL,443)
heading('The western passage',L,474)
para('Two parallel brick walls stand 1.47 m apart. At their inner end, a stone surface bears signs of wear. In the reconstruction, a visitor climbs from the yard to the gallery here. The footings alone cannot settle the route.',L,485,A,11.9,15.5,limit=587)
heading('The ground underfoot',B,474)
para('The rebuilt yard contained ash, clinker, silt and cracked hazelnut shells. The builders used shells in the floor itself. The ground falls about 23 cm from the south side to the stage. The model spreads the fall across 11.68 m, a slope of about 1.13 degrees.',B,485,A,11.9,15.5,limit=587)
rule(596)
label('Checking the scale',L,618)
para('On the published diagram the 10 m bar spans about 107 pixels. One pixel represents roughly 9 cm. Tracing the completed wall lines gives 21.68 m east to west and 24.11 m north to south. The extra decimals let you repeat the calculation. Locations read from the drawing remain approximate.',L,628,FULL,11.5,14.9,limit=694)
records(699,
  ref('5-1-alterations-to-the-playhouse','MOLA plans in Roger Clegg, Reconstructing the Rose, §5.1, fig. 78')+'. '+
  ref('4-6-ingressus-or-entrance-into-the-lower-gallery','§4.6, west entrance')+' and '+ref('5-4-the-yard','§5.4, floor deposits')+'. '+
  link(reed+'background-playhouse/','Sally-Beth MacLean, History of the Playhouse')+'.')
finish()


# Compare two reconstructions without changing the pillar baseline.
begin(4,'The width of the stage','A measurement test')
para('The front edge is incomplete. Its two pillar bases give us a firmer measure. They stand 6.24 metres apart, centre to centre, on reused planks from a ship.',L,108,FULL,15,19,'DisplayItalic',sage,152)
plate('overhead',L,159,FULL,222)
caption('<b>5.</b>  From the upper gallery, the sides of the 5.61 m deep stage taper towards the audience. The model keeps the pillars fixed while the front corners move.',L,390,FULL,426)
label('Dimensions in the model',L,452)
for j,v in enumerate(['Scaled plan','Wider front']):
    title(v,430+j*141,452,11,'SansBold',sage,'right')
for i,(g,f,caption_text,unit,precision) in enumerate([
 ('Stage','Front length','Front edge','m',2),
 ('Stage','Plan area','Stage area','m²',2),
 ('Yard','Plan area','Yard to inner wall line','m²',2)
]):
    y=478+i*24
    rule(y-16)
    title(caption_text,L,y,12,'Body')
    for j,m in enumerate(['Scaled front','Wide front test']):
        title(f'{value(g,f,m):.{precision}f} {unit}',430+j*141,y,12,'SansBold',ink,'right')
rule(535)
heading('Two ways to read the front',L,565)
para('The endpoints of the front on the drawing are 81 pixels apart horizontally and four vertically. At 10.7 pixels per metre, the diagonal measures 7.58 m. Taking the published 8.4 m estimate as the front edge adds about 41 cm at each end.',L,576,A,11.6,15.3,limit=689)
heading('A second check',B,565)
para('Clegg gives a stage area of 47.6 m². MacLean quotes an estimate of 50.5 m². Widening the front alone cannot recover the larger area. Both versions also exceed the published yard estimate of about 163 m².',B,576,A,11.6,15.3,limit=689)
records(699,ref('5-8-the-stage','Clegg, §5.8, stage')+' and '+ref('5-8-4-stage-pillars','§5.8.4, pillars')+'. '+link(reed+'background-playhouse/','MacLean, History of the Playhouse')+'. In the game, open Plan to change the front or Sources to download the measurement table.')
finish()

# Projection and baluster. The radius profile is the same as the game
# mesh in src/rose/galleries.js. Only the measured limits come from the find.
def turning(x,y,scale=.42):
    profile=[(0,14),(24,14),(24,25),(51,24),(63,30),(84,28),(106,17),(198,14),(284,29),(303,30),(326,21),(365,16),(380,24),(416,24),(416,14),(435,14)]
    book.saveState()
    book.translate(x,H-y)
    book.scale(scale,scale)
    p=book.beginPath()
    p.moveTo(0,-14)
    for a,b in profile:p.lineTo(a,b)
    for a,b in reversed(profile):p.lineTo(a,-b)
    p.close()
    book.setFillColor(color('#BD7736'))
    book.setStrokeColor(color('#60391C'))
    book.setLineWidth(1.8)
    book.drawPath(p,fill=1,stroke=1)
    for a,b in profile[1:-1]:
        book.line(a,-b,a,b)
    for j in range(3):
        book.setStrokeColor(color('#FFD995' if j==0 else '#7F481F'))
        for (a,b),(c,d) in zip(profile,profile[1:]):
            k=(.44,-.43,-.73)[j]
            book.line(a,k*b,c,k*d)
    book.restoreState()
begin(5,'The height of the house','Gallery and roof')
para('A damaged oak baluster survived in the rubble. We can measure it to the millimetre. The height of the building remains open to debate.',L,108,FULL,15.4,19,'DisplayItalic',sage,149)
for x,id,cap in [(L,'tier2','Two tiers, frame at 8.35 m'),(B,'tier3','Three tiers, frame at 11.09 m')]:
    plate(id,x,160,A,157)
    caption('<b>'+cap+'</b>',x,325,A)
caption('<b>6.</b>  The view from the same point on stage. Each height ends at the top of the gallery wall, below the roof.',L,347,FULL,380)
heading('A later contract',L,395)
para('The 1600 building contract for the Fortune specifies storeys of 12, 11 and 9 feet. The model borrows these heights. The stage and lowest gallery share a floor 1.34 m above the yard by the stage. That choice draws on an estimate of space under the boards.',L,406,A,11.5,14.8,limit=524)
heading('A line left by rain',B,395)
para('A shallow groove runs along the stage front about 1.2 m beyond the edge. Water falling from a projecting roof could have made it. The model gives this roof wooden shingles and the galleries straw thatch. One oak fragment may be a shingle.',B,406,A,11.5,14.8,limit=524)
rule(531)
label('A gallery rail',L,556)
turning(L+3,597,.515)
caption('<b>7.</b>  A model baluster, 435 mm long. The two narrow ends fit into the rails. The curves between them are conjectural.',L,624,A,689)
para('Henslowe paid for four dozen turned balusters. The surviving piece measures 60 mm across at its widest point and 28 mm at the tenon. Look for twelve in each of four second-level bays by the stage. Their placement tests one possible use of the order.',B,549,A,11.8,15.4,limit=689)
records(696,
 link(dulwich+'documents/259/Transcript_muns1-22-01r.pdf#page=2','Fortune contract, Muniment 22')+' · '+
 ref('5-8-1-trap-door','Clegg, §5.8.1, clearance')+' · '+ref('5-8-5-roof-or-cover-over-the-stage','§5.8.5, roof')+' · '+
 link(london+'119526/rose-theatre-baluster/','London Museum, oak baluster')+' and '+link(london+'119523/rose-theatre-shingle/','probable shingle')+' · '+link(greg+'#page=64','Greg, Henslowe’s Diary, I, pp. 7-10')+'.')
finish()

# The performance and the interruption.
begin(6,'A break in the diary','The playing year')
para('On 1 February 1593, Philip Henslowe entered 35 shillings for <i>The Jew of Malta.</i> The very next company heading takes us to the end of December.',L,108,FULL,15,19,'DisplayItalic',sage,151)
plate('players',L,163,FULL,241)
caption('<b>8.</b>  Looking south between the pillars on a performance day. Lord Strange’s Men played here. The gestures, costumes, audience and positions on stage are imagined.',L,413,FULL,450)
for y,when,words in [
 (461,'28 January','As plague spread, the Privy Council ordered London to stop public gatherings at plays. Its register notes letters to Surrey and Middlesex. The last winter receipt at the Rose comes four days later.'),
 (538,'October','The long gap in recorded performances makes a quiet yard plausible. We cannot tell who entered privately. Henslowe’s accounts do not establish Shakespeare’s presence here.'),
 (614,'27 December','The new heading names Sussex’s Men. The first receipt, for <i>God Speed the Plough</i>, is £3 1s. Henslowe gives us neither the size of the crowd nor the company’s profit.'),
]:
    rule(y)
    title(when,L,y+22,15.5,'DisplayBold',sage)
    para(words,L+114,y+9,FULL-114,11.8,15,limit=y+74)
records(692,
 link(record+'92826968/','Privy Council, PC 2/20, pp. 211-12')+' · '+link(greg+'#page=72','Henslowe’s Diary, MS VII, f. 8v, Greg, I, p. 16')+' · '+link(reed+'background-playhouse/','REED, playing seasons')+'. Dates use English days and months with the year beginning on 1 January. The December date follows the heading in the diary.')
finish()

book.save()
pdf=PdfReader(out)
assert len(pdf.pages)==6
for n,page in enumerate(pdf.pages,1):
    body=page.extract_text()
    assert len(body)>300 and '\ufffd' not in body
    links=[r.get_object() for r in page['/Annots']]
    urls=[r['/A']['/URI'] for r in links if '/A' in r]
    assert all(u.startswith('https://') for u in urls)
    assert len(urls)>=2 or n==1
    print(n,len(body),'characters,',len(urls),'external links')
print('Saved',out)
