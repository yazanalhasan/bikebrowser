import { useNavigate } from 'react-router-dom';
import DesignLifeBench from '../game/components/DesignLifeBench.jsx';

/**
 * Preview host for the capstone bench: /preview/capstone. Nothing links here;
 * the way in from the finished spacecraft is CAP-G (#380), which waits for #240.
 */
export default function CapstonePreviewPage() {
  const navigate = useNavigate();
  return (
    <main style={{ minHeight: '100vh', background: '#eff6ff', padding: 8 }}>
      <DesignLifeBench onClose={() => navigate('/')} />
    </main>
  );
}
