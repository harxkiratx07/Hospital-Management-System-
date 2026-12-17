import useFetch from '../../components/useFetch.js';
import BarChart from '../../components/BarChart.jsx';
import Loading from '../../components/Loading.jsx';
import { money } from '../../utils.js';

const STATUS_COLOR = { Booked: '#2e6bb0', Completed: '#2f7d4f', Cancelled: '#b23a48', 'No-Show': '#c47a1e', Available: '#2f7d4f', Occupied: '#b23a48', Maintenance: '#c47a1e' };

export default function Reports() {
  const { data: r, loading, error } = useFetch('/admin/reports');
  if (loading) return <Loading />;
  if (error) return <div className="alert alert-error">{error}</div>;
  return (
    <div className="page">
      <div className="page-head"><div><h1>Reports</h1><p className="muted">Generated from live data on {r.generatedOn}.</p></div><button className="btn btn-ghost" onClick={() => window.print()}>🖨 Print</button></div>
      <div className="two-panels">
        <div className="panel pad"><h3>Appointments by status</h3><BarChart data={r.byStatus.map(x => ({ label: x.status, value: x.count, color: STATUS_COLOR[x.status] }))} /></div>
        <div className="panel pad"><h3>Room occupancy</h3><BarChart data={r.rooms.map(x => ({ label: x.status, value: x.count, color: STATUS_COLOR[x.status] }))} /></div>
        <div className="panel pad"><h3>Appointments by department</h3><BarChart data={r.byDepartment.map(x => ({ label: x.name, value: x.count }))} /></div>
        <div className="panel pad"><h3>Busiest doctors</h3><BarChart color="#6a4c93" data={r.topDoctors.map(x => ({ label: x.name, value: x.count }))} /></div>
        <div className="panel pad"><h3>Revenue — paid (last 6 months)</h3><BarChart color="#2f7d4f" format={money} data={r.revenueByMonth.map(x => ({ label: x.month, value: x.paid }))} /></div>
        <div className="panel pad"><h3>Pending payments</h3><BarChart color="#c47a1e" format={money} data={r.revenueByMonth.map(x => ({ label: x.month, value: x.pending }))} /></div>
        <div className="panel pad"><h3>New patient registrations</h3><BarChart color="#0a6c74" data={r.registrations.map(x => ({ label: x.month, value: x.count }))} /></div>
        <div className="panel pad"><h3>Low-stock medicines</h3><BarChart color="#b23a48" data={r.lowStock.map(x => ({ label: x.name, value: x.stock }))} /></div>
      </div>
    </div>
  );
}
