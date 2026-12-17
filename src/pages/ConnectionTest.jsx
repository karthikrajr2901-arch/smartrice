import { useState, useEffect } from 'react';
import { getHealth } from '../services/api';

export default function ConnectionTest() {
  const [status, setStatus] = useState('Checking...');
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function checkConnection() {
      try {
        const data = await getHealth();
        setStatus('Connected ✅');
        setMessage(data.message);
      } catch (err) {
        setStatus('Disconnected ❌');
        setMessage(err.message);
      }
    }
    checkConnection();
  }, []);

  return (
    <div style={{ padding: '2rem', textAlign: 'center', marginTop: '100px' }}>
      <h1>Backend Connection</h1>
      <h2>{status}</h2>
      {message && <p>{message}</p>}
    </div>
  );
}
