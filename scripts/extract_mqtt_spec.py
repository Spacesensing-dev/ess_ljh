"""Extract topic tables and original examples from a saved word/document.xml."""
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
root = ET.parse(sys.argv[1]).getroot()
def text(node):
    return ''.join(t.text or '' for t in node.findall('.//w:t', ns))
items = []
current = None
for node in root.find('w:body', ns):
    value = text(node).strip()
    if node.tag.endswith('}p') and value.startswith('MQTT Topic :'):
        topic = value.split(':', 1)[1].strip()
        if '{DIRECTION}' in topic:
            continue
        current = {'topic': topic, 'fields': [], 'sample': None}
        items.append(current)
    elif current is not None and node.tag.endswith('}tbl'):
        for cell in node.findall('.//w:tc', ns):
            candidate = text(cell).strip()
            if candidate.startswith('{') and current['sample'] is None:
                try:
                    current['sample'] = json.loads(candidate)
                except json.JSONDecodeError:
                    pass
        for row in node.findall('.//w:tr', ns)[1:]:
            cells = [text(c).strip() for c in row.findall('w:tc', ns)]
            if len(cells) >= 4 and cells[1] and cells[1][0].islower() and '_' in cells[1] or (len(cells) >= 4 and cells[1] in ['soc','soh','freq','state','grade','msg','available','registered','device','date','result','csv']):
                current['fields'].append({'key': cells[1], 'label': cells[2], 'rule': cells[3]})
    elif current is not None and value.startswith('{'):
        try:
            sample = json.loads(value)
            if current['sample'] is None:
                current['sample'] = sample
        except json.JSONDecodeError:
            pass
for item in items:
    assert item['sample'] is not None, item['topic']
    item['fields'] = list({f['key']: f for f in item['fields'] if f['key'] in item['sample']}.values())
Path(sys.argv[2]).parent.mkdir(parents=True, exist_ok=True)
Path(sys.argv[2]).write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding='utf-8')
print([(i['topic'], len(i['fields']), len(i['sample'])) for i in items])
