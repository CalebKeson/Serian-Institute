import express from 'express';
import {
  getListings,
  getListing,
  createListing,
  updateListing,
  setListingVisibility,
  getOptions,
  createOption,
  setOptionVisibility,
  deleteOption
} from '../controllers/courseListing.controller.js';
import { auth, adminAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

// Staff can read the course list. Only admins can change it.
router.use(auth, requireRoles(['admin', 'instructor', 'receptionist']));

// Types and certifications (before "/:id" so "options" is not read as an id)
router.get('/options', getOptions);
router.post('/options', adminAuth, createOption);
router.patch('/options/:id/visibility', adminAuth, setOptionVisibility);
router.delete('/options/:id', adminAuth, deleteOption);

router.get('/', getListings);
router.get('/:id', getListing);
router.post('/', adminAuth, createListing);
router.put('/:id', adminAuth, updateListing);
router.patch('/:id/visibility', adminAuth, setListingVisibility);

export default router;
