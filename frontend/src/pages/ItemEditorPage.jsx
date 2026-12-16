import { useNavigate, useParams } from 'react-router-dom';
import { useApi } from '../api/ApiContext';
import { useApiData } from '../api/useApiData';
import { Card, Col, Row } from 'react-bootstrap';
import ItemForm from '../components/ItemForm';
import { Loading, LoadError } from '../components/PageState';

// add a new item (/items/new) or edit one (/items/:id/edit)
export default function ItemEditorPage() {
  const api = useApi();
  const navigate = useNavigate();
  const { id } = useParams();
  const editing = Boolean(id);
  const { data, error, loading, reload } = useApiData(() => (editing ? api.getItem(id) : null), [api, id]);

  async function save(values) {
    if (editing) await api.updateItem(id, values);
    else await api.createItem(values);
    navigate(editing ? '/items' : '/');
  }

  return (
    <Row>
      <Col lg={8} xl={7}>
      <h1 className="h2 mb-3">{editing ? 'Edit item' : 'Add an item'}</h1>
      {editing && loading && !data && <Loading label="Loading item" />}
      {editing && error && <LoadError error={error} onRetry={error.status === 404 ? undefined : reload} />}
      {(!editing || data) && (
        <Card body>
          <ItemForm
            key={data?.id ?? 'new'}
            initial={data ?? undefined}
            submitLabel={editing ? 'Save changes' : 'Add item'}
            onSubmit={save}
            onCancel={() => navigate(-1)}
          />
        </Card>
      )}
      </Col>
    </Row>
  );
}
