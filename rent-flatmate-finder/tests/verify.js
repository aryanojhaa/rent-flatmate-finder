const mongoose = require('mongoose');
const { io } = require('socket.io-client');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;
let serverInstance;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runTests() {
  console.log('\n--- STARTING PROGRAMMATIC INTEGRATION VERIFICATION ---');

  // 1. Start MongoMemoryServer
  console.log('[Test Setup] Starting MongoMemoryServer (In-Memory MongoDB)...');
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  console.log(`[Test Setup] In-Memory MongoDB running at: ${uri}`);

  // Override process.env.MONGO_URI before requiring the server
  process.env.MONGO_URI = uri;

  // Require server (it will connect to our in-memory DB and listen on process.env.PORT || 5000)
  const { server } = require('../server');
  serverInstance = server;

  // Let the database connection establish
  await delay(2000);

  const BASE_URL = 'http://localhost:5000/api';

  // 2. Register Tenant User
  const regTenantRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Jane Tenant',
      email: 'jane.tenant@example.com',
      password: 'Password123!',
      role: 'tenant',
    }),
  });
  const regTenantData = await regTenantRes.json();
  if (regTenantRes.status !== 201) {
    throw new Error(`Tenant registration failed: ${JSON.stringify(regTenantData)}`);
  }
  const tenantToken = regTenantData.token;
  console.log('[Test 1] Tenant registered successfully.');

  // 3. Register Owner User
  const regOwnerRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'John Owner',
      email: 'john.owner@example.com',
      password: 'Password123!',
      role: 'owner',
    }),
  });
  const regOwnerData = await regOwnerRes.json();
  if (regOwnerRes.status !== 201) {
    throw new Error(`Owner registration failed: ${JSON.stringify(regOwnerData)}`);
  }
  const ownerToken = regOwnerData.token;
  console.log('[Test 2] Owner registered successfully.');

  // 4. Create Tenant Profile
  const profileRes = await fetch(`${BASE_URL}/profiles`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tenantToken}`
    },
    body: JSON.stringify({
      preferredLocation: 'Downtown Manhattan',
      budgetMin: 1500,
      budgetMax: 2500,
      moveInDate: new Date(),
    }),
  });
  const profileData = await profileRes.json();
  if (profileRes.status !== 200) {
    throw new Error(`Tenant Profile creation failed: ${JSON.stringify(profileData)}`);
  }
  console.log('[Test 3] Tenant profile created successfully.');

  // 5. Create Listing (Owner)
  const listingRes = await fetch(`${BASE_URL}/listings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ownerToken}`
    },
    body: JSON.stringify({
      location: 'Downtown Manhattan',
      rent: 2200,
      availableFrom: new Date(),
      roomType: 'Private Room',
      furnishStatus: 'Fully Furnished',
    }),
  });
  const listingData = await listingRes.json();
  if (listingRes.status !== 201) {
    throw new Error(`Listing creation failed: ${JSON.stringify(listingData)}`);
  }
  const listingId = listingData.listing._id;
  console.log('[Test 4] Listing created successfully.');

  // 6. Test public search / filters
  const searchRes = await fetch(`${BASE_URL}/listings?location=manhattan&budgetMin=1000&budgetMax=3000`);
  const searchData = await searchRes.json();
  if (searchRes.status !== 200 || searchData.length === 0) {
    throw new Error(`Listing search failed: ${JSON.stringify(searchData)}`);
  }
  console.log('[Test 5] Listing search and filters succeeded.');

  // 7. Express interest (Tenant) -> Calculates compatibility score
  const interestRes = await fetch(`${BASE_URL}/interests`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tenantToken}`
    },
    body: JSON.stringify({ listingId }),
  });
  const interestData = await interestRes.json();
  if (interestRes.status !== 201) {
    throw new Error(`Interest request failed: ${JSON.stringify(interestData)}`);
  }
  const interestId = interestData.interest._id;
  console.log(`[Test 6] Interest request sent. Score: ${interestData.compatibility.score} (${interestData.compatibility.explanation})`);

  // Assert fallback compatibility engine details since API key is placeholder
  if (interestData.compatibility.score !== 75) {
    throw new Error(`Expected fallback score 75, got ${interestData.compatibility.score}`);
  }
  console.log('[Test 7] Fallback compatibility calculation validated successfully (score=75).');

  // 8. Owner accepts interest request
  const acceptRes = await fetch(`${BASE_URL}/interests/${interestId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ownerToken}`
    },
    body: JSON.stringify({ status: 'accepted' }),
  });
  const acceptData = await acceptRes.json();
  if (acceptRes.status !== 200 || acceptData.interest.status !== 'accepted') {
    throw new Error(`Accept interest failed: ${JSON.stringify(acceptData)}`);
  }
  console.log('[Test 8] Interest request accepted by Owner.');

  // 9. Test Socket.io Real-Time Chat
  console.log('[Test 9] Initializing Socket.io test connections...');

  // Helper to connect socket client
  const createSocketClient = (token) => {
    return io('http://localhost:5000', {
      auth: { token },
      transports: ['websocket'],
    });
  };

  const tenantSocket = createSocketClient(tenantToken);
  const ownerSocket = createSocketClient(ownerToken);

  await new Promise((resolve, reject) => {
    let tenantJoined = false;
    let ownerJoined = false;

    const checkJoined = () => {
      if (tenantJoined && ownerJoined) resolve();
    };

    tenantSocket.on('connect', () => {
      tenantSocket.emit('joinRoom', { matchId: interestId }, (res) => {
        if (res.status === 'ok') {
          tenantJoined = true;
          checkJoined();
        } else {
          reject(new Error(`Tenant socket failed to join room: ${res.message}`));
        }
      });
    });

    ownerSocket.on('connect', () => {
      ownerSocket.emit('joinRoom', { matchId: interestId }, (res) => {
        if (res.status === 'ok') {
          ownerJoined = true;
          checkJoined();
        } else {
          reject(new Error(`Owner socket failed to join room: ${res.message}`));
        }
      });
    });

    // Timeout check
    setTimeout(() => reject(new Error('Socket.io connection or joinRoom timeout')), 5000);
  });
  console.log('[Test 9a] Both tenant and owner sockets authenticated and joined chat room.');

  // 10. Message sending and receiving validation
  const testMessageText = 'Hello! Is the room still available?';
  const messagePromise = new Promise((resolve, reject) => {
    // Owner listens for message
    ownerSocket.on('newMessage', (msg) => {
      console.log(`[Socket Broadcast] Owner received message: "${msg.content}" from ${msg.senderId.name}`);
      if (msg.content === testMessageText) {
        resolve(msg);
      } else {
        reject(new Error(`Unexpected message text: ${msg.content}`));
      }
    });

    // Timeout check
    setTimeout(() => reject(new Error('Socket newMessage event timeout')), 5000);
  });

  // Tenant sends message
  tenantSocket.emit('sendMessage', { matchId: interestId, content: testMessageText }, (res) => {
    if (res.status !== 'ok') {
      console.error('Failed to emit sendMessage', res);
    }
  });

  const receivedMsg = await messagePromise;
  console.log('[Test 9b] Real-time message exchange and broadcast successful.');

  // 11. Test Chat history retrieval
  const historyRes = await fetch(`${BASE_URL}/chats/${interestId}/messages`, {
    headers: { 'Authorization': `Bearer ${tenantToken}` },
  });
  const historyData = await historyRes.json();
  if (historyRes.status !== 200 || historyData.length === 0 || historyData[0].content !== testMessageText) {
    throw new Error(`Chat history retrieval failed: ${JSON.stringify(historyData)}`);
  }
  console.log('[Test 10] Historical message retrieval endpoint validated.');

  // 12. Fill listing
  const fillRes = await fetch(`${BASE_URL}/listings/${listingId}/fill`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ownerToken}`
    },
  });
  const fillData = await fillRes.json();
  if (fillRes.status !== 200 || fillData.listing.isFilled !== true) {
    throw new Error(`Fill listing failed: ${JSON.stringify(fillData)}`);
  }
  console.log('[Test 11] Listing successfully marked as filled.');

  // Search listings again, it should be hidden now
  const searchAgainRes = await fetch(`${BASE_URL}/listings?location=manhattan`);
  const searchAgainData = await searchAgainRes.json();
  if (searchAgainRes.status !== 200 || searchAgainData.length !== 0) {
    throw new Error(`Filled listing was not hidden from search: ${JSON.stringify(searchAgainData)}`);
  }
  console.log('[Test 12] Verified filled listing is hidden from searches.');

  // Disconnect sockets
  tenantSocket.disconnect();
  ownerSocket.disconnect();

  console.log('\n======================================================');
  console.log('🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY! 🎉');
  console.log('======================================================');
}

async function cleanUpAndExit(exitCode) {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log('Mongoose connection closed.');
    }
  } catch (err) {
    console.error('Error closing Mongoose:', err.message);
  }

  try {
    if (mongoServer) {
      await mongoServer.stop();
      console.log('MongoMemoryServer stopped.');
    }
  } catch (err) {
    console.error('Error stopping MongoMemoryServer:', err.message);
  }

  try {
    if (serverInstance) {
      serverInstance.close(() => {
        console.log('HTTP Server stopped.');
        process.exit(exitCode);
      });
    } else {
      process.exit(exitCode);
    }
  } catch (err) {
    console.error('Error stopping HTTP server:', err.message);
    process.exit(exitCode);
  }
}

runTests()
  .then(() => cleanUpAndExit(0))
  .catch((err) => {
    console.error('\n❌ TEST RUN FAILED:', err.message);
    cleanUpAndExit(1);
  });
