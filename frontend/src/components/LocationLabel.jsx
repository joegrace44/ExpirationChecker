import { LOCATION_INFO } from '../labels';

export default function LocationLabel({ location }) {
  return <span className="text-nowrap">{LOCATION_INFO[location]?.label ?? location}</span>;
}
