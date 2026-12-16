"""Generates the ERD sources from backend/prisma/schema.prisma, so every table and column is the real one.
Run from docs/design: python gen_erd.py ../../backend/prisma/schema.prisma ."""
import re, sys
src = open(sys.argv[1], encoding='utf-8').read()
out = sys.argv[2]
enums = set(re.findall(r'^enum (\w+)', src, re.M))
models = {m: b for m, b in re.findall(r'^model (\w+) \{\n(.*?)^\}', src, re.M | re.S)}
TYPES = {'String': 'string', 'Int': 'int', 'BigInt': 'bigint', 'Boolean': 'boolean', 'DateTime': 'datetime', 'Decimal': 'decimal', 'Json': 'json'}
cols, rels = {}, []
for m, body in models.items():
    fks = {}
    pk = set(x.strip() for x in (re.search(r'@@id\(\[(.*?)\]', body) or [0, ''])[1].split(',')) - {''}
    for line in body.split('\n'):
        line = re.sub(r'//.*', '', line).strip()
        f = re.match(r'(\w+)\s+(\w+)(\[\])?(\?)?(.*)', line)
        if not f or line.startswith('@@'): continue
        name, typ, arr, opt, rest = f.groups()
        if typ in models:
            r = re.search(r'fields: \[(\w+)\]', rest)
            if r: fks[r[1]] = (typ, name)
            continue
        key = [k for k, on in (('PK', '@id' in rest or name in pk), ('UK', '@unique' in rest)) if on]
        t = 'uuid' if '@db.Uuid' in rest else ('enum' if typ in enums else TYPES[typ])
        cols.setdefault(m, []).append([t + ('[]' if arr else ''), name, key, bool(opt)])
    for c in cols[m]:
        if c[1] in fks:
            c[2].insert(1 if 'PK' in c[2] else 0, 'FK')
            one = 'UK' in c[2] or c[2] == ['PK', 'FK'] and len(pk) == 0
            rels.append((fks[c[1]][0], m, 'o|' if c[3] else '||', 'o|' if one else 'o{', fks[c[1]][1], c[1]))
VERB = {'userId': 'has', 'ownerId': 'owns', 'mechanicId': 'has', 'reporterId': 'files', 'adminId': 'decides', 'customerId': 'creates', 'assignedMechanicId': 'assigned to',
        'vehicleId': 'for', 'serviceTypeId': 'typed by', 'requestId': 'has', 'senderId': 'sends', 'createdById': 'orders', 'partId': 'in', 'vendorId': 'publishes'}
VERB2 = {('RequestOffer', 'mechanicId'): 'receives', ('Review', 'mechanicId'): 'rated in', ('Review', 'customerId'): 'writes', ('PartCompatibility', 'partId'): 'fits',
         ('MechanicDocument', 'mechanicId'): 'uploads', ('PartOrderRequest', 'partId'): 'ordered in', ('Listing', 'partId'): 'sold as', ('MechanicExpertise', 'serviceTypeId'): 'offered as'}
FIG = {  # figure: (tables drawn in full, tables shown as a reference, layout direction)
    '02a_erd_accounts': (['User', 'Vehicle', 'Consent', 'DeviceToken', 'RefreshToken'], [], 'TB'),
    '02b_erd_verification': (['MechanicProfile', 'MechanicDocument', 'VerificationReview', 'MechanicExpertise', 'ServiceType'], ['User'], 'LR'),
    '02c_erd_requests': (['ServiceRequest', 'RequestOffer'], ['User', 'Vehicle', 'ServiceType'], 'LR'),
    '02d_erd_tracking_reviews': (['StatusHistory', 'RequestPhoto', 'ChatMessage', 'Review'], ['User', 'ServiceRequest'], 'TB'),
    '02e_erd_parts_vendors': (['Vendor', 'Listing', 'Part', 'PartCompatibility', 'PartOrderRequest'], ['User', 'ServiceRequest'], 'TB'),
    '02f_erd_reports_audit': (['Report', 'AuditLog'], ['User'], 'TB'),
}
assert sorted(sum((f[0] for f in FIG.values()), [])) == sorted(models), 'every model must be in exactly one figure'
n = 0
for name, (own, ext, d) in FIG.items():
    L = ['erDiagram', f'  direction {d}']
    for a, b, l, r, _, fk in rels:
        if b in own and a in own + ext:
            L.append(f'  {a} {l}--{r} {b} : "{VERB2.get((b, fk), VERB[fk])}"'); n += 1
    if 'AuditLog' in own:
        L.append('  User o|..o{ AuditLog : "acts (no FK)"')  # actorId is kept without a foreign key, so the log outlives accounts
    if name.startswith('02e'):  # order that keeps lines clear of the boxes
        L[2:] = sorted(L[2:], key=lambda x: ['Vendor ', 'Part ', 'User ', 'ServiceRequest '].index(x.split()[0] + ' '))
    for m in own:
        L.append(f'  {m} {{')
        L += [f'    {t} {c}' + (' ' + ', '.join(k) if k else '') + (' "null"' if o else '') for t, c, k, o in cols[m]]
        L.append('  }')
    for m in ext:
        L += [f'  {m} {{', f'    uuid id PK "see other figure"', '  }']
    open(f'{out}/{name}.mmd', 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')
print(len(models), 'tables,', len(rels), 'foreign keys,', n, 'drawn')
