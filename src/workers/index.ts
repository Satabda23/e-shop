import dotenv from "dotenv";
import path from "path";

// 1. Load environment variables before booting workers
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

// 2. Import and start all background workers
import "./otp.worker";
import "./notification.worker";

console.log("====================================================");
console.log("[Worker Process] All BullMQ workers started successfully.");
console.log("[Worker Process] Listening for background queue jobs...");
console.log("====================================================");