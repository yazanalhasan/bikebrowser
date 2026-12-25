import { useNavigate, useParams } from 'react-router-dom';
import TradeoffBench from '../game/components/TradeoffBench.jsx';

/**
 * Stand-alone host for the shared bench (HUS-D3, #299): /lab/bench/:speciesId.
 * The workbench host card (#300) mounts the same component inside the biology
 * workbench; this route is the plain page used to open and test it.
 */
export default function HusbandryBenchPage() {
  const { speciesId } = useParams();
  const navigate = useNavigate();
  return (
    <main style={{ minHeight: '100vh', background: '#eff6ff', padding: 8 }}>
      <TradeoffBench speciesId={speciesId} onClose={() => navigate('/')} />
    </main>
  );
}
