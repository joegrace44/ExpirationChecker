import { STATUS_INFO } from '../labels';

// the item's status as plain text
export default function StatusBadge({ status }) {
  return <span className="text-nowrap">{STATUS_INFO[status]?.label ?? status}</span>;
}
