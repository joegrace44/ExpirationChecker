import { Link } from 'react-router-dom';

const STATUSES = [
  { key: 'expired', status: 'expired', label: 'expired' },
  { key: 'expiringSoon', status: 'expiring_soon', label: 'expiring soon' },
  { key: 'fresh', status: 'fresh', label: 'fresh' },
];

// how many items are expired, expiring soon and fresh, each linking to that list
export default function StatusSummary({ summary }) {
  return (
    <>
      <ul className="list-inline mb-0">
        {STATUSES.map((s) => (
          <li key={s.key} className="list-inline-item me-3">
            <Link to={`/items?status=${s.status}`}>
              <strong>{summary[s.key]}</strong> {s.label}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
