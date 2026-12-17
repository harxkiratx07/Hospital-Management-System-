const router = require('express').Router();
const c = require('../controllers/patientController');
const { wrap } = require('../middleware/errors');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('patient'));   // every route below: logged in AND role = patient

router.get('/dashboard', wrap(c.dashboard));
router.get('/profile', wrap(c.profile));
router.put('/profile', wrap(c.updateProfile));
router.get('/appointments', wrap(c.listAppointments));
router.post('/appointments', wrap(c.bookAppointment));
router.patch('/appointments/:id/cancel', wrap(c.cancelAppointment));
router.get('/prescriptions', wrap(c.prescriptions));
router.get('/bills', wrap(c.bills));

module.exports = router;
