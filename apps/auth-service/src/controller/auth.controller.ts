import { Request , Response , NextFunction } from "express";
import { AuthService } from "../services/auth.service.js";
import prisma from "../config/prisma.js";
import { logger } from "../config/logger.js";
export class Authercontroller{
    constructor(
       private Autherserviceobject: AuthService
    ){}
    
        
    register = async(req:Request , res:Response , next:NextFunction)=>{
        try {
        const user =  await this.Autherserviceobject.register(req.body)
        //console.log(user)
            return res.status(201).json({
            message:"User registered successfully",
            data:user 
        })
        } catch (error) {
            next(error)
        }
       
    }
    login = async(req:Request , res:Response , next:NextFunction)=>{
        try {
        const login = await this.Autherserviceobject.login(req.body)
         return res.status(200).json({
            message:"Login successsful",
            data:login
        })
        } catch (error) {
            next(error)
            console.log("SOMETING WENT WRONG WITH THE SERVER : ", error)
            
        }

    }
   
    getalluser = async(_req:Request , res:Response)=>{
       try {
         const user= await prisma.user.findFirst({
            where:{
                status:"ACTIVE"
            }
        })
        if(!user){
            return res.status(401).json({
                message:"User not active"
            })
        }
        return res.status(200).json({
            message:"ALL THE UERS",
            data:user
        })
       } catch (error) {
          logger.error({ event: "admin.user_lookup_failed", err: error });
            return res.status(401).json({
                message:"401 Unauthorized"
            })
            
       }
    }

    token = async(req:Request , res:Response , next:NextFunction)=>{
      try {
          const {refresToken} = req.body
        const result = await this.Autherserviceobject.rotate(refresToken)
        return res.status(200).json({
            message:"Token refreshed successfully",
            data:{
                refresToken:result.refreshToken,
                accessToken:result.accessToken
            }
        })
      } catch (error:any) {
                logger.warn({ event: "auth.refresh_failed", method: req.method, path: req.path });
                 next(error)
        return res.status(401).json({
            message:error.message || "INVALID OR EXPIRD REFRESH TOKEN",
            
        })
      }
    }

    forgetPassowrd = async(req:Request , res:Response , next:NextFunction):Promise<void>=>{
        try {
           const result = await this.Autherserviceobject.forgetPassword(req.body.email) 
           console.log(`THIS WHAT INSIDE THE RESETOKEN ${result}`)
           res.status(201).json({
            resetToken:result
           })
        } catch (error) {
            next(error)
        }
    }
    resetPassowrd = async(req:Request , res:Response , next:NextFunction):Promise<void>=>{
        const {resetToken,newPassword}=req.body        
        try {
            await this.Autherserviceobject.resetPassword(resetToken , newPassword)
           res.status(201).json({message:`Passowrd has been reset successfully`})
        } catch (error) {
            next(error)
        }
    }
    changePassword = async(req:Request , res:Response , next:NextFunction):Promise<void>=>{
        const userId = req.user?.userId;
        if(!userId || typeof userId !=="string"){
            res.status(401).json({message:"USER ID MUST BE STRING "})
            return
        }
        const {currentPassword , newPassword}=req.body        
        try {
            await this.Autherserviceobject.changePassword(userId,currentPassword , newPassword)
           res.status(201).json({message:`Passowrd has been change successfully`})
        } catch (error) {
          
            next(error)
        }
    }

    getActiveSession = async(req:Request , res:Response)=>{
        const userId = req.user?.userId
        if(!userId || typeof userId !=="string"){
            res.status(401).json({message:"USER ID MUST BE STRING "})
            return
        }
        const sessions = await this.Autherserviceobject.getActiveSessions(userId)
        
        return res.status(200).json({
            success:true,
            message:"Active sessions retrieved successfully",
            data:sessions
        })
    }
    revokeSession = async(req:Request , res:Response)=>{
        const userId = req.user?.userId
        const {sessionId} = req.params
        if(!sessionId ||!userId ||typeof sessionId !=="string" || typeof userId!=="string"){
            res.status(401).json({message:"USER ID MUST BE STRING "})
            return
        }
        
        const result = await this.Autherserviceobject.revokeSession(sessionId,userId)
        return res.status(200).json({
            succcess:true,
            data:result
        })
    }
    logout = async(req:Request , res:Response , next:NextFunction)=>{
        if(!req.user){
            return res.status(401).json({message:"Unauthorize"})
        }
        const {sessionId , userId} = req.user
        if(!sessionId){
            return res.status(400).json({message:"session ID is required"})
        }
            await this.Autherserviceobject.logout(sessionId , userId)
            return res.status(200).json({
                message:"Logout scuccessful"
            })
        }
        verifyEmail = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, code } = req.body;

    const user = await this.Autherserviceobject.verifyEmail(
      email,
      code,
    );

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

resendVerification = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email } = req.body;

    await this.Autherserviceobject.resendVerificationCode(email);

    return res.status(200).json({
      success: true,
      message:
        "If the account requires verification, a code will be sent.",
    });
  } catch (error) {
    next(error);
  }
};
}