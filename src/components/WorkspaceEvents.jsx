import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { localClient } from '@/api/localClient';
import { matchesWorkspaceFocus } from '@/lib/workspaceFocus';

const types = { meeting: 'لقاء', movement: 'تحرك', transaction: 'معاملة', other: 'حدث آخر' };

export default function WorkspaceEvents({ workspace, entities, documents, focusId }) {
  const [events, setEvents] = useState([]);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('other');
  const [date, setDate] = useState('');
  const [entityIds, setEntityIds] = useState([]);
  const [documentId, setDocumentId] = useState('');
  const [page, setPage] = useState('1');
  const [quote, setQuote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const selectedDocument = documents.find((document) => document.id === documentId);
  const visibleEvents = events.filter((event) => matchesWorkspaceFocus(focusId, event.entity_ids));

  useEffect(() => {
    let active = true;
    localClient.entities.InvestigationEvent.filter({ workspace_id: workspace.id }, '-occurred_on', 10000)
      .then((rows) => { if (active) setEvents(rows); })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'تعذّر تحميل الأحداث'); });
    return () => { active = false; };
  }, [workspace.id]);

  const create = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const created = await localClient.entities.InvestigationEvent.create({
        workspace_id: workspace.id, title: title.trim(), event_type: type,
        occurred_on: date, entity_ids: entityIds, document_id: documentId,
        page: selectedDocument?.pages?.length ? Number(page) : 0, quote: quote.trim()
      });
      setEvents((current) => [...current, created].sort((a, b) => b.occurred_on.localeCompare(a.occurred_on)));
      setTitle('');
      setQuote('');
      setEntityIds([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر حفظ الحدث');
    } finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (!window.confirm('حذف الحدث المسجل؟')) return;
    setBusy(true);
    setError('');
    try {
      await localClient.entities.InvestigationEvent.delete(id);
      setEvents((current) => current.filter((event) => event.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر حذف الحدث');
    } finally { setBusy(false); }
  };

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div>
        <h3 className="font-heading font-semibold">الأحداث المسجلة بمصدر</h3>
        <p className="mt-1 text-xs text-muted-foreground">سجل تاريخ الحدث كما يقدّره المحلل، وليس تاريخ إدخال المستند. مطابقة الاقتباس لا تثبت الحدث أو تاريخه؛ راجع المصدر والسياق.</p>
      </div>
      <form onSubmit={create} className="space-y-3">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="text-sm">وصف الحدث
            <input required maxLength={300} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full rounded-md border border-input bg-background p-2" />
          </label>
          <label className="text-sm">النوع
            <select value={type} onChange={(event) => setType(event.target.value)} className="mt-1 w-full rounded-md border border-input bg-background p-2">
              {Object.entries(types).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label className="text-sm">تاريخ الحدث
            <input required type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-1 w-full rounded-md border border-input bg-background p-2" />
          </label>
        </div>
        <fieldset className="max-h-36 overflow-auto rounded-md border border-border p-3">
          <legend className="text-sm">الكيانات المشاركة (١–١٠)</legend>
          {entities.map((entity) => <label key={entity.id} className="me-4 inline-flex items-center gap-1 text-sm">
            <input type="checkbox" checked={entityIds.includes(entity.id)} onChange={() => setEntityIds((current) => current.includes(entity.id) ? current.filter((id) => id !== entity.id) : [...current, entity.id])} /> {entity.name}
          </label>)}
        </fieldset>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm">المستند المعالج
            <select required value={documentId} onChange={(event) => { setDocumentId(event.target.value); setPage('1'); }} className="mt-1 w-full rounded-md border border-input bg-background p-2">
              <option value="">اختر مستنداً</option>
              {documents.filter((document) => document.status === 'processed').map((document) => <option key={document.id} value={document.id}>{document.title}</option>)}
            </select>
          </label>
          {selectedDocument?.pages?.length > 0 && <label className="text-sm">رقم الصفحة
            <input required type="number" min="1" max={selectedDocument.pages.length} value={page} onChange={(event) => setPage(event.target.value)} className="mt-1 w-full rounded-md border border-input bg-background p-2" />
          </label>}
        </div>
        <label className="block text-sm">اقتباس من المصدر
          <textarea required minLength={5} maxLength={1000} value={quote} onChange={(event) => setQuote(event.target.value)} rows={2} className="mt-1 w-full rounded-md border border-input bg-background p-2" />
        </label>
        <button disabled={busy || !title.trim() || !date || !documentId || entityIds.length < 1 || entityIds.length > 10 || !quote.trim()} className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50">حفظ الحدث</button>
      </form>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="space-y-2">
        {visibleEvents.map((event) => {
          const document = documents.find((item) => item.id === event.document_id);
          return <article key={event.id} className="space-y-1 rounded-md border border-border p-3">
            <div className="flex flex-wrap justify-between gap-2">
              <div><span className="font-medium">{event.title}</span> <span className="text-xs text-muted-foreground">· {types[event.event_type]} · {event.occurred_on}</span></div>
              <button type="button" disabled={busy} onClick={() => remove(event.id)} className="text-xs text-destructive disabled:opacity-50">حذف</button>
            </div>
            <p className="text-xs text-muted-foreground">{event.entity_ids.map((id) => entities.find((entity) => entity.id === id)?.name || 'كيان لم يعد في المساحة').join('، ')}</p>
            <Link to={`/documents/${event.document_id}${event.page ? `#page-${event.page}` : '#document-source'}`} className="block text-sm text-primary">
              {document?.title || 'المستند خارج المساحة'}{event.page ? ` · صفحة ${event.page}` : ''}: “{event.quote}”
            </Link>
            <p className="text-xs text-muted-foreground">تحقق من المصدر الحالي؛ قد يكون تغير بعد تسجيل الحدث.</p>
          </article>;
        })}
        {!visibleEvents.length && <p className="text-sm text-muted-foreground">{focusId ? 'لا توجد أحداث مسجلة لهذا الكيان.' : 'لا توجد أحداث مسجلة بمصدر بعد.'}</p>}
      </div>
    </section>
  );
}
