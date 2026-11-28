import { createClientFromRequest } from '../../client.js';
import { assert } from '../../errors.js';

const normalize = (s) => (s || '').toString().trim().toLowerCase().replace(/\s+/g, ' ');

const ROW_SCHEMA = {
  type: 'object',
  properties: {
    rows: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: true
      }
    }
  },
  required: ['rows']
};

const NAME_KEYS = ['name', 'الاسم', 'اسم', 'full_name', 'title', 'العنوان'];
const TYPE_KEYS = ['type', 'النوع', 'نوع', 'category', 'الفئة'];
const SOURCE_KEYS = ['source', 'المصدر', 'from', 'من'];
const TARGET_KEYS = ['target', 'الهدف', 'to', 'إلى'];
const REL_KEYS = ['relationship', 'العلاقة', 'relation', 'rel'];

export default async function(req) {
  let localClient;
  let doc;
  try {
    localClient = createClientFromRequest(req);

    const body = await req.json();
    const { file_url, title, document_type } = body;
    if (!file_url) return Response.json({ error: 'file_url مطلوب' }, { status: 400 });

    doc = await localClient.entities.Document.create({
      title: title || 'استيراد CSV',
      document_type: document_type || 'other',
      file_url,
      status: 'processing'
    });

    const extraction = await localClient.asServiceRole.integrations.Core.ExtractDataFromUploadedFile({
      file_url,
      json_schema: ROW_SCHEMA
    });

    const output = extraction && extraction.output;
    const rows = Array.isArray(output) ? output : (output && Array.isArray(output.rows) ? output.rows : []);
    if (!rows.length) {
      assert(false, 422, 'لا توجد صفوف صالحة في الملف');
    }

    const keys = Object.keys(rows[0] || {});
    const findKey = (candidates) => keys.find((k) => candidates.includes(normalize(k)));
    const typeKey = findKey(TYPE_KEYS);
    const sourceKey = findKey(SOURCE_KEYS);
    const targetKey = findKey(TARGET_KEYS);
    const relKey = findKey(REL_KEYS);
    const nameKey = findKey(NAME_KEYS) || (sourceKey && targetKey ? null : keys[0]);

    const result = localClient.asServiceRole.transaction((db) => {
      const existing = db.list('Entity', {}, '-created_date', 10000);
      assert(existing.length < 10000, 409, 'CSV import cannot safely resolve 10000 or more existing entities');
      const byName = new Map();
      const register = (entity) => {
        for (const value of [entity.name, ...(entity.aliases || [])]) {
          const key = normalize(value);
          if (!key) continue;
          if (!byName.has(key)) byName.set(key, new Map());
          byName.get(key).set(entity.id, entity);
        }
      };
      existing.forEach(register);
      const resolved = new Map();
      let entityCount = 0, connectionCount = 0, unresolvedConnections = 0, preservedAttributes = 0;

      for (const row of rows) {
        const name = nameKey ? String(row[nameKey] ?? '').trim() : '';
        if (!name) continue;
        const type = typeKey ? String(row[typeKey] || 'other').trim() : 'other';
        const key = `${type}\u0000${normalize(name)}`;
        const attributes = Object.create(null);
        for (const column of keys) {
          if ([nameKey, typeKey, sourceKey, targetKey, relKey].includes(column)) continue;
          if (row[column] != null && row[column] !== '') attributes[column] = row[column];
        }
        let match = resolved.get(key);
        if (!match) {
          const matches = [...(byName.get(normalize(name))?.values() || [])].filter((entity) => entity.type === type);
          assert(matches.length <= 1, 409, `CSV name "${name}" matches multiple ${type} entities; review duplicates first`);
          match = matches[0];
        }
        let entity;
        if (match) {
          const attrs = { ...(match.attributes || {}) };
          for (const [field, value] of Object.entries(attributes)) {
            if (Object.hasOwn(attrs, field) && attrs[field] !== value) preservedAttributes++;
            else attrs[field] = value;
          }
          const documentIds = new Set(match.document_ids || []);
          const alreadySeen = documentIds.has(doc.id);
          documentIds.add(doc.id);
          entity = db.update('Entity', match.id, {
            attributes: attrs, document_ids: [...documentIds],
            mention_count: (match.mention_count ?? 1) + (alreadySeen ? 0 : 1)
          });
        } else {
          entity = db.create('Entity', { name, type, attributes, mention_count: 1, risk_score: 0, document_ids: [doc.id] });
        }
        register(entity);
        resolved.set(key, entity);
        entityCount++;
      }

      if (sourceKey && targetKey) {
        for (const row of rows) {
          const srcName = row[sourceKey];
          const tgtName = row[targetKey];
          if (!srcName && !tgtName) continue;
          if (!srcName || !tgtName) { unresolvedConnections++; continue; }
          const sourceMatches = [...(byName.get(normalize(srcName))?.values() || [])];
          const targetMatches = [...(byName.get(normalize(tgtName))?.values() || [])];
          assert(sourceMatches.length <= 1 && targetMatches.length <= 1, 409, `CSV relationship has an ambiguous endpoint: "${srcName}" or "${tgtName}"`);
          const [src] = sourceMatches;
          const [tgt] = targetMatches;
          if (!src || !tgt || src.id === tgt.id) { unresolvedConnections++; continue; }
          db.create('Connection', {
            source_entity_id: src.id, target_entity_id: tgt.id,
            source_entity_name: src.name, target_entity_name: tgt.name,
            relationship_type: (relKey ? row[relKey] : '') || 'مرتبط بـ',
            document_id: doc.id, evidence: '', strength: 1
          });
          connectionCount++;
        }
      }
      db.update('Document', doc.id, { status: 'processed', entity_count: entityCount, connection_count: connectionCount });
      return { entityCount, connectionCount, unresolvedConnections, preservedAttributes };
    });

    return Response.json({
      status: 'processed',
      entity_count: result.entityCount,
      connection_count: result.connectionCount,
      unresolved_connection_count: result.unresolvedConnections,
      preserved_attribute_count: result.preservedAttributes,
      document_id: doc.id,
      columns: keys
    });
  } catch (error) {
    if (doc) await localClient.entities.Document.update(doc.id, { status: 'failed', error_message: error.message });
    return Response.json({ error: error.message, code: error.code }, { status: error.status || 500 });
  }
}