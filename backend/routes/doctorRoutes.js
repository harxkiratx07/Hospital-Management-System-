const router = require('express').Router();
const c = require('../controllers/doctorController');
const { wrap } = require('../middleware/errors');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('doctor'));

router.get('/dashboard', wrap(c.dashboard));
router.get('/profile', wrap(c.profile));
router.get('/appointments', wrap(c.appointments));
router.patch('/appointments/:id/status', wrap(c.updateStatus));
router.get('/patients', wrap(c.patients));
router.get('/patients/:id', wrap(c.patientRecord));
router.put('/patients/:id/history', wrap(c.updateHistory));
router.post('/patients/:id/prescriptions', wrap(c.addPrescription));
router.get('/medicines', wrap(c.medicines));

module.exports = router;
