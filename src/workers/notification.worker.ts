import { Worker } from "bullmq";
import { bullmqConnection } from "../config/bullmq-connection";
import { QUEUES } from "../constants/queue.constants";

export const notificationWorker = new Worker(
  QUEUES.NOTIFICATION,
  async (job) => {
    const { type, phone, order_number, tracking_number, carrier } = job.data;

    // In production, plug in MSG91 transactional template or SendGrid/SES email here
    console.log(`\n========================================`);
    console.log(`[NOTIFICATION WORKER] Event: ${type}`);
    console.log(`To: ${phone} | Order: ${order_number}`);
    if (tracking_number) {
      console.log(`Carrier: ${carrier} | Tracking #: ${tracking_number}`);
    }
    console.log(`========================================\n`);
  },
  {
    connection: bullmqConnection,
    concurrency: 10,
  }
);

notificationWorker.on("failed", (job, err) => {
  console.error(`[Notification Worker] Job ${job?.id} failed: ${err.message}`);
});