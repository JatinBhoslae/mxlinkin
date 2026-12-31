import { NextApiRequest } from 'next';
import { NextApiResponseServerIO, initSocketServer } from '@/lib/socket';

export default function handler(
  req: NextApiRequest,
  res: NextApiResponseServerIO
) {
  if (req.method === 'GET') {
    // Initialize Socket.io server
    initSocketServer(res);
    
    res.status(200).json({ 
      success: true, 
      message: 'Socket.io server initialized',
      endpoint: '/api/socket',
      socketPath: '/api/socketio'
    });
  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}
