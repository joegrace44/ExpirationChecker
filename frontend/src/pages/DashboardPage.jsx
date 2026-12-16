import { Card, Col, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useApi } from '../api/ApiContext';
import { useApiData } from '../api/useApiData';
import AlertSettingsCard from '../components/AlertSettingsCard';
import LocationBreakdown from '../components/LocationBreakdown';
import NextTwoWeeks from '../components/NextTwoWeeks';
import { Loading, LoadError } from '../components/PageState';
import StatusSummary from '../components/StatusSummary';
import UseFirstList from '../components/UseFirstList';
import { formatDate } from '../labels';

function headline(summary) {
  if (summary.total === 0) return 'Your kitchen is empty. Add the first thing you bought.';
  const urgent = summary.expired + summary.expiringSoon;
  if (urgent === 0) return 'Everything’s fresh. Nothing to use up this week.';
  return `${urgent} ${urgent === 1 ? 'thing needs' : 'things need'} using up soon.`;
}

export default function DashboardPage() {
  const api = useApi();
  const { data, error, loading, reload } = useApiData(() => api.dashboard(), [api]);

  if (loading && !data) return <Loading label="Loading your kitchen" />;
  if (error) return <LoadError error={error} onRetry={reload} />;

  const { summary, useFirst, timeline, today, soonDays } = data;
  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <p className="text-body-secondary mb-1">{formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="h2 mb-0">{headline(summary)}</h1>
        </div>
        <Link to="/items/new" className="btn btn-primary">
          Add item
        </Link>
      </div>

      <Row className="g-4">
        <Col lg={7} className="d-flex flex-column gap-4">
          <Card as="section" aria-labelledby="usefirst-title">
            <Card.Header className="d-flex justify-content-between align-items-center">
              <h2 id="usefirst-title" className="h5 mb-0">
                Use these first
              </h2>
              <Link to="/items?status=expiring_soon" className="small">
                See all
              </Link>
            </Card.Header>
            <UseFirstList items={useFirst} />
          </Card>
          <NextTwoWeeks timeline={timeline} soonDays={soonDays} />
        </Col>
        <Col lg={5} className="d-flex flex-column gap-4">
          <Card as="section" aria-labelledby="summary-title">
            <Card.Header>
              <h2 id="summary-title" className="h5 mb-0">
                {summary.total} {summary.total === 1 ? 'item' : 'items'} tracked
              </h2>
            </Card.Header>
            <Card.Body>
              <StatusSummary summary={summary} />
            </Card.Body>
            <LocationBreakdown byLocation={summary.byLocation} />
          </Card>
          <AlertSettingsCard />
        </Col>
      </Row>
    </>
  );
}
