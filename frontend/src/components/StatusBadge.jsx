const TONE = {
  Booked: 'blue', Completed: 'green', Cancelled: 'red', 'No-Show': 'amber',
  Paid: 'green', Pending: 'amber', Partial: 'blue',
  Available: 'green', Occupied: 'red', Maintenance: 'amber',
  Admitted: 'blue', Discharged: 'green',
  Active: 'green', 'On Leave': 'amber', Resigned: 'gray'
};
export default function StatusBadge({ value }) {
  return <span className={`badge badge-${TONE[value] || 'gray'}`}>{value}</span>;
}
