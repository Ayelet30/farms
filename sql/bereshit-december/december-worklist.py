"""Create the local secretary workbook from one complete SELECT export. Standard library only."""
import csv
import json
import sys
from collections import defaultdict
from decimal import Decimal
from pathlib import Path
from xml.sax.saxutils import escape
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1] / 'local'
sim = '--simulation' in sys.argv
if sim:
    rows = json.loads((root/'bereshit-18-simulation.json').read_text(encoding='utf-8'))
else:
    with (root/'december-final.csv').open(encoding='utf-8-sig', newline='') as src:
        rows = list(csv.DictReader(src))
if not rows or any(int(r['report_rows']) != len(rows) or r['checked_at'] != rows[0]['checked_at']
                   or r['finding'] == 'STOP' or (not sim and r['release'] not in ('17','18')) for r in rows):
    raise SystemExit('Missing, incomplete or unverified results. Check release and row count.')
for row in rows:
    for field, value in row.items():
        if value in ('NULL', 'null'):
            row[field] = None
subtitle = ('הדמיה מקומית של גרסה 18 • אין לבצע פעולות כספיות לפיה • נדרש אימות בייצור' if sim else
            'דוח ייצור • גרסה ' + rows[0]['release'] + ' • נדרש אישור פרטני לכל פעולה')
labels = dict(BLOCKED='חישוב חסום', DUPLICATE_CHECK='חשש לכפל פיצוי', MANUAL_REFUND='בדיקת החזר ידני',
              APPROVE_OFFSET='קיזוז לאישור', VERIFY_BANK='אימות בנקאי', UNUSED_CREDIT='זיכוי לבירור',
              REVIEW_PLAN='שינוי בתצוגה', HOLD_OFFSET='קיזוז חסום', OPEN_BALANCE='יתרה פתוחה',
              UNCERTAIN_PAYMENT='תשלום לא ודאי', PAID_REVIEW='הסדרת חיוב ששולם', BALANCE_CHECK='בירור יתרה',
              NON_BILLABLE='ללא חיוב', FARM_CANCEL='ביטול חווה', INVOICE_GAP='התאמת חשבונית',
              UNLINKED_PAYMENT='תשלום ללא שיוך', ORPHAN_INVOICE='מסמך ללא תשלום')
states = dict(paid='שולם', succeeded='שולם', draft='טיוטה', failed='נכשל', partial='חלקי', open='פתוח')
def label(r):
    return ' • '.join(labels.get(k, k) for k in r['finding'].split('+'))
def number(r, k):
    v = r.get(k+'_ils')
    return Decimal(str(v)) if v not in ('', None, 'NULL','null') else None
def unique(seq):
    return ' | '.join(dict.fromkeys(x for x in seq if x))
def short(r, k):
    return (r.get(k) or '')[:8]
groups = defaultdict(list)
for r in rows:
    groups[(r['parent_uid'], r.get('charge_id'))].append(r)
families, details = [], []
for n, g in enumerate(groups.values(), 1):
    f = g[0]
    name = f['family'] or 'נדרש זיהוי'
    status = states.get(f['charge_state'], f['charge_state'] or 'אין חיוב יחיד')
    proposed = sum(number(r,'offset_for_approval') or 0 for r in g)
    if proposed and (status != 'טיוטה' or (number(f,'balance') or 0) <= 0):
        raise SystemExit('Offset without open December draft')
    if any(r['finding']=='UNCERTAIN_PAYMENT' for r in g):
        step = 'עצירה עד לאימות מול הסולק'
    elif any(r['finding']=='BLOCKED' for r in g):
        step = 'לברר את החסימה לפני כל פעולה'
    elif any(r['finding']=='VERIFY_BANK' for r in g):
        step = 'לאמת העברה מול הבנק לפני פיצוי'
    elif any(r['finding'].find('DUPLICATE_CHECK')>=0 for r in g):
        step = 'לבדוק פיצוי קודם מול המקור'
    elif len(g)>1:
        step = 'לעבור על כל הממצאים בגיליון הפעולות'
    else:
        step = f['action_he']
    families.append([n,name,status,number(f,'charge'),number(f,'balance'),number(f,'repriced'),
                     proposed or None,number(f,'preview_balance'),step,unique(map(label,g)),short(f,'charge_id')])
    for r in g:
        details.append([n,name,r['child_name'],r['source_day'],label(r),number(r,'amount'),
                        r['action_he'].replace('.. ','. '),number(r,'offset_for_approval'),number(r,'manual_review'),
                        number(r,'payment'),number(r,'invoiced'),short(r,'source_id')])

notes = [
 ['היקף',f"{rows[0]['december_charges']} חיובים של {rows[0]['december_families']} משפחות בדצמבר. "
           f"{len(rows)} ממצאים ב־{len(set(r['parent_uid'] for r in rows))} משפחות לבדיקה."],
 ['מועד הבדיקה',rows[0]['checked_at'][:19].replace('T',' ')+' • שעון ישראל'],
 ['מקור', 'נתוני בראשית נקראו בזמנים סמוכים. מצב ניסיונות סליקה, העברות מאומתות ומסמכים פרטיים חסר בהדמיה.'
  if sim else 'תוצאת שאילתת דצמבר. מספר ניסיונות פתוחים או לא ודאיים במערכת '+rows[0]['holds']+' • תשלומים בתהליך '+rows[0]['reservations']],
 ['סדר עבודה','לאתר משפחה בגיליון משפחות ולסנן את גיליון הפעולות לפי מספר השורה המשפחתית. לבדוק תחילה חסימות והעברות.'],
 ['סכום הממצא','שווי שורת מקור, יתרה או הפרש לפי סוג הממצא. בפער חשבוניות מוצג תשלום פחות מסמכים תקינים. אין לסכם את עמודת הממצאים.'],
 ['יתרות','היתרה הנוכחית כוללת זיכויים שכבר שויכו. התצוגה כוללת גם שינויים וקיזוזים מוצעים. תא ריק מציין שאין ערך מאומת.'],
 ['אישור קיזוז','רק בטיוטת דצמבר עם יתרה פתוחה, לאחר בדיקת כל שורות המשפחה ובאישור המזכירה. אין לאשר שינוי היסטורי.'],
 ['ללא יתרה','אם אין יתרה פתוחה לקיזוז, לבדוק החזר ידני לאחר אימות מקור, חשבוניות והיעדר פיצוי קודם. אין להעביר לינואר.'],
 ['הגנות','אין לפתוח מחדש חיוב ששולם. אין לבצע גבייה, הפקת מסמך או החזר על סמך הגיליון. שורות לאותה משפחה עשויות לחפוף.']]
sheets = [
 ('משפחות','משפחות לפי חיוב • סכומים בש״ח',['מס׳','משפחה','מצב','חיוב','יתרה','אחרי חישוב לפני קיזוז','קיזוז מוצע','יתרה בתצוגה','פעולה ראשונה','נושאים לבדיקה','מזהה מקוצר'],
  [8,25,15,13,13,17,14,15,46,44,15], families),
 ('פעולות','פירוט לבירור • אין לסכם את סכומי הממצאים',['מס׳','משפחה','ילד','תאריך מקור','נושא','סכום ממצא','פעולה נדרשת','קיזוז מוצע','בדיקה ידנית','תשלום','מסמכים תקינים','מקור מקוצר'],
  [8,24,23,16,30,14,60,14,14,14,15,15],details),
 ('הנחיות','אופן הקריאה והבקרה',['נושא','הנחיה'],[24,100],notes)]
main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
pack = 'http://schemas.openxmlformats.org/package/2006/relationships'
def cell(i,j,v,style):
    ref = chr(65+j)+str(i)
    if v is None:
        v = ''
    if isinstance(v,(int,Decimal)):
        return f'<c r="{ref}" s="{style}"><v>{v}</v></c>'
    return f'<c r="{ref}" s="{style}" t="inlineStr"><is><t>{escape(str(v))}</t></is></c>'
def worksheet(title,heads,widths,items):
    end = chr(64+len(heads))
    cols = ''.join(f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>' for i,w in enumerate(widths,1))
    xml = f'<worksheet xmlns="{main}"><sheetViews><sheetView workbookViewId="0" rightToLeft="1" showGridLines="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>{cols}</cols><sheetData>'
    for i,row in enumerate([['בראשית   /   דצמבר 2026   •   '+title],[subtitle],heads]+items,1):
        xml += f'<row r="{i}" ht="{[0,34,29,36][i] if i<4 else 60}" customHeight="1">'
        for j,v in enumerate(row):
            style = i if i<=3 else 4+int(i%2)+2*int(isinstance(v,Decimal))
            xml += cell(i,j,v,style)
        xml += '</row>'
    return xml+f'</sheetData><autoFilter ref="A3:{end}{len(items)+3}"/><mergeCells count="2"><mergeCell ref="A1:{end}1"/><mergeCell ref="A2:{end}2"/></mergeCells></worksheet>'
def styles():
    fonts = ''.join('<font>'+('<b/>' if i else '')+f'<sz val="{size}"/><color rgb="FF{color}"/><name val="Arial"/></font>' for i,(size,color) in enumerate([(11,'16324A'),(16,'FFFFFF'),(11,'8D3C0B'),(11,'FFFFFF')]))
    fills = ''.join(f'<fill><patternFill patternType="solid"><fgColor rgb="FF{color}"/><bgColor indexed="64"/></patternFill></fill>' for color in ['15344D','FFECCB','126B69','FFFFFF','EAF4F5'])
    formats = ''.join(f'<xf numFmtId="{4 if i>5 else 0}" fontId="{font}" fillId="{fill}" borderId="0" xfId="0" applyFill="1" applyFont="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" horizontal="right" wrapText="1"/></xf>' for i,(font,fill) in enumerate([(0,0),(1,2),(2,3),(3,4),(0,5),(0,6),(0,5),(0,6)]))
    return f'<styleSheet xmlns="{main}"><fonts count="4">{fonts}</fonts><fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>{fills}</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">{formats}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
out = root/('Bereshit-December-18-'+('simulation' if sim else 'review')+'.xlsx')
with ZipFile(out,'w',ZIP_DEFLATED) as z:
    files = [('workbook.xml','sheet.main'),('styles.xml','styles')]
    book,links = '',f'<Relationship Id="style" Type="{rel}/styles" Target="styles.xml"/>'
    for i,(name,*params) in enumerate(sheets,1):
        file = f'worksheets/sheet{i}.xml'
        z.writestr('xl/'+file,worksheet(*params))
        files.append((file,'worksheet'))
        book += f'<sheet name="{name}" sheetId="{i}" r:id="rId{i}"/>'
        links += f'<Relationship Id="rId{i}" Type="{rel}/worksheet" Target="{file}"/>'
    z.writestr('xl/workbook.xml',f'<workbook xmlns="{main}" xmlns:r="{rel}"><sheets>{book}</sheets></workbook>')
    z.writestr('xl/styles.xml',styles())
    z.writestr('xl/_rels/workbook.xml.rels',f'<Relationships xmlns="{pack}">{links}</Relationships>')
    z.writestr('_rels/.rels',f'<Relationships xmlns="{pack}"><Relationship Id="root" Type="{rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>')
    types = ''.join(f'<Override PartName="/xl/{file}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.{typ}+xml"/>' for file,typ in files)
    z.writestr('[Content_Types].xml',f'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>{types}</Types>')
print(out.name,len(families),len(details))
