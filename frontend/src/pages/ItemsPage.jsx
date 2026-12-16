import { useState } from 'react';
import { Alert } from 'react-bootstrap';
import { Link, useSearchParams } from 'react-router-dom';
import { useApi } from '../api/ApiContext';
import { useApiData } from '../api/useApiData';
import ConfirmDialog from '../components/ConfirmDialog';
import ItemFilters from '../components/ItemFilters';
import ItemsTable from '../components/ItemsTable';
import { Loading, LoadError } from '../components/PageState';

export default function ItemsPage() {
  const api = useApi();
  const [params, setParams] = useSearchParams();
  const filters = {
    location: params.get('location') ?? '',
    status: params.get('status') ?? '',
    search: params.get('search') ?? '',
    sort: params.get('sort') ?? 'urgency',
  };
  const { data, error, loading, reload } = useApiData(
    () => api.listItems(filters),
    [api, filters.location, filters.status, filters.search, filters.sort],
  );
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  function changeFilters(next) {
    const cleaned = Object.fromEntries(
      Object.entries(next).filter(([key, value]) => value && !(key === 'sort' && value === 'urgency')),
    );
    setParams(cleaned, { replace: true });
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await api.deleteItem(deleting.id);
      setNotice({ variant: 'success', text: `Deleted ${deleting.name}.` });
      setDeleting(null);
      await reload();
    } catch (err) {
      setNotice({ variant: 'danger', text: err.message });
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  }

  const filtered = filters.location || filters.status || filters.search;
  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <h1 className="h2 mb-0">All items</h1>
        <Link to="/items/new" className="btn btn-primary">
          Add item
        </Link>
      </div>
      {notice && (
        <Alert variant={notice.variant} dismissible onClose={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}
      <ItemFilters filters={filters} onChange={changeFilters} />

      <div className="mt-3">
        {loading && !data && <Loading label="Loading items" />}
        {error && <LoadError error={error} onRetry={reload} />}
        {data && data.items.length > 0 && <ItemsTable items={data.items} onDelete={setDeleting} />}
        {data && data.items.length === 0 && (
          <div className="border rounded bg-body p-3 text-body-secondary">
            {filtered ? (
              <p className="mb-0">No items match these filters.</p>
            ) : (
              <p className="mb-0">
                <strong>No items yet.</strong> <Link to="/items/new">Add the first thing in your fridge</Link>.
              </p>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        show={Boolean(deleting)}
        title="Delete this item?"
        confirmLabel="Delete item"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      >
        {deleting && (
          <p className="mb-0">
            Delete <strong>{deleting.name}</strong>? Do this when you’ve used it up or thrown it out.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
