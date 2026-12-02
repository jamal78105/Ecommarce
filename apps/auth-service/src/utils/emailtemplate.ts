export function emailTemplate(code:string):string{

return `
         r <div style="font-family: Arial, sans-serif">
            <h2>Email verification</h2>
         <p>Use the following code to verify your email:</p>
            <h1 style="letter-spacing: 8px">${code}</h1>
            <p>This code expires in 5 minutes.</p>
            <p>If you did not request this code, ignore this email.</p>
          </div>
        `
}