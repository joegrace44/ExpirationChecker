import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div>
      <h1 className="h2">That page doesn’t exist.</h1>
      <p className="text-body-secondary">The link may be wrong, or the item was deleted.</p>
      <Link to="/" className="btn btn-primary">
        Go to the dashboard
      </Link>
    </div>
  );
}
