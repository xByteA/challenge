import { config } from "dotenv"
import {resolve} from "path"
config({path:resolve('src/.env')})

import type { Request ,Response,NextFunction} from "express"
import express from "express"
import { AppError } from "./shared/errors/appError"
import { GlopalErrorHandler } from "./shared/middlewares/glopalErrorHandelar"
import healthRouter from "./shared/database/healthCheck"
import { createMemberModule } from "./modules/member-module/container"
import { createBookingModule } from "./modules/booking-module/container"
import connectionPool from "./shared/database/DBConnection"
import { ClassModule } from "./modules/classes-module/container"


const app:express.Application= express()
const port: number= Number(process.env.PORT) ||8080



app.use(express.json())

app.post("/admin/reset", async (req: Request, res: Response, next: NextFunction) => {
    try {
        await connectionPool.query(
            "TRUNCATE TABLE bookings, idempotency_records, classes, members RESTART IDENTITY CASCADE"
        );
        res.status(204).end();
    } catch (error) {
        next(error);
    }
});

// members route
const memberModule = createMemberModule(connectionPool);
app.use("/members", memberModule.memberRouter);
app.use(healthRouter);

// class route
const bookingModule = createBookingModule(connectionPool);
const classModule= ClassModule(connectionPool, bookingModule.bookingPort)
app.use("/classes", classModule.ClassRouter);
app.use("/", bookingModule.bookingRouter);


app.get("/", (req: Request, res: Response, next: NextFunction)=>{
    return res.status(200).json({message:"welcome to api"})
})
// handle invalid routes
app.use("/*demo", (req: Request, res: Response, next: NextFunction) => {
    throw new AppError( "route_not_found", "Route not found", 404);
})

// Global Error Handeler
app.use(GlopalErrorHandler)

app.listen(port,()=>{
    console.log(`server is running on port ${port}`);
    
})

