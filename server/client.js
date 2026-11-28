import { assert } from './errors.js';
import { citationMatches } from './functions/askEvidence/entry.js';
import { validateInvestigationEvent } from './validation.js';

const requestClients = new WeakMap();

export function createClientFromRequest(request) {
  const client = requestClients.get(request);
  assert(client, 401, 'Authenticated local function context required');
  return client;
}

export function bindRequest(request, client) {
  requestClients.set(request, client);
}

export function createLocalClient({ store, user, integrations, invoke }) {
  const validateEvent = (event) => {
    validateInvestigationEvent(event);
    const workspace = store.get('Workspace', event.workspace_id);
    assert(workspace, 422, 'Event workspace not found');
    assert(event.entity_ids.every((id) => (workspace.entity_ids || []).includes(id) && store.get('Entity', id)), 422, 'Event entities must exist in the workspace');
    const document = store.get('Document', event.document_id);
    assert(document && (workspace.document_ids || []).includes(event.document_id) && document.status === 'processed', 422, 'Event document must be processed and in the workspace');
    assert(Number.isInteger(event.page) && event.page >= 0, 422, 'Invalid event source page');
    const pages = document.pages || [];
    assert(pages.length ? event.page >= 1 && event.page <= pages.length : event.page === 0, 422, 'Invalid event source page');
    const source = pages.length ? pages[event.page - 1] : document.raw_text || '';
    assert(typeof event.quote === 'string' && citationMatches(source, event.quote), 422, 'Event quote must match the selected source');
  };
  const entities = Object.fromEntries(Object.keys(store.schemas).map((name) => {
    const check = (write = false) => {
      assert(user, 401, 'Authentication required');
      if (name === 'User' && write) assert(user.role === 'admin', 403, 'Administrator required');
      if (name === 'Investigation' && write) assert(false, 403, 'Investigations are managed through the blackboard API');
    };
    const list = (filter, sort, limit, skip) => {
      check();
      if (name === 'User' && user.role !== 'admin') filter = { $and: [filter || {}, { id: user.id }] };
      return store.list(name, filter, sort, limit, skip);
    };
    const update = (id, data) => {
      check(true);
      if (name === 'User') {
        assert(!Object.keys(data.$set || data).some((field) => !['full_name'].includes(field)), 403, 'User credentials and roles can only be managed through auth');
      }
      if (name === 'InvestigationEvent') {
        const current = store.get(name, id);
        assert(current, 404, 'Event not found');
        validateEvent({ ...current, ...(data.$set || data) });
      }
      return store.update(name, id, data);
    };
    const get = (id) => {
      check();
      assert(name !== 'User' || user.role === 'admin' || id === user.id, 403, 'Access denied');
      return store.get(name, id);
    };
    const create = (data) => {
      check(true);
      assert(name !== 'User', 403, 'Use auth/register to create users');
      if (name === 'InvestigationEvent') validateEvent(data);
      return store.create(name, data, user);
    };
    const remove = (id) => {
      check(true);
      assert(name !== 'User', 403, 'Users cannot be deleted through entity CRUD');
      return store.delete(name, id);
    };
    const batch = (items, operation) => {
      check(true);
      assert(Array.isArray(items) && items.length <= 1000, 400, 'Batch must contain at most 1000 records');
      return store.transaction(() => items.map(operation));
    };
    return [name, {
      list: async (sort, limit, skip) => list({}, sort, limit, skip),
      filter: async (filter, sort, limit, skip) => list(filter, sort, limit, skip),
      get: async (id) => get(id),
      create: async (data) => create(data),
      update: async (id, data) => update(id, data),
      delete: async (id) => remove(id),
      bulkCreate: async (data) => batch(data, create),
      bulkUpdate: async (data) => batch(data, (patch) => update(patch.id, patch.data || Object.fromEntries(Object.entries(patch).filter(([key]) => key !== 'id')))),
      updateMany: async (filter, patch) => batch(list(filter), (row) => update(row.id, patch)),
      deleteMany: async (filter) => batch(list(filter), (row) => remove(row.id))
    }];
  }));
  const client = { entities, integrations: { Core: integrations }, auth: { me: async () => user }, functions: { invoke } };
  client.asServiceRole = {
    ...client,
    searchDocuments: async (query, limit) => store.searchDocuments(query, limit),
    countRecords: async (name, filters) => store.countRecords(name, filters),
    transaction: (operation) => store.transaction(() => {
      assert(typeof operation === 'function', 400, 'Transaction operation required');
      const result = operation({
        list: (name, filter = {}, sort = '-created_date', limit = 10000, skip = 0) => store.list(name, filter, sort, limit, skip),
        get: (name, id) => store.get(name, id),
        create: (name, data) => store.create(name, data, user),
        update: (name, id, data) => store.update(name, id, data),
        delete: (name, id) => store.delete(name, id),
        restore: (name, record) => store.restore(name, record)
      });
      assert(!result || typeof result.then !== 'function', 500, 'Database transactions must be synchronous');
      return result;
    }),
    entities: {
      ...entities,
      User: {
        ...entities.User,
        list: async (sort, limit, skip) => store.list('User', {}, sort, limit, skip),
        filter: async (filter, sort, limit, skip) => store.list('User', filter, sort, limit, skip),
        get: async (id) => store.get('User', id)
      }
    }
  };
  return client;
}
