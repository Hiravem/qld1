const express = require('express');
const router = express.Router();
const parkingController = require('../controllers/parkingController');

router.get('/', parkingController.getAllSpaces.bind(parkingController));
router.put('/:id', parkingController.updateSpace.bind(parkingController));
router.get('/sessions/recent', parkingController.getRecentSessions.bind(parkingController));
router.get('/sessions/active', parkingController.getActiveSessions.bind(parkingController));
router.post('/entry', async (req, res, next) => {
  try {
    const { rfid_card } = req.body;
    const result = await parkingController.handleEntry(rfid_card);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (error) {
    next(error);
  }
});
router.post('/exit', async (req, res, next) => {
  try {
    const { rfid_card } = req.body;
    const result = await parkingController.handleExit(rfid_card);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
