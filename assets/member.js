/* Sends people who are not approved yet to the waitlist. The database enforces this too. */
export const gfGate=async db=>{const{data,error}=await db.rpc('my_membership');if(error||!data||data.member)return true;location.replace('/waitlist/');return false};
