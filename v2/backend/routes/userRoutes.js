const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

router.get('/', userController.getAllUsers.bind(userController));
router.post('/validate-rfid', userController.validateRFID.bind(userController));

module.exports = router;
