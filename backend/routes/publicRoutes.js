const router = require('express').Router();
const c = require('../controllers/publicController');
const { wrap } = require('../middleware/errors');

router.get('/departments', wrap(c.departments));
router.get('/doctors', wrap(c.doctors));
router.get('/doctors/:id/slots', wrap(c.doctorSlots));
router.get('/stats', wrap(c.stats));

module.exports = router;
