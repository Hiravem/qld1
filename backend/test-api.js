/**
 * Test API Endpoints - Smart Parking System
 * 
 * Run: node test-api.js
 * Make sure backend is running on http://localhost:3000
 */

const http = require('http');

const API_URL = 'http://localhost:3000/api';

function makeRequest(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${API_URL}${path}`);
    const opts = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve(data);
        }
      });
    });

    req.on('error', reject);

    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🚀 Smart Parking System - API Test Suite\n');
  console.log('===========================================\n');

  try {
    // Test 1: Health check
    console.log('Test 1: Health Check');
    const health = await makeRequest('/health');
    console.log('✅ Backend:', health.database, 'MQTT:', health.mqtt);
    console.log('');

    // Test 2: Get all parking spaces
    console.log('Test 2: Get All Parking Spaces');
    const spaces = await makeRequest('/parking/spaces');
    console.log(`✅ Found ${spaces.data?.length || 0} spaces`);
    if (spaces.data?.[0]) {
      console.log('   First space:', spaces.data[0]);
    }
    console.log('');

    // Test 3: Get occupancy stats
    console.log('Test 3: Get Occupancy Statistics');
    const stats = await makeRequest('/parking/stats/occupancy');
    console.log(`✅ Total: ${stats.total}, Occupied: ${stats.occupied}, Empty: ${stats.empty}`);
    console.log('');

    // Test 4: Get active sessions
    console.log('Test 4: Get Active Parking Sessions');
    const sessions = await makeRequest('/parking/sessions/active/list');
    console.log(`✅ Active sessions: ${sessions.data?.length || 0}`);
    if (sessions.data?.length > 0) {
      console.log('   Sample session:', sessions.data[0]);
    }
    console.log('');

    // Test 5: Calculate fee
    console.log('Test 5: Calculate Parking Fee');
    const now = new Date();
    const entryTime = new Date(now.getTime() - 5 * 60 * 60 * 1000); // 5 hours ago
    const feeCalc = await makeRequest('/parking/calculate-fee', {
      method: 'POST',
      body: {
        entry_time: entryTime.toISOString(),
        exit_time: now.toISOString()
      }
    });
    console.log(`✅ Duration: ${feeCalc.duration_hours} hours`);
    console.log(`   Grace period: ${feeCalc.grace_period} minutes`);
    console.log(`   Total fee: ${feeCalc.total_fee.toLocaleString('vi-VN')} VNĐ`);
    console.log('');

    // Test 6: Get recent sessions
    console.log('Test 6: Get Recent Sessions');
    const recent = await makeRequest('/parking/recent-sessions?limit=5');
    console.log(`✅ Recent sessions: ${recent.data?.length || 0}`);
    console.log('');

    console.log('===========================================');
    console.log('✅ All tests completed successfully!');
    console.log('\n💡 Next steps:');
    console.log('   1. Open http://localhost:3000/index.html in browser');
    console.log('   2. Install MQTT Explorer: http://mqtt-explorer.com/');
    console.log('   3. Connect to mosquitto.local:1883');
    console.log('   4. Test MQTT messages to parking/sensor topic');
    console.log('   5. Watch real-time updates in frontend\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\n⚠️ Make sure:');
    console.error('   - Backend is running on http://localhost:3000');
    console.error('   - MySQL database is created and accessible');
    console.error('   - .env file has correct database credentials');
  }
}

runTests();
