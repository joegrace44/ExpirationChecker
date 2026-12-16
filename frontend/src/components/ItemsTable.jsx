import { Button, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { CATEGORY_LABELS, formatDate } from '../labels';
import LocationLabel from './LocationLabel';
import StatusBadge from './StatusBadge';

export default function ItemsTable({ items, onDelete }) {
  return (
    <div className="table-responsive">
      <Table hover className="align-middle bg-body mb-0">
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col" className="d-none d-md-table-cell">
              Kept in
            </th>
            <th scope="col">Expires</th>
            <th scope="col">Status</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <span className="fw-semibold item-name">
                  {item.name}
                  {item.quantity > 1 && <span className="fw-normal text-body-secondary"> ×{item.quantity}</span>}
                </span>
                <span className="item-sub">
                  {CATEGORY_LABELS[item.category] ?? item.category}
                  {item.notes ? `, ${item.notes}` : ''}
                </span>
              </td>
              <td className="d-none d-md-table-cell">
                <LocationLabel location={item.location} />
              </td>
              <td>
                <span className="d-block text-nowrap">{formatDate(item.expiryDate)}</span>
                <span className="item-sub">{item.expiryText}</span>
              </td>
              <td>
                <StatusBadge status={item.status} />
              </td>
              <td className="text-end text-nowrap">
                <Link to={`/items/${item.id}/edit`} className="btn btn-link btn-sm">
                  Edit<span className="visually-hidden"> {item.name}</span>
                </Link>
                <Button variant="link" size="sm" className="text-danger" onClick={() => onDelete(item)}>
                  Delete<span className="visually-hidden"> {item.name}</span>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
