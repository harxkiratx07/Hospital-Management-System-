import { useParams } from 'react-router-dom';
import ResourcePage from '../../components/ResourcePage.jsx';
import NotFound from '../public/NotFound.jsx';
import { CONFIGS } from './configs.jsx';

export default function ManagePage() {
  const { resource } = useParams();
  const cfg = CONFIGS[resource];
  if (!cfg) return <NotFound embedded />;
  return <ResourcePage key={resource} cfg={cfg} />;
}
