const express = require('express');
const router = express.Router();
const parkingController = require('../controllers/parkingController');

router.get('/spaces', parkingController.getAllSpaces);
router.get('/spaces/:id', parkingController.getSpaceById);
router.put('/spaces/:id', parkingController.updateSpace);
router.get('/sessions/:id', parkingController.getSessionById);
router.get('/sessions/active/list', parkingController.getActiveSessions);
router.get('/sessions/user/:userId', parkingController.getSessionsByUser);
router.get('/stats/available', parkingController.getAvailableSpaces);
router.get('/stats/occupancy', parkingController.getOccupancyStats);
router.get('/recent-sessions', parkingController.getRecentSessions);
router.post('/calculate-fee', parkingController.calculateFee);

module.exports = router;

