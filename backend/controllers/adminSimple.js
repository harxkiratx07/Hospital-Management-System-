const { crud } = require('./crudFactory');

const departments = crud({
  table: 'departments', pk: 'department_id', notFound: 'Department', order: 'department_name',
  select: `SELECT department_id AS id, department_name AS name, description, image_key AS imageKey FROM departments`,
  columns: { name: 'department_name', description: 'description', imageKey: 'image_key' },
  schema: {
    name: { type: 'string', required: true, min: 2, max: 100, label: 'Department name' },
    description: { type: 'string', max: 255, label: 'Description' },
    imageKey: { type: 'string', max: 60, label: 'Image key' }
  }
});

const rooms = crud({
  table: 'rooms', pk: 'room_id', notFound: 'Room', order: 'room_number',
  select: `SELECT room_id AS id, room_number AS roomNumber, room_type AS roomType, floor_no AS floorNo, daily_charge AS dailyCharge, status FROM rooms`,
  columns: { roomNumber: 'room_number', roomType: 'room_type', floorNo: 'floor_no', dailyCharge: 'daily_charge', status: 'status' },
  schema: {
    roomNumber: { type: 'string', required: true, max: 10, label: 'Room number' },
    roomType: { type: 'enum', values: ['General Ward', 'Private', 'Semi-Private', 'ICU', 'Operation Theatre'], required: true, label: 'Room type' },
    floorNo: { type: 'int', required: true, min: 0, max: 30, label: 'Floor' },
    dailyCharge: { type: 'number', required: true, label: 'Daily charge' },
    status: { type: 'enum', values: ['Available', 'Occupied', 'Maintenance'], default: 'Available', label: 'Status' }
  }
});

const medicines = crud({
  table: 'medicines', pk: 'medicine_id', notFound: 'Medicine', order: 'medicine_name',
  select: `SELECT medicine_id AS id, medicine_name AS name, category, manufacturer, unit_price AS unitPrice, stock_qty AS stockQty, expiry_date AS expiryDate FROM medicines`,
  columns: { name: 'medicine_name', category: 'category', manufacturer: 'manufacturer', unitPrice: 'unit_price', stockQty: 'stock_qty', expiryDate: 'expiry_date' },
  schema: {
    name: { type: 'string', required: true, max: 120, label: 'Medicine name' },
    category: { type: 'string', max: 60, label: 'Category' },
    manufacturer: { type: 'string', max: 100, label: 'Manufacturer' },
    unitPrice: { type: 'number', required: true, label: 'Unit price' },
    stockQty: { type: 'int', required: true, min: 0, max: 1000000, label: 'Stock quantity' },
    expiryDate: { type: 'date', label: 'Expiry date' }
  }
});

const staff = crud({
  table: 'staff', pk: 's.staff_id', notFound: 'Staff member', order: 'staff_name',
  select: `SELECT s.staff_id AS id, s.staff_name AS name, s.role, s.department_id AS departmentId, d.department_name AS department,
                  s.phone, s.email, s.salary, s.join_date AS joinDate, s.status
             FROM staff s LEFT JOIN departments d ON d.department_id = s.department_id`,
  columns: { name: 'staff_name', role: 'role', departmentId: 'department_id', phone: 'phone', email: 'email', salary: 'salary', joinDate: 'join_date', status: 'status' },
  schema: {
    name: { type: 'string', required: true, min: 2, max: 120, label: 'Name' },
    role: { type: 'string', required: true, max: 60, label: 'Role' },
    departmentId: { type: 'int', min: 1, label: 'Department' },
    phone: { type: 'phone', label: 'Phone' },
    email: { type: 'email', label: 'Email' },
    salary: { type: 'number', label: 'Salary' },
    joinDate: { type: 'date', label: 'Join date' },
    status: { type: 'enum', values: ['Active', 'On Leave', 'Resigned'], default: 'Active', label: 'Status' }
  }
});

module.exports = { departments, rooms, medicines, staff };
