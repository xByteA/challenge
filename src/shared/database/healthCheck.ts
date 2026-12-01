import { Router } from 'express';
import connectionPool from './DBConnection';
import { AppError } from '../errors/appError';


const healthRouter = Router();
healthRouter.get('/health', async (req, res, next) => {
    try {
        await connectionPool.query('SELECT 1');
        return res.status(200).json({status: 'ok'});
    } catch (error) {
        console.error('Database connection failed:', error);
        next(
        new AppError(
            'database_unavailable',
            'Database connection failed',
            503
        )
        );
    }
});
export default healthRouter;