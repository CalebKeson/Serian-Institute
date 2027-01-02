// utils/handle.js
import mongoose from 'mongoose';
import { errorHandler } from './error.js';

/** Wraps a controller. A mistake in what was sent is answered as such, not as a server fault. */
export const handle = (controller) => async (req, res, next) => {
  try {
    await controller(req, res);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return next(errorHandler(400, Object.values(error.errors).map(part => part.message).join(', ')));
    }
    if (error.name === 'CastError') return next(errorHandler(400, 'Something in the request is not valid'));
    next(error);
  }
};

/** Runs `work(session)` so that either everything in it is saved or nothing is */
export const inTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
};
