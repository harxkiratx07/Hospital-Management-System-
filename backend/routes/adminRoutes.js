const router = require('express').Router();
const a = require('../controllers/adminController');
const simple = require('../controllers/adminSimple');
const { wrap } = require('../middleware/errors');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('admin'));

// Registers GET / , POST / , PUT /:id , DELETE /:id (and GET /:id when present) for a resource
function resource(path, h) {
  router.get(`/${path}`, wrap(h.list));
  if (h.get) router.get(`/${path}/:id`, wrap(h.get));
  router.post(`/${path}`, wrap(h.create));
  if (h.update) router.put(`/${path}/:id`, wrap(h.update));
  router.delete(`/${path}/:id`, wrap(h.remove));
}

router.get('/dashboard', wrap(a.dashboard));
router.get('/reports', wrap(a.reports));
router.get('/lookups', wrap(a.lookups));

resource('patients', a.patients);
resource('doctors', a.doctors);
resource('appointments', a.appointments);
resource('admissions', a.admissions);
resource('prescriptions', a.prescriptions);
resource('bills', a.bills);
resource('departments', simple.departments);
resource('rooms', simple.rooms);
resource('medicines', simple.medicines);
resource('staff', simple.staff);

router.get('/admins', wrap(a.admins.list));
router.post('/admins', wrap(a.admins.create));
router.delete('/admins/:id', wrap(a.admins.remove));

module.exports = router;
