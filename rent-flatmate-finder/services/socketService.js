const jwt = require('jsonwebtoken');
const User = require('../models/User');
const InterestRequest = require('../models/InterestRequest');
const Message = require('../models/Message');

const initSocket = (io) => {
  // Middleware to authenticate socket connections using JWT
  io.use(async (socket, next) => {
    try {
      // Check query parameters or headers for token
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      if (!token) {
        return next(new Error('Authentication error: Token missing'));
      }

      // Verify JWT
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_super_secret_jwt_key_here');
      const user = await User.findById(decoded.id).select('-passwordHash');
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      socket.user = user;
      next();
    } catch (err) {
      return next(new Error(`Authentication error: ${err.message}`));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] Client connected: ${socket.id} (User: ${socket.user.name}, Role: ${socket.user.role})`);

    // Event: Join chat room for a specific accepted match
    socket.on('joinRoom', async ({ matchId }, callback) => {
      try {
        if (!matchId) {
          return callback && callback({ status: 'error', message: 'matchId is required' });
        }

        // Verify InterestRequest exists and has status 'accepted'
        const interest = await InterestRequest.findById(matchId).populate('listingId');
        if (!interest) {
          return callback && callback({ status: 'error', message: 'Match not found' });
        }

        if (interest.status !== 'accepted') {
          return callback && callback({ status: 'error', message: 'Access denied: Match is not accepted yet' });
        }

        // Verify socket user is either tenant or listing owner
        const isTenant = interest.tenantId.toString() === socket.user.id;
        const isOwner = interest.listingId.ownerId.toString() === socket.user.id;

        if (!isTenant && !isOwner) {
          return callback && callback({ status: 'error', message: 'Forbidden: You do not belong to this match chat' });
        }

        // Join room
        socket.join(matchId);
        console.log(`[Socket] User ${socket.user.name} successfully joined room ${matchId}`);
        
        if (callback) {
          callback({ status: 'ok', message: `Joined room ${matchId}` });
        }
      } catch (error) {
        console.error(`[Socket] Error joining room: ${error.message}`);
        if (callback) {
          callback({ status: 'error', message: 'Server error joining room' });
        }
      }
    });

    // Event: Listen for incoming chat messages
    socket.on('sendMessage', async ({ matchId, content }, callback) => {
      try {
        if (!matchId || !content) {
          return callback && callback({ status: 'error', message: 'matchId and content are required' });
        }

        // Verify match exists and is accepted
        const interest = await InterestRequest.findById(matchId).populate('listingId');
        if (!interest || interest.status !== 'accepted') {
          return callback && callback({ status: 'error', message: 'Invalid match or match is not accepted' });
        }

        // Verify user participation
        const isTenant = interest.tenantId.toString() === socket.user.id;
        const isOwner = interest.listingId.ownerId.toString() === socket.user.id;

        if (!isTenant && !isOwner) {
          return callback && callback({ status: 'error', message: 'Forbidden' });
        }

        // Instantly save message to MongoDB Message collection
        const message = new Message({
          matchId,
          senderId: socket.user.id,
          content,
        });
        await message.save();

        const populatedMessage = {
          _id: message._id,
          matchId: message.matchId,
          senderId: {
            _id: socket.user._id,
            name: socket.user.name,
            email: socket.user.email,
          },
          content: message.content,
          timestamp: message.timestamp,
        };

        // Broadcast to both tenant and owner in the room
        io.to(matchId).emit('newMessage', populatedMessage);
        console.log(`[Socket] Broadcasted message from ${socket.user.name} to room ${matchId}`);

        if (callback) {
          callback({ status: 'ok', message: populatedMessage });
        }
      } catch (error) {
        console.error(`[Socket] Error sending message: ${error.message}`);
        if (callback) {
          callback({ status: 'error', message: 'Server error sending message' });
        }
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Client disconnected: ${socket.id}`);
    });
  });
};

module.exports = { initSocket };
