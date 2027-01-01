import { Router } from 'express';
import {
  activateEmployee,
  createEmployee,
  deactivateEmployee,
  getEmployeeById,
  listEmployees,
  resetEmployeePassword,
  updateEmployee,
} from '../controllers/employee.controller';
import { authenticate, authorize, requirePasswordChanged } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import {
  createEmployeeSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
} from '../validators/employee.validator';

const router = Router();

router.use(authenticate, requirePasswordChanged, authorize('admin'));

router.get('/', validateQuery(listEmployeesQuerySchema), listEmployees);
router.post('/', validateBody(createEmployeeSchema), createEmployee);
router.get('/:id', getEmployeeById);
router.put('/:id', validateBody(updateEmployeeSchema), updateEmployee);
router.patch('/:id/deactivate', deactivateEmployee);
router.patch('/:id/activate', activateEmployee);
router.post('/:id/reset-password', resetEmployeePassword);

export default router;
